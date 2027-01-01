/**
 * The decals of Lublin 2077 on the walls (ADR-0058 stage 6), placed by rules from the map data, no
 * list of points, so they carry over to new districts with `pnpm osm:props`:
 * 1. **Graffiti** goes where the facade shader paints no glass, on the buildings of the districts
 *    that take it (`PAINT`: the market under the viaduct and the riverside most, the deptak some,
 *    the Old Town and the Rynek none, as the districts' character in ADR-0058), never on a
 *    landmark, a building of historic, sacred or civic use, one the map tags `historic` or
 *    `heritage` or one of the listed buildings the map does not tag (`LISTED_BUILDINGS`). Three places on a wall:
 *    - `street`: a wall without glass from the ground up (a garage's, a short stretch of an
 *      outline), the piece from `STREET_LIFT` over the pavement;
 *    - `pier`: a glazed wall at street level, between the ground floor's panes or under high ones
 *      (`ground`, the renderer's `groundGlass`), `PANE_ROOM` off them and under the first floor;
 *    - `mural`: a firewall over its lower neighbour where no holo-ad may hang (`holoMayHang`),
 *      from `MURAL_LIFT` over the neighbour's top;
 *    - `plinth`: on the face of the plinth band the renderer draws round a building's foot
 *      (`plinthBand`: dark stone 6 cm off the wall, up to 0.55 m over the ground floor's line),
 *      where the ground floor stands at least `PLINTH_MIN` over the paving: a building on a slope.
 *    The band hides the wall behind it, so a piece on the wall itself (the street's, a mural, a
 *    plate) starts `BAND_ROOM` over the band's top.
 *    A wall takes one piece per `WALL_STEP` of its length at most, by a hash of the building's
 *    place, the wall and the zone against the district's share.
 * 2. **A house number** (`addr:housenumber` of the building's outline in the map) on one wall
 *    without glass of its building facing the street of its `addr:street` (none without one), with
 *    none between the panes of a glazed one facing it, nearest its middle; its plate
 *    `PLATE_LIFT` over the pavement. The plate shows the map's number. Not on landmarks.
 * Every wall decal keeps `END_ROOM` from its wall's ends, its corners out of the neighbours taller
 * than it, its span off the venues' boards on the wall (`BOARD_ROOM`), its middle `PASSAGE_ROOM`
 * past a passage's half width (the game's `PASSAGES`, as the glitch scan has it) and off a building with the game's doorways or passages, and an open
 * ground in front of it at street level (`FRONT`); its bottom stays over the paving under both its
 * ends. The rest (stickers, gully grates) is in `props-decals-street.ts`. No decal goes into a
 * block of the renderer's furniture (`blockOf`) the furniture leaves empty: it would be a mesh more.
 */
import type { StreetPropItem, StreetPropKind } from "../../../packages/core/src/world/city-geo.ts";
import { HOUSE_PLATE, PLATE_MAX_LIFT, parseHouseNumber, plateVariant } from "../../../packages/core/src/world/decals.ts";
import { doorLayout } from "../../../packages/core/src/world/doors.ts";
import { segmentDistance } from "../../../packages/core/src/math/geometry2d.ts";
import type { Pt } from "./geometry.ts";
import type { Tags } from "./osm.ts";
import { addStreetDecals } from "./props-decals-street.ts";
import { seenFrom } from "./graffiti-seen.ts";
import { hiddenBy, masonryBefore } from "./graffiti-clear.ts";
import { type DecalSpot, paintCity } from "./graffiti-plan.ts";
import { LISTED_BUILDINGS } from "./listed-buildings.ts";
import { yawOf } from "./props-place.ts";
import type { Site } from "./props-site.ts";
import { loadRegister } from "./register.ts";

/** A pane of a wall's ground floor: metres along the wall from `a`, metres over its ground floor's line. */
export interface WallPane {
  readonly u0: number;
  readonly u1: number;
  readonly y0: number;
  readonly y1: number;
}

/** A drawn wall of a building of the map (`decal-walls.ts` takes them from the renderer's frames). */
export interface DecalWall {
  /** The building's place (`x,z` of its entity, one decimal): one per building. */
  readonly building: string;
  /** The map's element of its outline (`w…`, `r…`), "" for the game's own buildings. */
  readonly osm: string;
  readonly district: string;
  readonly use: string;
  readonly landmark: boolean;
  readonly a: Pt;
  readonly b: Pt;
  readonly nx: number;
  readonly nz: number;
  readonly length: number;
  /** The ground floor (world y): the shader's glass starts over it. */
  readonly base: number;
  readonly top: number;
  /** Where the wall shows from (world y): its foot, or a firewall's neighbour's top. */
  readonly from: number;
  readonly blind: boolean;
  /** The facade shader paints no glass on it at all (`glassFree`). */
  readonly glassFree: boolean;
  /**
   * The ground floor of a glazed wall as the facade shader paints it (`groundGlass`): its panes and
   * its height over `base` (the first floor's panes start over it). Absent on a wall without glass
   * and where the layout is not known (a church's lancets): such a wall takes graffiti on its plinth band only.
   */
  readonly ground?: { readonly panes: readonly WallPane[]; readonly height: number };
  /** A holo-ad may hang on it (`holoMayHang`). */
  readonly holo: boolean;
  /** The renderer's plinth band round the building's foot (world y), or null (`plinthBand`). */
  readonly band: { readonly bottom: number; readonly top: number } | null;
  /** How light its plaster and its plinth band are (linear, 0 to 1): what paint shows on them. */
  readonly light?: { readonly wall: number; readonly band: number };
  /** What the renderer bolts on it: pipes, air conditioners, scaffolds (along it from `a`, world y). */
  readonly fixtures?: readonly { readonly u0: number; readonly u1: number; readonly bottom: number; readonly top: number }[];
  /** The venues' fronts that stand out before it, with what they hide of it under them. */
  readonly fronts?: DecalWall["fixtures"];
  /** The bands that stick out of it from end to end: the string course, the cornice's steps, a flat roof's cap (world y). */
  readonly trims?: readonly { readonly bottom: number; readonly top: number }[];
  /** Its building has the game's doorways or passages. */
  readonly passages: boolean;
  /** The top (world y) of another building over a point, or null. */
  readonly neighbourTop: (x: number, z: number) => number | null;
  /** The venues' boards on it: along it from `a`, world y. */
  readonly boards: readonly {
    readonly u0: number;
    readonly u1: number;
    readonly bottom: number;
    readonly top: number;
  }[];
}

export interface DecalContext {
  /** Where the people of the gang of the snake stand (`TERRITORY_GROUPS`): its marks are near them only. */
  readonly hebi?: readonly Pt[];
  /** The map's ids of the houses on church land (`church-land.ts`): no graffiti goes on them. */
  readonly church?: ReadonlySet<string>;
  /** The ground the game puts the furniture on (the shaped terrain): a piece's `y`. */
  readonly groundY: (p: Pt) => number;
  /** The paving drawn at a point; the ground without it. */
  readonly surfaceY?: (p: Pt) => number;
  /** The tags of the buildings' outlines by the map's element. */
  readonly buildingTags?: ReadonlyMap<string, Tags>;
  /** Is a road lamp drawn as a utility pole there (`isPoleLamp`)? No stickers on its model. */
  readonly poleLamp?: (p: Pt) => boolean;
  /**
   * The renderer's furniture block a point is in (`PROP_BLOCK`): each block with pieces is a mesh of
   * its own, so a decal goes only into a block the furniture fills (no mesh more, ADR-0058).
   */
  readonly blockOf?: (p: Pt) => string;
  /**
   * The game's passages with their widths (`PASSAGES`: the hand-made ones too, which the chunks'
   * passages of `Site` lack): a wall decal keeps `PASSAGE_ROOM` past a passage's half width.
   */
  readonly passages?: readonly { readonly from: Pt; readonly to: Pt; readonly width: number }[];
}

export type DecalZone = "street" | "pier" | "mural" | "plinth";

/** Share of the walls of each zone that take a piece, by district (ADR-0058: the districts' character; a little on the way from the deptak to the castle, none in the Old Town). */
export const PAINT: Readonly<Record<string, number>> = {
  targ: 1,
  doki: 1,
  "shinsekai-7": 0.4,
  czechowka: 0.2,
  podwale: 0.2,
  kanal: 0,
};
const ZONE_SHARE: Readonly<Record<DecalZone, number>> = {
  street: 0.8,
  pier: 0.5,
  mural: 0.55,
  plinth: 0.4,
};
/** Uses and tags of the buildings no graffiti goes on. */
export const PROTECTED_USE: ReadonlySet<string> = new Set(["historic", "church", "civic"]);
/** The houses of the register of monuments (`data/nid/register.json`), the doubtful ones too. */
const REGISTERED: ReadonlySet<string> = new Set([...loadRegister().houses, ...loadRegister().doubtful].map((h) => h.id));
export const isProtected = (w: DecalWall, tags: Tags | undefined): boolean =>
  w.landmark || PROTECTED_USE.has(w.use) || tags?.historic !== undefined || tags?.heritage !== undefined || LISTED_BUILDINGS.has(w.osm.split("/")[0]!) || REGISTERED.has(w.osm.split("/")[0]!);

/** From a wall's ends, the venues' boards' ends and a passage's axis (m). */
export const END_ROOM = 0.3;
export const BOARD_ROOM = 0.3;
export const PASSAGE_ROOM = 3;
/** Graffiti's bottom over the pavement in the zones, the mural's over the neighbour, and their room under the wall's top (m). */
export const STREET_LIFT = 0.3;
export const MURAL_LIFT = 0.5;
const TOP_ROOM = 0.3;
/** The least plinth that takes graffiti, its bottom over the paving and its top under the ground floor (m). */
export const PLINTH_MIN = 0.9;
const PLINTH_FOOT = 0.12;
const PLINTH_HEAD = 0.05;
/** A piece on the wall itself keeps this far over the plinth band's top (m). */
export const BAND_ROOM = 0.05;
/** From a pane's edge and under the first floor (m): over the shader's mask's 5 cm samples and the place's 1 cm rounding. */
export const PANE_ROOM = 0.1;
/** A piece per this much wall at most (m). */
export const WALL_STEP = 9;
/** A house plate's bottom over the pavement (m), and how far in front of its wall a street's axis may run. */
export const PLATE_LIFT = 2.2;
/** The highest a plate's bottom goes over the pavement, over a plinth band on a slope (m). */
export const PLATE_HIGHEST = 3.2;
export const STREET_REACH = 14;
/** How far in front of a decal the ground must be open, and the corners' look-out for neighbours (m). */
export const FRONT = 0.4;
/** The neighbours are looked for this far off the wall, just before the paint on it and on its plinth band (m), and at least this often along the decal (m). */
const OUT = [0.03, 0.1];
const LOOK_STEP = 0.2;

const dmDown = (v: number): number => Math.floor(v * 10 + 1e-6) / 10;
const dmUp = (v: number): number => Math.ceil(v * 10 - 1e-6) / 10;
const r2 = (v: number): number => Math.round(v * 100) / 100 + 0;

export const pointOn = (w: DecalWall, u: number, out = 0): Pt => ({
  x: w.a.x + ((w.b.x - w.a.x) * u) / w.length + w.nx * out,
  z: w.a.z + ((w.b.z - w.a.z) * u) / w.length + w.nz * out,
});

/** A wall decal planned: its kind, middle along the wall, width, bottom and top (world y), variant from its lift. */
interface WallSpot {
  readonly kind: StreetPropKind;
  readonly u: number;
  readonly width: number;
  readonly bottom: number;
  readonly top: number;
  readonly variant: (lift: number, height: number) => number;
  /** The highest lift its variant holds (m). */
  readonly maxLift: number;
  /** Over the graffiti there before it. */
  readonly over?: boolean;
  /** Behind what is bolted on the wall. */
  readonly behind?: boolean;
}

/** Why a spot was turned down, for the importer's report. */
export type Reject = "neighbour" | "board" | "decal" | "passage" | "front" | "top" | "district" | "fixture" | "masonry";

/** A wall decal's stretch along its wall and its bottom and top (world y). */
type Rect = { readonly u0: number; readonly u1: number; readonly bottom: number; readonly top: number; readonly paint?: boolean };

/** Between two decals on one wall (m): a plate and graffiti, two zones' graffiti. */
export const DECAL_ROOM = 0.1;
/** Graffiti off the pipes and air conditioners on its wall (m). */
const FIXTURE_ROOM = 0.05;
/** And off the string course and the cornice (m). */
export const TRIM_ROOM = 0.3;
/** A pipe down the wall: high and thin. */
const isPipe = (r: Rect): boolean => r.top - r.bottom > 2.5 && r.u1 - r.u0 < 0.5;
/** Round a door's leaf: its frame and the lamp or panel over it (m). */
export const DOOR_FRAME = 0.15;

/** The doors on a wall (their feet on its face, facing out with it) as stretches of it, frames included. */
export const doorsOn = (w: DecalWall, doors: readonly StreetPropItem[]): Rect[] => {
  const dx = (w.b.x - w.a.x) / w.length;
  const dz = (w.b.z - w.a.z) / w.length;
  return doors.flatMap((d) => {
    const u = (d.x - w.a.x) * dx + (d.z - w.a.z) * dz;
    const off = (d.x - w.a.x) * w.nx + (d.z - w.a.z) * w.nz;
    if (Math.abs(off) > 0.1 || u < -0.5 || u > w.length + 0.5 || Math.cos(d.yaw - yawOf(w.nx, w.nz)) < 0.99) return [];
    const l = doorLayout(d.variant);
    return [{ u0: u - l.width / 2 - DOOR_FRAME, u1: u + l.width / 2 + DOOR_FRAME, bottom: d.y - DOOR_FRAME, top: d.y + l.height + DOOR_FRAME }];
  });
};

/** The least height a piece is painted (m). */
const MIN_HEIGHT = 0.2;

const groundAt = (ctx: DecalContext, p: Pt): number => Math.max(ctx.groundY(p), ctx.surfaceY?.(p) ?? -Infinity);

/** The highest paving under a stretch of the wall, looked at just in front of it. */
const pavingUnder = (ctx: DecalContext, w: DecalWall, u0: number, u1: number): number => Math.max(...[u0, (u0 + u1) / 2, u1].map((u) => groundAt(ctx, pointOn(w, u, 0.15))));

/**
 * The checks every wall decal passes; the piece, or why not. The spots come inside the wall's ends
 * and over the paving (`graffitiSpots`, `plateSpot`); the bottom is rounded up to its 0.1 m step.
 */
const settle = (site: Site, w: DecalWall, s: WallSpot, ctx: DecalContext, street: boolean, taken: Rect[]): StreetPropItem | Reject => {
  const u0 = s.u - s.width / 2;
  const u1 = s.u + s.width / 2;
  const at = pointOn(w, s.u);
  const y = r2(ctx.groundY(at));
  const lift = dmUp(s.bottom - y);
  const height = dmDown(s.top - (y + lift));
  if (height < MIN_HEIGHT || lift < 0 || lift > s.maxLift + 1e-6) return "top";
  const bottom = y + lift;
  const top = bottom + height;
  const looks = Math.ceil(s.width / LOOK_STEP);
  for (let i = 0; i <= looks; i++) for (const out of OUT) {
    const p = pointOn(w, u0 + (s.width * i) / looks, out);
    if ((w.neighbourTop(p.x, p.z) ?? -Infinity) > bottom) return "neighbour";
  }
  if (w.boards.some((b) => b.u0 < u1 + BOARD_ROOM && b.u1 > u0 - BOARD_ROOM && b.bottom < top + BOARD_ROOM && b.top > bottom - BOARD_ROOM)) return "board";
  if (s.kind === "graffiti" && !s.behind && w.fixtures?.some((b) => b.u0 < u1 + FIXTURE_ROOM && b.u1 > u0 - FIXTURE_ROOM && b.bottom < top && b.top > bottom)) return "fixture";
  if (s.kind === "graffiti" && w.fronts?.some((b) => b.u0 < u1 + FIXTURE_ROOM && b.u1 > u0 - FIXTURE_ROOM && b.bottom < top && b.top > bottom)) return "fixture";
  if (s.kind === "graffiti" && w.trims?.some((b) => b.bottom < top + TRIM_ROOM - 0.1 && b.top > bottom - TRIM_ROOM + 0.1)) return "fixture";
  if (taken.some((b) => !(s.over && b.paint) && b.u0 < u1 + DECAL_ROOM && b.u1 > u0 - DECAL_ROOM && b.bottom < top + DECAL_ROOM && b.top > bottom - DECAL_ROOM)) return "decal";
  if (w.passages || site.nearPassage(at, PASSAGE_ROOM)) return "passage";
  if (ctx.passages?.some((p) => segmentDistance(at.x, at.z, p.from.x, p.from.z, p.to.x, p.to.z) < p.width / 2 + PASSAGE_ROOM)) return "passage";
  if (street && !site.standable(pointOn(w, s.u, FRONT))) return "front";
  taken.push({ u0, u1, bottom, top, paint: s.kind === "graffiti" });
  return {
    prop: s.kind,
    x: r2(at.x),
    y,
    z: r2(at.z),
    yaw: Math.round(yawOf(w.nx, w.nz) * 10000) / 10000,
    variant: s.variant(lift, height),
  };
};

/**
 * The highest a decal from u0 to u1 may reach on a glazed wall (world y): `PANE_ROOM` under the
 * lowest pane beside or over it and under the first floor; -Infinity on a wall of unknown panes.
 */
export const paneCap = (w: DecalWall, u0: number, u1: number): number => {
  if (!w.ground) return -Infinity;
  const near = w.ground.panes.filter((p) => p.u0 < u1 + PANE_ROOM && p.u1 > u0 - PANE_ROOM);
  return w.base + Math.min(w.ground.height, ...near.map((p) => p.y0)) - PANE_ROOM;
};

/** The stretches from s0 to s1 clear of the panes that start under `y` over the ground floor, `PANE_ROOM` round them. */
const clearOfPanes = (panes: readonly WallPane[], y: number, s0: number, s1: number): [number, number][] => {
  const out: [number, number][] = [];
  let u = s0;
  const blocked = panes
    .filter((p) => p.y0 < y)
    .map((p): [number, number] => [p.u0 - PANE_ROOM, p.u1 + PANE_ROOM])
    .sort((p, q) => p[0] - q[0]);
  for (const [a, b] of blocked) {
    if (a > u) out.push([u, Math.min(a, s1)]);
    u = Math.max(u, b);
  }
  if (u < s1) out.push([u, s1]);
  return out.filter(([a, b]) => b > a);
};

/** The highest stretch from `bottom` to `cap` between the bands that stick out of the wall, `TRIM_ROOM` off them. */
const clearOfTrims = <S extends { readonly bottom: number; readonly cap: number }>(w: DecalWall, s: S): S => {
  let best = { bottom: s.bottom, cap: s.bottom };
  let from = s.bottom;
  for (const b of [...(w.trims ?? []), { bottom: s.cap + TRIM_ROOM, top: Infinity }].sort((p, q) => p.bottom - q.bottom)) {
    const cap = Math.min(s.cap, b.bottom - TRIM_ROOM);
    if (cap - from > best.cap - best.bottom) best = { bottom: from, cap };
    from = Math.max(from, b.top + TRIM_ROOM);
  }
  return { ...s, ...best };
};

/** The free stretches a wall has for graffiti in a zone, one per `WALL_STEP` of its length; what goes on them is `paintCity`'s. */
const graffitiStretches = (w: DecalWall, zone: DecalZone, ctx: DecalContext): Pick<DecalSpot, "u0" | "u1" | "bottom" | "cap">[] => {
  // A firewall is one stretch for a mural as far as it goes.
  const count = zone === "mural" ? 1 : zone === "street" ? Math.max(1, Math.floor(w.length / (WALL_STEP * 1.6))) : Math.max(1, Math.floor(w.length / WALL_STEP));
  const slot = w.length / count;
  const overBand = (w.band?.top ?? -Infinity) + BAND_ROOM;
  return Array.from({ length: count }, (_, k) => [k * slot + END_ROOM, (k + 1) * slot - END_ROOM] as const).flatMap(([s0, s1]) => {
    if (s1 - s0 < 0.7) return [];
    const paving = pavingUnder(ctx, w, s0, s1);
    const street = Math.max(paving + STREET_LIFT, overBand);
    if (zone === "mural") return [{ u0: s0, u1: s1, bottom: Math.max(w.from + MURAL_LIFT, overBand), cap: w.top - TOP_ROOM }];
    // A venue's board along the wall: under it.
    const under = Math.min(w.top - TOP_ROOM, ...w.boards.filter((b) => b.u0 <= s0 && b.u1 >= s1 && b.bottom > street).map((b) => b.bottom - BOARD_ROOM));
    if (zone === "street") return [{ u0: s0, u1: s1, bottom: street, cap: under }];
    // Not in the gap before a neighbour that covers the wall over its band.
    if (zone === "plinth") return w.band && w.from < w.band.top && w.base - paving >= PLINTH_MIN ? [{ u0: s0, u1: s1, bottom: Math.max(paving + PLINTH_FOOT, w.band.bottom), cap: w.band.top - PLINTH_HEAD }] : [];
    const [u0, u1] = clearOfPanes(w.ground?.panes ?? [], street + 1.6 + PANE_ROOM - w.base, s0, s1).sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0] ?? [0, 0];
    return u1 - u0 < 0.7 ? [] : [{ u0, u1, bottom: street, cap: Math.min(w.top - TOP_ROOM, paneCap(w, u0, u1)) }];
  });
};

/** The zones a wall offers graffiti. */
export const zonesOf = (w: DecalWall): DecalZone[] => [
  ...(w.glassFree && !w.blind ? ["street" as const] : []),
  ...(w.glassFree && w.blind && !w.holo ? ["mural" as const] : []),
  "plinth",
  // Last: the pieces between the panes go round those of the plinth band.
  ...(!w.glassFree && !w.blind && w.ground ? ["pier" as const] : []),
];

/** The names of the streets whose axes run in front of the wall at u (its middle by default), within `STREET_REACH`. */
export const streetsInFront = (site: Site, w: DecalWall, u = w.length / 2): Set<string> => {
  const out = new Set<string>();
  for (let d = 1; d <= STREET_REACH; d += 1) {
    const q = pointOn(w, u, d);
    for (const st of site.streets) {
      for (let k = 0; k + 1 < st.line.length; k++) {
        const a = st.line[k]!;
        const b = st.line[k + 1]!;
        if (st.name && segmentDistance(q.x, q.z, a.x, a.z, b.x, b.z) < 1) out.add(st.name);
      }
    }
  }
  return out;
};

/** A house plate on a wall at u, `PLATE_LIFT` over the paving and over the plinth band; null where it would rise out of sight or reach a pane. */
const plateAt = (w: DecalWall, u: number, ctx: DecalContext, no: NonNullable<ReturnType<typeof parseHouseNumber>>): WallSpot | null => {
  const half = HOUSE_PLATE.width / 2;
  const paving = pavingUnder(ctx, w, u - half, u + half);
  const bottom = Math.max(paving + PLATE_LIFT, (w.band?.top ?? -Infinity) + BAND_ROOM);
  // A plinth band high over a steep street would lift the plate out of a passer-by's sight.
  if (bottom > paving + PLATE_HIGHEST) return null;
  const top = Math.min(bottom + HOUSE_PLATE.height + 0.1, w.top - 0.2);
  if (!w.glassFree && paneCap(w, u - half, u + half) < top) return null;
  return { kind: "house-plate", u, width: HOUSE_PLATE.width, bottom, top, variant: (lift) => plateVariant({ ...no, lift }), maxLift: PLATE_MAX_LIFT };
};

/**
 * The house plate of a building: on its longest wall without glass that faces the street of its
 * `addr:street`; with none, between the panes of its longest glazed wall facing it that has room,
 * nearest the wall's middle, the street in front of the plate itself. None without `addr:street`
 * (a plate shows the number alone, so on a wall of another street it would read as that
 * street's: T-125).
 */
const plateSpot = (site: Site, walls: readonly DecalWall[], tags: Tags, ctx: DecalContext): { w: DecalWall; s: WallSpot } | null => {
  const no = parseHouseNumber(tags["addr:housenumber"]);
  if (!no) return null;
  const fits = walls.filter((w) => !w.landmark && (w.glassFree || w.ground) && !w.blind && w.length >= HOUSE_PLATE.width + 2 * END_ROOM);
  const street = tags["addr:street"];
  if (!street) return null;
  const facing = fits.filter((w) => streetsInFront(site, w).has(street));
  facing.sort((p, q) => q.length - p.length);
  const plain = facing.find((w) => w.glassFree);
  if (plain) {
    const s = plateAt(plain, plain.length / 2, ctx, no);
    return s ? { w: plain, s } : null;
  }
  const half = HOUSE_PLATE.width / 2;
  for (const w of facing) {
    const mid = w.length / 2;
    const us = clearOfPanes(w.ground?.panes ?? [], Infinity, END_ROOM, w.length - END_ROOM)
      .filter(([a, b]) => b - a >= HOUSE_PLATE.width)
      .map(([a, b]) => Math.min(Math.max(mid, a + half), b - half))
      .sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid))
      // A pier far off the middle of a wide pane may no longer face the street the middle faces.
      .filter((u) => streetsInFront(site, w, u).has(street));
    for (const u of us) {
      const s = plateAt(w, u, ctx, no);
      if (s) return { w, s };
    }
  }
  return null;
};

/** The street furniture whose light falls on a wall by night. */
const LAMPS: ReadonlySet<StreetPropKind> = new Set(["lamp-road", "lamp-park", "lamp-pastoral", "lamp-candelabra", "lamp-modern-pole", "lamp-wall-lantern"]);
/** How far a lamp in front of the wall is from u on it (m); Infinity where it stands behind it. */
const lampAway = (l: Pt, w: DecalWall, u: number): number => {
  const p = pointOn(w, u);
  return (l.x - p.x) * w.nx + (l.z - p.z) * w.nz > 0 ? Math.hypot(l.x - p.x, l.z - p.z) : Infinity;
};

export interface DecalsOut {
  /** Pieces placed per kind and district. */
  readonly per: Record<string, Record<string, number>>;
  /** Spots turned down, by reason. */
  readonly rejected: Record<string, number>;
}

/**
 * Adds the decals to the furniture per chunk (after it: the stickers go on its poles and cabinets,
 * the grates keep off its manholes): the walls' here, the street's in `addStreetDecals`.
 */
export const addDecals = (byChunk: Map<string, StreetPropItem[]>, site: Site, walls: readonly DecalWall[], ctx: DecalContext): DecalsOut => {
  const per: Record<string, Record<string, number>> = {};
  const rejected: Record<string, number> = {};
  // The blocks of the renderer's furniture meshes the furniture fills: a decal adds to one, never makes its own.
  const blockOf = ctx.blockOf;
  const blocks = new Set(blockOf ? [...byChunk.values()].flat().map(blockOf) : []);
  const put = (item: StreetPropItem): void => {
    const chunk = site.chunkAt(item);
    if (!chunk) return;
    if (blockOf && !blocks.has(blockOf(item))) {
      rejected[`${item.prop} block`] = (rejected[`${item.prop} block`] ?? 0) + 1;
      return;
    }
    const list = byChunk.get(chunk.id) ?? [];
    list.push(item);
    byChunk.set(chunk.id, list);
    (per[item.prop] ??= {})[chunk.district] = (per[item.prop]?.[chunk.district] ?? 0) + 1;
  };
  const street = addStreetDecals(byChunk, site, ctx, rejected);
  const doors = [...byChunk.values()].flat().filter((i) => i.prop === "door");
  const byBuilding = new Map<string, DecalWall[]>();
  for (const w of walls) byBuilding.set(w.building, [...(byBuilding.get(w.building) ?? []), w]);
  const spots: DecalSpot[] = [];
  const seen = seenFrom(site.chunks);
  const lamps = [...byChunk.values()].flat().filter((i) => LAMPS.has(i.prop));
  const hidden = hiddenBy([...byChunk.values()].flat(), site.chunks);
  const masonry = masonryBefore(site.chunks);
  for (const [building, list] of byBuilding) {
    const tags = ctx.buildingTags?.get(list[0]!.osm);
    // What each wall already carries: its doors (ADR-0058 stage 9), then the plate, the graffiti round them.
    const taken = list.map((w): Rect[] => doorsOn(w, doors));
    const plate = tags ? plateSpot(site, list, tags, ctx) : null;
    if (plate) {
      const got = settle(site, plate.w, plate.s, ctx, true, taken[list.indexOf(plate.w)]!);
      if (typeof got === "string") rejected[`house-plate ${got}`] = (rejected[`house-plate ${got}`] ?? 0) + 1;
      else put(got);
    }
    if (isProtected(list[0]!, tags) || ctx.church?.has(list[0]!.osm)) continue;
    list.forEach((w, k) => {
      // Where a hand stops to write: the wall's ends, its doors and pipes.
      const edges = [0, w.length, ...taken[k]!.flatMap((r) => [r.u0, r.u1]), ...(w.fixtures ?? []).filter(isPipe).map((r) => (r.u0 + r.u1) / 2)];
      const along = { x: (w.b.x - w.a.x) / w.length, z: (w.b.z - w.a.z) / w.length };
      for (const zone of zonesOf(w)) {
        graffitiStretches(w, zone, ctx).map((s) => clearOfTrims(w, s)).forEach((s, i) => {
          spots.push({
            ...s, building, zone, key: `${building}:${k}:${zone}:${i}`, length: w.length, edges,
            light: zone === "plinth" ? w.light?.band ?? 0.1 : w.light?.wall ?? 0.4,
            hidden: (r, away, turn) => hidden({ at: pointOn(w, r.u), along, n: { x: w.nx, z: w.nz }, half: r.width / 2, bottom: r.bottom, top: r.top }, ctx.groundY(pointOn(w, r.u)), away, turn),
            at: (u) => pointOn(w, u),
            front: { x: w.nx, z: w.nz },
            ground: (u) => ctx.groundY(pointOn(w, u)),
            lamp: (u) => lamps.reduce((m, l) => Math.min(m, lampAway(l, w, u)), w.boards.some((b) => b.u1 > u - 4 && b.u0 < u + 4) ? 3 : Infinity),
            seen: (u, y, eyes) => seen(pointOn(w, u), { x: w.nx, z: w.nz }, ctx.groundY(pointOn(w, u)), y, eyes),
            share: (PAINT[w.district] ?? 0) * ZONE_SHARE[zone],
            put: (p) => {
              // A building over a district's edge: the piece goes by the district it is in.
              const got = (PAINT[site.chunkAt(pointOn(w, p.u))?.district ?? ""] ?? 0) <= 0 ? "district"
                : masonry((u) => pointOn(w, u), p.u - p.width / 2, p.u + p.width / 2, { x: w.nx, z: w.nz }, p.bottom - ctx.groundY(pointOn(w, p.u))) ? "masonry" : settle(site, w, { kind: "graffiti", ...p }, ctx, zone !== "mural", taken[k]!);
              if (typeof got === "string") rejected[`graffiti ${got}`] = (rejected[`graffiti ${got}`] ?? 0) + 1;
              else put(got);
              return typeof got !== "string";
            },
          });
        });
      }
    });
  }
  paintCity(spots, ctx.hebi ?? []);
  for (const s of street) put(s.item);
  return { per, rejected };
};
