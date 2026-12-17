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
import { GRAFFITI_DESIGNS, GRAFFITI_MAX_LIFT, HOUSE_PLATE, PLATE_MAX_LIFT, graffitiVariant, parseHouseNumber, plateVariant } from "../../../packages/core/src/world/decals.ts";
import { doorLayout } from "../../../packages/core/src/world/doors.ts";
import { segmentDistance } from "../../../packages/core/src/math/geometry2d.ts";
import type { Pt } from "./geometry.ts";
import type { Tags } from "./osm.ts";
import { addStreetDecals } from "./props-decals-street.ts";
import { LISTED_BUILDINGS } from "./listed-buildings.ts";
import { fnv, unit, yawOf } from "./props-place.ts";
import type { Site } from "./props-site.ts";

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

/** Share of the walls of each zone that take a piece, by district (ADR-0058: the districts' character). */
export const PAINT: Readonly<Record<string, number>> = {
  targ: 1,
  doki: 1,
  "shinsekai-7": 0.5,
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
export const isProtected = (w: DecalWall, tags: Tags | undefined): boolean =>
  w.landmark || PROTECTED_USE.has(w.use) || tags?.historic !== undefined || tags?.heritage !== undefined || LISTED_BUILDINGS.has(w.osm.split("/")[0]!);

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
/** The widest piece between the panes (m). */
const PIER_WIDTH = 2.4;
/** A piece per this much wall at most (m). */
export const WALL_STEP = 9;
/** A house plate's bottom over the pavement (m), and how far in front of its wall a street's axis may run. */
export const PLATE_LIFT = 2.2;
/** The highest a plate's bottom goes over the pavement, over a plinth band on a slope (m). */
export const PLATE_HIGHEST = 3.2;
export const STREET_REACH = 14;
/** How far in front of a decal the ground must be open, and the corners' look-out for neighbours (m). */
export const FRONT = 0.4;
const OUT = 0.05;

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
}

/** Why a spot was turned down, for the importer's report. */
export type Reject = "neighbour" | "board" | "decal" | "passage" | "front" | "top" | "district";

/** A wall decal's stretch along its wall and its bottom and top (world y). */
type Rect = { readonly u0: number; readonly u1: number; readonly bottom: number; readonly top: number };

/** Between two decals on one wall (m): a plate and graffiti, two zones' graffiti. */
export const DECAL_ROOM = 0.1;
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
  for (const u of [u0, u1]) {
    for (const yy of [bottom, top]) {
      const p = pointOn(w, u, OUT);
      const n = w.neighbourTop(p.x, p.z);
      if (n !== null && n > yy) return "neighbour";
    }
  }
  if (w.boards.some((b) => b.u0 < u1 + BOARD_ROOM && b.u1 > u0 - BOARD_ROOM && b.bottom < top + BOARD_ROOM && b.top > bottom - BOARD_ROOM)) return "board";
  if (taken.some((b) => b.u0 < u1 + DECAL_ROOM && b.u1 > u0 - DECAL_ROOM && b.bottom < top + DECAL_ROOM && b.top > bottom - DECAL_ROOM)) return "decal";
  if (w.passages || site.nearPassage(at, PASSAGE_ROOM)) return "passage";
  if (ctx.passages?.some((p) => segmentDistance(at.x, at.z, p.from.x, p.from.z, p.to.x, p.to.z) < p.width / 2 + PASSAGE_ROOM)) return "passage";
  if (street && !site.standable(pointOn(w, s.u, FRONT))) return "front";
  taken.push({ u0, u1, bottom, top });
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

/**
 * The graffiti of a glazed wall at street level (`pier`): in each slot taken by hash, a piece in the
 * widest stretch of it clear of the panes it would reach (between the windows, or under the high
 * panes of a warehouse), its top under the panes over it and under the first floor (`paneCap`).
 */
const pierSpots = (w: DecalWall, ctx: DecalContext, key: string): WallSpot[] => {
  const g = w.ground;
  if (!g) return [];
  const share = (PAINT[w.district] ?? 0) * ZONE_SHARE.pier;
  const count = Math.max(1, Math.floor(w.length / WALL_STEP));
  const slot = w.length / count;
  const overBand = (w.band?.top ?? -Infinity) + BAND_ROOM;
  const out: WallSpot[] = [];
  for (let k = 0; k < count; k++) {
    const kk = `${key}:pier:${k}`;
    if (unit(kk) >= share) continue;
    const [s0, s1] = [k * slot + END_ROOM, (k + 1) * slot - END_ROOM];
    const tall = 0.5 + unit(`${kk}:h`) * 1.1;
    const reach = Math.max(pavingUnder(ctx, w, s0, s1) + STREET_LIFT, overBand) + tall + PANE_ROOM - w.base;
    const stretch = clearOfPanes(g.panes, reach, s0, s1).sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0];
    if (!stretch) continue;
    const room = stretch[1] - stretch[0];
    const maxW = Math.min(PIER_WIDTH, room);
    if (maxW < 0.6) continue;
    const width = dmDown(0.6 + unit(`${kk}:w`) * (maxW - 0.6));
    const u = stretch[0] + width / 2 + unit(`${kk}:u`) * (room - width);
    const bottom = Math.max(pavingUnder(ctx, w, u - width / 2, u + width / 2) + STREET_LIFT, overBand);
    const top = Math.min(w.top - TOP_ROOM, bottom + tall, paneCap(w, u - width / 2, u + width / 2));
    const d = fnv(`${kk}:d`) % GRAFFITI_DESIGNS;
    out.push({ kind: "graffiti", u, width, bottom, top, variant: (lift, height) => graffitiVariant({ design: d, width, height, lift }), maxLift: GRAFFITI_MAX_LIFT });
  }
  return out;
};

/** The graffiti spots of a wall in a zone, by hash: its size from the room the zone leaves. */
const graffitiSpots = (w: DecalWall, zone: DecalZone, ctx: DecalContext, key: string): WallSpot[] => {
  if (zone === "pier") return pierSpots(w, ctx, key);
  const share = (PAINT[w.district] ?? 0) * ZONE_SHARE[zone];
  const count = Math.max(1, Math.floor(w.length / WALL_STEP));
  const out: WallSpot[] = [];
  for (let k = 0; k < count; k++) {
    const kk = `${key}:${zone}:${k}`;
    if (unit(kk) >= share) continue;
    const slot = w.length / count;
    const room = slot - 2 * END_ROOM;
    const maxW = zone === "mural" ? Math.min(6, room) : Math.min(zone === "plinth" ? 2.4 : 3.2, room);
    const minW = zone === "mural" ? 2.5 : 0.6;
    if (maxW < minW) continue;
    const width = dmDown(minW + unit(`${kk}:w`) * (maxW - minW));
    const u = k * slot + END_ROOM + width / 2 + unit(`${kk}:u`) * (room - width);
    let bottom: number;
    let top: number;
    const overBand = (w.band?.top ?? -Infinity) + BAND_ROOM;
    if (zone === "mural") {
      bottom = Math.max(w.from + MURAL_LIFT, overBand);
      top = Math.min(w.top - TOP_ROOM, bottom + 1.5 + unit(`${kk}:h`) * 2.5);
    } else if (zone === "street") {
      bottom = Math.max(pavingUnder(ctx, w, u - width / 2, u + width / 2) + STREET_LIFT, overBand);
      top = Math.min(w.top - TOP_ROOM, bottom + 0.5 + unit(`${kk}:h`) * 1.1);
    } else {
      const paving = pavingUnder(ctx, w, u - width / 2, u + width / 2);
      if (!w.band || w.base - paving < PLINTH_MIN) continue;
      bottom = Math.max(paving + PLINTH_FOOT, w.band.bottom);
      top = w.band.top - PLINTH_HEAD;
    }
    const design = fnv(`${kk}:d`) % GRAFFITI_DESIGNS;
    out.push({
      kind: "graffiti",
      u,
      width,
      bottom,
      top,
      variant: (lift, height) => graffitiVariant({ design, width, height, lift, ...(zone === "plinth" ? { band: true } : {}) }),
      maxLift: GRAFFITI_MAX_LIFT,
    });
  }
  return out;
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
    if (isProtected(list[0]!, tags)) continue;
    list.forEach((w, k) => {
      for (const zone of zonesOf(w)) {
        for (const s of graffitiSpots(w, zone, ctx, `${building}:${k}`)) {
          // A building over a district's edge: the piece goes by the district it is in.
          const got = (PAINT[site.chunkAt(pointOn(w, s.u))?.district ?? ""] ?? 0) <= 0 ? "district" : settle(site, w, s, ctx, zone !== "mural", taken[k]!);
          if (typeof got === "string") rejected[`graffiti ${got}`] = (rejected[`graffiti ${got}`] ?? 0) + 1;
          else put(got);
        }
      }
    });
  }
  for (const s of street) put(s.item);
  return { per, rejected };
};
