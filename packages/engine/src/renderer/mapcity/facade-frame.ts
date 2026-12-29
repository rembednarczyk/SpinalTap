import type { BuildingUse, RoofShape } from "@seki/core";
import type { RemembrancePlace } from "@seki/sim";
import type { BellTower } from "./landmarks/bell-towers";
import type { MappedCanopy } from "./landmarks/match";
import { ROOF_DETAIL, WALL_DETAIL } from "../../npr/detail-layers";
import { type FacadeStyle, ROOF_STYLE, SHOPFRONT_BIT, WINDOW_STYLE, type WallMaterial, facadeStyle } from "./facade-style";
import { type Box2, type Obb, type P2, offsetRing, orientedBox, signedArea } from "./polygon";
import { POND } from "../../npr/koi-pond";
import { pondWall } from "./koi-wall";
import { type BandGap, type WallPlate, bandGaps } from "./wall-plates";
import type { Rgba } from "../mesh-sink";
import type { Uv } from "./sink-ops";

/**
 * The measured frame of a building from the map (ADR-0044): its outline, levels and walls
 * classified against the neighbours, shared by the near facade, the far block and the signs.
 */

export interface MapBuilding {
  readonly id: number;
  /** Clean counter-clockwise outline in world metres. */
  readonly ring: readonly P2[];
  /** Ground floor level (the entity's y). */
  readonly base: number;
  /** Lowest ground under the outline: the walls reach down to it on a slope. */
  readonly foot: number;
  readonly height: number;
  readonly levels: number;
  readonly use: BuildingUse;
  readonly roof?: number;
  /** The roof's shape from the map (ADR-0064) and its ridge across the long side. */
  readonly roofShape?: RoofShape;
  readonly roofAcross?: boolean;
  readonly name?: string;
  readonly look: number;
  /** Shop windows on the ground floor (from the map); absent: chosen from the look. */
  readonly shopfront?: boolean;
  /** Openings through the facade into a room on the ground floor (ADR-0045), in world metres. */
  readonly doorways?: readonly WorldDoorway[];
  /** Street passages through the ground floor, lined inside (ADR-0048). */
  readonly passages?: readonly WorldPassage[];
  /** Lifted over the street (a covered footbridge, ADR-0048): the walls start at `foot`, an underside closes them; `base` stays the street. */
  readonly lifted?: boolean;
  /** A roof on posts of the map (G-063): drawn as a plain slab on its posts, no storeys. */
  readonly canopy?: MappedCanopy;
  /** Parts of it from the map stand on it, lifted (G-049): its towers and turrets are theirs. */
  readonly carriesParts?: boolean;
  /** The church's bell towers from the data (`BELL_TOWERS`, G-215): none where absent. */
  readonly towers?: readonly BellTower[];
  /** A tower of the map standing as a building of its own (G-232): a tower's facade whatever its size. */
  readonly freeTower?: boolean;
  /** The walls' material and `#rrggbb` colour from the map (G-244): bare brick, not the use's plaster. */
  readonly material?: WallMaterial;
  readonly wallColour?: string;
  /** A landmark, a church, a public or a listed house: its walls are kept, whatever its district (ADR-0143 P3a-3). */
  readonly kept?: true;
  /** Shop signs hang from wrought-iron brackets (the Old Town, ADR-0048). */
  readonly bracketSigns?: boolean;
  /** Metres of Lublin 2077's superstructure over `top` (ADR-0051). */
  readonly rise?: number;
  /** Density (0..1) of the cables, ads, pipes and neon this building hangs over the street (ADR-0051). */
  readonly clutter?: number;
  /** The venues' fronts from the Asian Shop Pack under their boards (ADR-0096 rule 6). */
  readonly shopfronts?: true;
  /** Landmarks next to it the superstructure keeps off (G-050): world outlines and tops (world y). */
  readonly landmarks?: readonly { readonly ring: readonly P2[]; readonly top: number }[];
  /** The map's venues in or at it (ADR-0064 stage 4): world points, 2077 names, neon colours. */
  readonly venues?: readonly MapVenue[];
  /** The places of remembrance within reach of its signs (ADR-0074 §6, G-943): its signs keep off them (`remembrance-clear.ts`). */
  readonly remembrance?: readonly RemembrancePlace[];
  /** The game's neons on or by its walls (G-1668): its trim bands break round them (`bandGaps`). */
  readonly plates?: readonly WallPlate[];
}

/** A venue of the map on a building, its point in world metres (ADR-0064 stage 4). */
export interface MapVenue {
  readonly x: number;
  readonly z: number;
  readonly name: string;
  readonly color: string;
}

/** A doorway in world metres: the middle of the opening on a wall, its width, bottom and top (world y). */
export interface WorldDoorway {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly bottom: number;
  readonly top: number;
}

/** A passage through the building in world metres (ADR-0048): the view's, moved to the building's position. */
export interface WorldPassage {
  readonly from: P2;
  readonly to: P2;
  readonly width: number;
  /** World y of the floor at `from` and at `to`. */
  readonly floor: readonly [number, number];
  readonly spring: number;
  readonly crown: number;
}

export interface Wall {
  readonly a: P2;
  readonly b: P2;
  readonly length: number;
  /** Outward unit normal. */
  readonly nx: number;
  readonly nz: number;
  /** Another building stands against it, or it is on the map's edge: no windows, no signs. */
  readonly blind: boolean;
  /** Top of the neighbour against it (world y), or -Infinity: from three samples, for what hangs or is painted on it. */
  readonly coveredTo: number;
  /**
   * Lowest top of the neighbours against it along its whole length (world y), or -Infinity where
   * any stretch of it is open: what may leave the wall or its gable out (`hiddenWall`), so no
   * stretch a neighbour does not cover is left as a hole into the empty building.
   */
  readonly hiddenTo: number;
  /** On the map's edge (G-556): blind, facing nothing, so nothing hangs or is painted on it. */
  readonly edge?: true;
  /** Bay width that fits the wall a whole number of times; 0 for no windows. */
  readonly bay: number;
}

export interface FacadeFrame {
  readonly b: MapBuilding;
  readonly style: FacadeStyle;
  readonly box: Obb;
  readonly walls: readonly Wall[];
  /** Under the main cornice (top of the window zone plus the frieze). */
  readonly eave: number;
  readonly top: number;
  readonly storey: number;
  /** Height of the ground floor (1.25 storeys; the whole wall for a church). */
  readonly ground: number;
  /** The lookup of the buildings round it the walls were classified with: the signs keep out of them (`sign-room`). */
  readonly neighbour: NeighbourAt;
  /** The bounds of the buildings round it, so the signs sample `neighbour` only where one may stand. */
  readonly near: NeighboursNear;
}

/** Top (world y) of another building whose outline contains (x, z), or null. */
export type NeighbourAt = (x: number, z: number, self: number) => number | null;

/** The bounds of the other buildings that meet the box, or null where they are not known. */
export type NeighboursNear = (box: Box2, self: number) => readonly Box2[] | null;

/** Whether a wall runs along the edge of the map data, where the importer cut its building (G-556). */
export type MapEdgeAt = (a: P2, c: P2) => boolean;

/** The seed in the middle of one of 256 bins: the shader reads it back exactly. */
export const seedBin = (seed: number): number => (Math.min(Math.floor(Math.max(seed, 0) * 256), 255) + 0.5) / 256;

/** The detail layer's offset in uv2.x (ADR-0092): above any storey in decimetres. */
export const DETAIL_STEP = 128;

/** uv2 of a wall: x = storey (dm, integer) + 128 × its surface (`WALL_DETAIL`) + bay / 10, y = window style + seed. */
export const wallMeta = (storey: number, bay: number, style: number, seed: number, detail = 0): Uv => [
  (bay > 0 ? Math.round(storey * 10) + Math.round(Math.min(Math.max(bay, 0.5), 9.9) * 100) / 1000 : 0) + DETAIL_STEP * detail,
  style + seedBin(seed),
];
/** The storey (m) a wall's uv2.x carries, its surface's steps taken off, as `facadeDecode` reads it back. */
export const metaStorey = (x: number): number => (Math.floor(x + 0.0005) - DETAIL_STEP * Math.floor((x + 0.0005) / DETAIL_STEP)) / 10;
/** uv2 of a trim: the frame of a window, a cornice, a plinth, an ornament. The painted look leaves it calm (`wall-paint.ts`). */
export const trimMeta = (seed: number): Uv => [0, seedBin(seed)];
/** Where in the seed's bin a wall without windows has it, the others in its middle: the same seed to all but the painted look, which tells such a wall from a trim by it. */
export const PLAIN_WALL = 0.8;
/** uv2 of a wall without windows that is no trim: an attic, a gable, a passage's lining, a tower. */
export const plainMeta = (seed: number): Uv => [0, seedBin(seed) + (PLAIN_WALL - 0.5) / 256];
/** uv2 of a roof: x = 128 × its surface (`ROOF_DETAIL`), y = the roof style + seed. */
export const roofMeta = (seed: number, detail = 0): Uv => [DETAIL_STEP * detail, ROOF_STYLE + seedBin(seed)];

const SAMPLES = [0.15, 0.5, 0.85] as const;

const classify = (b: MapBuilding, a: P2, c: P2, neighbour: NeighbourAt): { blind: boolean; coveredTo: number } => {
  const len = Math.hypot(c.x - a.x, c.z - a.z) || 1;
  const nx = (c.z - a.z) / len;
  const nz = -(c.x - a.x) / len;
  let covered = Infinity;
  for (const t of SAMPLES) {
    const top = neighbour(a.x + (c.x - a.x) * t + nx * 0.6, a.z + (c.z - a.z) * t + nz * 0.6, b.id);
    // A part lifted onto its building (G-049) stands over it: the building under its walls is no firewall.
    if (top === null || (b.lifted && top <= b.foot + 0.1)) return { blind: false, coveredTo: -Infinity };
    covered = Math.min(covered, top);
  }
  return { blind: true, coveredTo: covered };
};

/** Step (m) and end margin (m) of the samples along a wall that decide whether a neighbour hides all of it. */
const HIDE_STEP = 0.1;
const HIDE_END = 0.02;

/**
 * The lowest top of the neighbours along the whole wall a..c, sampled every `HIDE_STEP` from 2 cm off its ends (the three
 * samples of `classify` miss a neighbour that covers them but not the stretch between or past
 * them: 74 walls of Lublin, 76 m of holes, were left out so, 21.11); -Infinity where one is open.
 */
const hiddenAlong = (b: MapBuilding, a: P2, c: P2, neighbour: NeighbourAt): number => {
  const len = Math.hypot(c.x - a.x, c.z - a.z) || 1;
  const nx = (c.z - a.z) / len;
  const nz = -(c.x - a.x) / len;
  const span = Math.max(len - 2 * HIDE_END, 0);
  const n = Math.max(1, Math.ceil(span / HIDE_STEP));
  let lowest = Infinity;
  for (let k = 0; k <= n; k++) {
    const t = (len < 2 * HIDE_END ? len / 2 : HIDE_END + (span * k) / n) / len;
    const top = neighbour(a.x + (c.x - a.x) * t + nx * 0.6, a.z + (c.z - a.z) * t + nz * 0.6, b.id);
    if (top === null || (b.lifted && top <= b.foot + 0.1)) return -Infinity;
    lowest = Math.min(lowest, top);
  }
  return lowest;
};

export const facadeFrame = (b: MapBuilding, neighbour: NeighbourAt, near: NeighboursNear = () => null, edge: MapEdgeAt = () => false): FacadeFrame => {
  const box = orientedBox(b.ring);
  const area = Math.abs(signedArea(b.ring));
  const style = facadeStyle({ use: b.use, levels: b.levels, height: b.height, ...(b.roof !== undefined ? { roof: b.roof } : {}), look: b.look, area, width: box.halfShort * 2, ...(b.shopfront !== undefined ? { shopfront: b.shopfront } : {}), ...(b.lifted ? { lifted: true } : {}), ...(b.roofShape ? { shape: b.roofShape } : {}), ...(b.freeTower ? { tower: true } : {}), ...(b.material ? { material: b.material } : {}), ...(b.wallColour ? { colour: b.wallColour } : {}) });
  const top = b.base + b.height;
  const eave = top - style.atticHeight;
  const levels = Math.max(1, Math.round(b.levels));
  const zone = Math.max(eave - b.base - (style.cornice ? 0.7 : 0.25), 2.4);
  const church = style.window === WINDOW_STYLE.church;
  // A free-standing tower stands in tiers of about 8 m; a church's windows are one tall row.
  const storey = style.freeTower ? zone / Math.max(1, Math.round(zone / 8) + 0.25) : church ? zone / 1.25 : Math.min(Math.max(zone / (levels + 0.25), 2.4), 7.5);
  const walls: Wall[] = [];
  for (let i = 0; i < b.ring.length; i++) {
    const a = b.ring[i] as P2;
    const c = b.ring[(i + 1) % b.ring.length] as P2;
    const length = Math.hypot(c.x - a.x, c.z - a.z);
    if (length < 0.05) continue;
    const side = classify(b, a, c, neighbour);
    // The rest of a building cut at the map's edge stands past it: a firewall there, drawn whole.
    const onEdge = !side.blind && edge(a, c);
    const { blind, coveredTo } = onEdge ? { blind: true, coveredTo: -Infinity } : side;
    const n = Math.max(1, Math.round(length / style.bay));
    walls.push({
      a,
      b: c,
      length,
      nx: (c.z - a.z) / length,
      nz: -(c.x - a.x) / length,
      blind,
      coveredTo,
      hiddenTo: blind && !onEdge ? hiddenAlong(b, a, c, neighbour) : -Infinity,
      ...(onEdge ? { edge: true as const } : {}),
      bay: blind || length < 1.4 || style.window === WINDOW_STYLE.none ? 0 : length / n,
    });
  }
  return { b, style, box, walls, eave, top, storey, ground: storey * 1.25, neighbour, near };
};

/** uv2 of the walls of this frame (the window style with the shop bit); `pond`: its first shop windows are the aquarium. */
export const frameWallMeta = (f: FacadeFrame, w: Wall, pond = pondWall(f, w)): Uv => {
  const [x, y] = wallMeta(f.storey, w.bay, f.style.window + (f.style.shopfront ? SHOPFRONT_BIT : 0), f.style.seed, WALL_DETAIL[f.style.wallDetail]);
  return [x, w.bay <= 0 ? y + (PLAIN_WALL - 0.5) / 256 : pond ? y + (POND.spot - 0.5) / 256 : y];
};

/** uv2 of this frame's roof surfaces. */
export const frameRoofMeta = (f: FacadeFrame): Uv => roofMeta(f.style.seed, ROOF_DETAIL[f.style.roofDetail]);

/** Walls a neighbour hides up to this building's top: not worth drawing. */
export const hiddenWall = (f: FacadeFrame, w: Wall): boolean => w.blind && w.hiddenTo >= f.top - 0.1;

/** The plinth band round a building's foot (`planNearBuilding`): dark stone `out` metres off its walls, from `below` under its foot to `above` over its ground floor's line. */
export const PLINTH_BAND = { out: 0.06, below: 0.2, above: 0.55 } as const;

/** Where a building's plinth band runs (world y), or null: none on a lifted building or across the game's doorways. */
export const plinthBand = (b: MapBuilding): { readonly bottom: number; readonly top: number } | null =>
  b.lifted || b.doorways?.length ? null : { bottom: b.foot - PLINTH_BAND.below, top: b.base + PLINTH_BAND.above };

/** A band round the whole outline sticking `out` metres off the walls from `bottom` to `top` (world y). */
export interface TrimBand {
  readonly out: number;
  readonly bottom: number;
  readonly top: number;
  /** Where it breaks round the game's neons (G-1668). */
  readonly gaps?: readonly BandGap[];
}

/**
 * The trim bands over the plinth (`planNearBuilding`), in the order drawn: the string course over the
 * ground floor, the main cornice's two steps under the eave and the cap of a block's flat roof. Shared
 * with the glitch scan, so what hangs on a wall keeps out of them (G-191).
 */
export const trimBands = (f: FacadeFrame): readonly TrimBand[] => {
  const s = f.style;
  const b = f.b;
  const out: TrimBand[] = [];
  if (s.stringCourse && !b.lifted && f.ground + 0.6 < f.eave - b.base) out.push({ out: 0.12, bottom: b.base + f.ground, top: b.base + f.ground + 0.22 });
  if (s.cornice) out.push({ out: 0.18, bottom: f.eave - 0.55, top: f.eave - 0.3 }, { out: 0.42, bottom: f.eave - 0.3, top: f.eave });
  if (s.window === WINDOW_STYLE.block) out.push({ out: 0.08, bottom: f.top - 0.1, top: f.top + 0.15 });
  const plates = b.plates;
  if (!plates?.length) return out;
  return out.map((t) => {
    const outer = offsetRing(b.ring, t.out);
    const gaps = outer ? bandGaps(b.ring, outer, t.out, t.bottom, t.top, plates) : [];
    return gaps.length ? { ...t, gaps } : t;
  });
};

/** Colours of a building's parts, with the dressing flag in alpha. */
export interface Palette {
  readonly wall: Rgba;
  readonly trim: Rgba;
  readonly plinth: Rgba;
  readonly roof: Rgba;
}
