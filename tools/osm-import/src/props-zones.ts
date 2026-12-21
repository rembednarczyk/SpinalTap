/**
 * The pavement's zones (ADR-0094 point 1, stage 5): by the facade (doors, gardens, boards), the clear way for walking
 * and the furniture's band by the kerb (lamps, trees, benches, bins, posts). Each kind of furniture has its zone
 * (`PROP_ZONE`); a piece placed by a rule in the walking way moves across the pavement into its zone, or goes
 * (`intoZone`). The glitch scan's `prop-outside-zone` asks the same of the table.
 *
 * A point's zone is measured, not drawn: how far the nearest building wall and the nearest edge of the road ground
 * (the kerb) are within the widest band and the walking way. Their sum is the pavement's width there. The walking way takes its 1.8 m first,
 * then the kerb's band (0.5 to 1.5 m), then the facade's (to 1.5 m, a garden's to 3 m on a pavement of 5 m and more).
 * With no kerb in reach (a square, the pedestrian Krakowskie Przedmieście, a courtyard) the bands run from the facades
 * alone and past the walking way lies the open ground, the plan's furniture's (fountains, monuments, rows of lamps).
 */
import type { StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import type { Pt } from "./geometry.ts";
import type { PropsPlan } from "./props-gen.ts";
import type { Site } from "./props-site.ts";

/** The facade's band (m): doors, boards on the pavement; a garden's on a pavement of `GARDEN_WIDE` and more. */
export const FACADE_BAND = 1.5;
export const GARDEN_BAND = 3;
export const GARDEN_WIDE = 5;
/** The walking way (m): nothing stands in it. */
export const WALK_BAND = 1.8;
/** How far a facade and a kerb are looked for round a point (m): the widest band and the walking way past it. */
const ZONE_REACH = GARDEN_BAND + WALK_BAND;
/**
 * The furniture's band by the kerb (m): out to `KERB_BAND`; where the pavement is too narrow for it and the walking way,
 * `KERB_NEAR` still (a lamp of a narrow pavement stands by its kerb, not dropped or moved onto the asphalt, whose edge
 * the map has to about half a metre: `lamp-on-orto-carriageway`).
 */
export const KERB_BAND = 1.5;
export const KERB_NEAR = 1;
/** How far in from its zone's edge a moved piece stands (m): from the kerb, past the walking way, or back from it. */
export const KERB_SPOT = 0.8;
/** How far a piece moves across the pavement into its zone at most (m): past it, it goes. */
export const ZONE_MOVE = 3;

/** The zones of a pavement, and the open ground past them. */
export type Zone = "facade" | "walk" | "kerb" | "open";

/**
 * The zone each kind stands in; the kinds not here stand where the map or the plan puts them (on walls, in the road, on
 * squares). The street's cabinets are not of the kerb's band (ADR-0094 point 1 names lamps, trees, benches, bins and
 * posts): they stand against the walls as often, and one moved to the kerb stood in a car's lane (podzamcze-1-2).
 */
export const PROP_ZONE: Partial<Record<StreetPropKind, "facade" | "kerb">> = {
  "a-frame-sign": "facade",
  "cafe-garden": "facade",
  "food-stall": "facade",
  "vending-machine": "facade",
  atm: "facade",
  "lamp-pastoral": "kerb",
  "lamp-candelabra": "kerb",
  "lamp-modern-pole": "kerb",
  "lamp-road": "kerb",
  tree: "kerb",
  bench: "kerb",
  "waste-bin": "kerb",
  bollard: "kerb",
  "bike-rack": "kerb",
  "bike-station": "kerb",
  "advertising-column": "kerb",
  hydrant: "kerb",
  "traffic-signal": "kerb",
  "bus-shelter": "kerb",
  "bus-stop": "kerb",
  "ticket-machine": "kerb",
  "trolley-pole": "kerb",
  planter: "kerb",
  kiosk: "kerb",
};

/** A point's pavement: how far the nearest wall and kerb are (Infinity: none in reach), and the ways out from them. */
export interface Pavement {
  readonly onWalk: boolean;
  readonly facade: number;
  readonly kerb: number;
  readonly fromFacade: Pt | null;
  readonly fromKerb: Pt | null;
}

export const pavementAt = (site: Site, p: Pt): Pavement => {
  const surface = site.surfaceAt(p);
  const wall = site.awayFromWall(p, ZONE_REACH);
  const kerb = surface === "road" ? null : site.awayFromWall(p, ZONE_REACH, "road");
  return {
    onWalk: surface === "walk",
    facade: wall?.d ?? Infinity,
    kerb: surface === "road" ? 0 : (kerb?.d ?? Infinity),
    fromFacade: wall,
    fromKerb: kerb,
  };
};

/** The widths of the facade's and the kerb's bands on this pavement for `kind` (0: none). */
export const bandsOf = (w: Pavement, kind: StreetPropKind): { readonly facade: number; readonly kerb: number } => {
  const width = w.facade + w.kerb;
  const facadeMost = kind === "cafe-garden" && width >= GARDEN_WIDE ? GARDEN_BAND : FACADE_BAND;
  const kerb = w.kerb === Infinity ? 0 : Math.min(KERB_BAND, Math.max(KERB_NEAR, width - WALK_BAND));
  const facade = w.facade === Infinity ? 0 : Math.min(facadeMost, Math.max(0, width - WALK_BAND - kerb));
  return { facade, kerb };
};

/** The zone of a point of the pavement for `kind`: off the paving, or with no facade in reach, open ground past the kerb's band. */
export const zoneOf = (w: Pavement, kind: StreetPropKind): Zone => {
  const bands = bandsOf(w, kind);
  if (w.kerb <= bands.kerb) return "kerb";
  if (w.facade <= bands.facade) return "facade";
  return w.onWalk && w.facade <= bands.facade + WALK_BAND ? "walk" : "open";
};

/**
 * Whether `kind` may stand in `zone`: a zoned kind anywhere but the walking way and the other kind's band; with no
 * kerb in reach (a square, a pedestrian street, a courtyard) the facade's band is the kerb's kinds' too.
 */
export const fitsZone = (kind: StreetPropKind, zone: Zone, kerbless = false): boolean => {
  const own = PROP_ZONE[kind];
  return own === undefined || zone === "open" || zone === own || (kerbless && own === "kerb" && zone === "facade");
};

/** Whether a piece of `kind` on pavement `w` stands in its zone. */
export const inZone = (w: Pavement, kind: StreetPropKind): boolean => fitsZone(kind, zoneOf(w, kind), w.kerb === Infinity);

const r1 = (v: number): number => Math.round(v * 10) / 10 + 0;

/**
 * Where a piece of `kind` at p stands in its zone: p itself when it does; a piece of the kerb's band in the walking way
 * or the facade's band moves straight across the pavement, to `KERB_SPOT` from the kerb (at most the band's width) or
 * `KERB_SPOT` past the walking way from the facade, no nearer the kerb than that (with no kerb in reach also back
 * `KERB_SPOT` into the facade's band), the nearest of them by `ZONE_MOVE` at most, to a point in its zone
 * that `ok` takes. Null when there is none, and for a piece of the
 * facade's band off it: the stage 2 and 3 rules set those by their venues' walls, so one off its band has no room there
 * (it goes).
 */
export const intoZone = (site: Site, p: Pt, kind: StreetPropKind, ok: (q: Pt) => boolean = () => true): Pt | null => {
  const w = pavementAt(site, p);
  if (inZone(w, kind)) return p;
  if (PROP_ZONE[kind] !== "kerb") return null;
  const bands = bandsOf(w, kind);
  const ways: { from: Pt; by: number }[] = [];
  if (w.fromKerb) ways.push({ from: w.fromKerb, by: Math.min(KERB_SPOT, bands.kerb) - w.kerb });
  if (w.fromFacade) ways.push({ from: w.fromFacade, by: Math.min(bands.facade + WALK_BAND + KERB_SPOT, w.facade + w.kerb - KERB_SPOT) - w.facade });
  if (w.fromFacade && !w.fromKerb) ways.push({ from: w.fromFacade, by: bands.facade - KERB_SPOT - w.facade });
  ways.sort((a, b) => Math.abs(a.by) - Math.abs(b.by));
  for (const { from, by } of ways) {
    if (Math.abs(by) > ZONE_MOVE) continue;
    const q = { x: r1(p.x + from.x * by), z: r1(p.z + from.z * by) };
    if (inZone(pavementAt(site, q), kind) && ok(q)) return q;
  }
  return null;
};

/** The rule's control numbers: pieces moved into their zone and pieces gone with none, per kind. */
export interface ZoneStats {
  readonly moved: Record<string, number>;
  readonly dropped: Record<string, number>;
}

/** A placed piece as the zones read it: its kind, point and the plan's group. */
interface ZonedPiece {
  readonly prop: StreetPropKind;
  readonly p: Pt;
  readonly from?: string;
}

/**
 * The zones over one placement (ADR-0094 stage 5): the pieces the plan pins to points of the map (OSM's nodes, the
 * crowns' trees, the plan's positions) stay where the map has them, the rest stand in their zones.
 */
export class ZoneRule {
  readonly stats: ZoneStats = { moved: {}, dropped: {} };
  private readonly site: Site;
  private readonly pinned: ReadonlySet<string>;

  constructor(site: Site, plan: PropsPlan) {
    this.site = site;
    this.pinned = new Set(plan.items.filter((i) => i.position !== undefined || i.points !== undefined).map((i) => i.id));
  }

  /** Whether q is in the zone of the piece's kind (anywhere for a pinned piece or a kind with no zone). */
  fits(x: ZonedPiece, q: Pt): boolean {
    return this.free(x) || inZone(pavementAt(this.site, q), x.prop);
  }

  /** Where the piece starts (`intoZone`, the spot `ok` takes), counted when moved; null when it goes, counted. */
  start(x: ZonedPiece, ok: (q: Pt) => boolean): Pt | null {
    if (this.free(x)) return x.p;
    const q = intoZone(this.site, x.p, x.prop, ok);
    const count = q === null ? this.stats.dropped : q === x.p ? null : this.stats.moved;
    if (count) count[x.prop] = (count[x.prop] ?? 0) + 1;
    return q;
  }

  private free(x: ZonedPiece): boolean {
    return PROP_ZONE[x.prop] === undefined || this.pinned.has(x.from ?? "");
  }
}
