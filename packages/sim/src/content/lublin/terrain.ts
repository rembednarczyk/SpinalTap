import { type BlockStyle, type TerrainGrid, type Vec3, terrainHeightAt } from "@seki/core";
import type { StaticProp } from "../builders";
import { lazyArray, lazyHeight, lazyMap } from "../lazy";
import { breakGrid } from "./breaklines";
import { CASTLE_CELL, CASTLE_RAMPS } from "./castle-stairs";
import { chunkTerrain } from "./chunk-terrain";
import { FLIGHT_CELL, type GroundRect, type Pad, type Ramp, STEPS_CELL, fineUnder, flightGrid, refineGrid, shapeGrid } from "./shape";
import { bridgeDeckAt, deckGroundAt } from "./decks";
import { DIG_PADS, MAP_CHUNKS, PADS } from "./sites";
import { MAP_REACH } from "./map-chunks";
import { chunksNearPoint } from "./chunk-reach";
import { levelBands } from "./step-bands";
import { STEEP_WAYS, flightRampsNear, rampsNear, stepBandsOf, waysNear } from "./terrain-items";
import { type SteepWay, type WayRamp, laidWay } from "./steep-ways";
import { TERRAIN_BAKE } from "./terrain-bake.generated";
import { surfaceLiftAt } from "./surfaces";

const inside = (b: { minX: number; maxX: number; minZ: number; maxZ: number }, x: number, z: number): boolean => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;

/** W-3's site with its margins (ADR-0082): the fence, the quay, the basin and the strip south of them. */
const W3_SITE = { minX: 2470, maxX: 2615, minZ: 375, maxZ: 480 } as const;
const overlaps = (g: TerrainGrid, b: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number }): boolean =>
  g.originX <= b.maxX && g.originX + (g.cols - 1) * g.cell >= b.minX && g.originZ <= b.maxZ && g.originZ + (g.rows - 1) * g.cell >= b.minZ;
/**
 * A grid under W-3 refined to `FLIGHT_CELL` before the pads (ADR-0082, audit P2): on the import's
 * 5 m cell the zone's pad would pull the public strip and the metro's entrance down a cell past
 * the fence. Refining keeps the NMT's surface as it is; the pads then end within a metre.
 */
export const w3Grid = (g: TerrainGrid): TerrainGrid => (g.cell > FLIGHT_CELL && overlaps(g, W3_SITE) ? refineGrid(g, FLIGHT_CELL) : g);

/**
 * A grid with points a building site's dig moves (ADR-0087: within its blend) refined to
 * `FLIGHT_CELL`, else as it is: the import's 5 m cell would carry the dig a cell further, past the
 * fence. Refining keeps the surface as it is. The generator keeps the digs on grids of that cell
 * (`DIG_CELL`), so no grid of the map is refined for one now.
 */
export const siteGrid = (g: TerrainGrid, pads: readonly Pad[] = DIG_PADS): TerrainGrid =>
  g.cell > FLIGHT_CELL && pads.some((p) => overlaps(g, { minX: p.rect.minX - p.blend, maxX: p.rect.maxX + p.blend, minZ: p.rect.minZ - p.blend, maxZ: p.rect.maxZ + p.blend })) ? refineGrid(g, FLIGHT_CELL) : g;

/**
 * The terrain of the game's Lublin (ADR-0045): the map's grids with the pads and ramps of
 * `sites.ts` applied, by chunk id. The simulation walks on these and the renderer draws them.
 * The pads and the steps' ramps are shaped on the import's grid (G-236 round 3; Trasa
 * Podziemna's dig is in metres and holds on any grid of up to 5 m, G-252); only then is a grid
 * under a flight's ramp refined (to `STEPS_CELL`), which keeps that surface as it is, and the flights' ramps laid on
 * the finer points. Then the stretches of the ways walked on foot still too steep on that terrain
 * are laid at an even grade along them, on the finer grid too (G-755). Last the seams are
 * stitched (G-748): each grid's points by a coarser neighbour take its surface, so the chunks'
 * terrain meets there. The building sites' digs are laid with the flights' ramps, on a grid
 * refined under them (`siteGrid`). The steps under retaining walls (`breaklines.ts`, T-351) are
 * laid after them, on a grid refined to `BREAK_CELL`, with the flights between the walls.
 */
export const laidGrid = (c: { readonly terrain: TerrainGrid; readonly bounds: GroundRect }): TerrainGrid => laidWith(c, rampsNear(c.bounds), flightRampsNear(c.bounds));

/**
 * `laidGrid` with the ramps given (`RAMPS` and `FLIGHT_RAMPS` over the whole map, the pass before
 * ADR-0115 B3b; the chunk's own take those of the items near it, the same at every point).
 */
export const laidWith = (c: { readonly terrain: TerrainGrid }, ramps: readonly Ramp[], flights: readonly Ramp[]): TerrainGrid =>
  breakGrid(shapeGrid(flightGrid(siteGrid(shapeGrid(w3Grid(c.terrain), PADS, ramps)), flights, STEPS_CELL), DIG_PADS, flights));

/** A steep way laid at the heights baked with it (ADR-0115 B3c6d1e), or null where the terrain lets a walker up it. */
const bakedWay = (w: SteepWay): WayRamp | null => {
  const at = TERRAIN_BAKE.ways[w.id];
  return at ? laidWay(w.line, at[0], at[1]) : null;
};

/**
 * The terrain by chunk (ADR-0115): a chunk's grid is computed the first time it is read, from its
 * own and the map's items near it with what is baked with it, to the bit what the pass over the
 * whole map gives (`chunk-terrain.ts`).
 */
const TERRAIN = chunkTerrain({ chunks: MAP_CHUNKS, laid: laidGrid, ways: (box) => (box ? waysNear(box) : STEEP_WAYS), laidWay: bakedWay, patch: (id) => TERRAIN_BAKE.patches[id] ?? [] });
/** The steep ways' stretches laid (G-755), read on the ground walked there: a way on a bridge's deck is not on the bank under it. */
export const WAY_RAMPS = lazyArray(() => TERRAIN.wayRamps());
/** The ground before the flights were cut level into it (`levelBands`), of the chunks with one. */
const UNCUT: ReadonlyMap<string, TerrainGrid | null> = lazyMap(
  MAP_CHUNKS.map((c) => c.id),
  (id) => (stepBandsOf(id).length > 0 ? fineUnder(TERRAIN.terrainOf(id), CASTLE_RAMPS, CASTLE_CELL) : null),
  true,
);
export const SHAPED_TERRAIN: ReadonlyMap<string, TerrainGrid> = lazyMap(
  MAP_CHUNKS.map((c) => c.id),
  // The castle's stairs over the finished ground and in their own cells only (G-849), then the ground under the other flights level across them (G-2278).
  (id) => levelBands(fineUnder(TERRAIN.terrainOf(id), CASTLE_RAMPS, CASTLE_CELL), stepBandsOf(id)),
  // A chunk's grid goes once its content is no longer held (ADR-0115 B3c8b), as `chunkTerrain`'s does.
  true,
);

/** The chunks whose bounds meet a point's 16 m cell, in the table's order: those that may hold it (ADR-0115 B3c6d1). */
const near = chunksNearPoint(MAP_REACH, 0, 0);
/** Cells within this of the origin (m) have a key of their own in `chunksNearPoint`; past it (no chunk) every chunk is asked. */
const KEYED = 30_000;
const holding = (x: number, z: number): readonly (typeof MAP_CHUNKS)[number][] => (Math.abs(x) < KEYED && Math.abs(z) < KEYED ? near(x, z, 0) : MAP_CHUNKS);

/**
 * Ground height of the game's terrain at (x, z): the first chunk holding the point, or a bridge's
 * deck over it or a flight of steps hung off one (G-255), as the simulation's ground does. The chunk
 * is found in the index by its bounds (Spatial Partition, ADR-0115 B3c6d1), as `chunkAt`, not by a
 * pass over every chunk: a lookup reads the bounds of the few chunks round the point and no other.
 */
export const groundY = (x: number, z: number): number => {
  for (const c of holding(x, z)) {
    if (!inside(c.bounds, x, z)) continue;
    const g = SHAPED_TERRAIN.get(c.id);
    if (!g) return 0;
    return deckGroundAt(x, z, terrainHeightAt(g, x, z));
  }
  return 0;
};

/** `groundY` as it was before a flight of steps was cut level into it (G-2278): the terrace over the cut, for what stands on its edge. */
export const terraceY = (x: number, z: number): number => {
  const c = holding(x, z).find((k) => inside(k.bounds, x, z));
  const g = c && UNCUT.get(c.id);
  return g ? deckGroundAt(x, z, terrainHeightAt(g, x, z)) : groundY(x, z);
};

/** A point on the ground at (x, z), `up` metres above it, its height read on first use (`lazyHeight`, ADR-0115 B3b3b). */
export const ground = (x: number, z: number, up = 0): Vec3 => lazyHeight(x, z, () => groundY(x, z) + up);

/**
 * Height of the surface the renderer draws at (x, z): the ground and the lift of the paving laid
 * there (`SURFACE_LIFT`, ADR-0045), so what stands on a square or a carriageway is not sunk in it.
 */
export const surfaceY = (x: number, z: number): number => {
  const y = groundY(x, z);
  return y + surfaceLiftAt(x, z, bridgeDeckAt(x, z) === y);
};

/** How deep a level body may sit in the paving at its uphill side (m): a tyre's squash, not a sunk wheel. */
const REST_SINK = 0.05;

/**
 * Where the bottom of a level body (a car, which the renderer turns only by its yaw) rests on
 * the surface drawn under the points of its footprint (G-130): on the highest of them, sunk at
 * most `REST_SINK` and never below the lowest, so on a slope the uphill wheels keep out of the
 * paving and the downhill ones lift off it as little as they can.
 */
export const restingY = (points: readonly { readonly x: number; readonly z: number }[]): number => {
  const ys = points.map((p) => surfaceY(p.x, p.z));
  return Math.max(Math.min(...ys), Math.max(...ys) - REST_SINK);
};

/** A plane over the map: its height at a point and its rise per metre along world x and z. */
export interface SurfacePlane {
  readonly y: number;
  readonly gx: number;
  readonly gz: number;
}

/** How finely a cell of that reading a paving's edge crosses is read again (m). */
const LAID_FINE = 0.01;
/** How far apart over the plane a cell's corners stand when a paving's edge crosses it (m): half the lowest kerb's lift. */
const LAID_EDGE = 0.02;

/** A laid model's footprint (`laid` of its shape): half its width and depth, and its middle off its foot (0 when unset). */
export interface LaidFootprint {
  readonly x: number;
  readonly z: number;
  readonly dx?: number;
  readonly dz?: number;
}

/** How finely the surface under a laid cloth is read (m): a paving's edge, drawn 4-9 cm over the ground, steps under it. */
const LAID_STEP = 0.1;

/**
 * The plane a level-built cloth (a market's blanket of goods) rests on when laid on the surface drawn under it, a
 * rectangle round (x, z) turned by `yaw` as the furniture is (`turnLocal`), `half` its half width along its x and half
 * depth along its z (G-1507: on the sloping Plac Zamkowy a level one sank 10-50 cm at its uphill edge). Its slope is
 * its corners'; its height the mean of theirs, lifted over the highest point of the surface under it that stands over
 * that (a step of a paving's edge, a hump), so nothing of the cloth is sunk. A footprint off its foot (`dx`, `dz`: a sign
 * at a wall's foot, all of it out in front) is read where it lies, not round the foot into the wall (G-1517).
 */
export const restingPlane = (x: number, z: number, yaw: number, half: LaidFootprint): SurfacePlane => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const [mx, mz] = [half.dx ?? 0, half.dz ?? 0];
  const offset = (u: number, w: number) => {
    const [lx, lz] = [mx + u * half.x, mz + w * half.z];
    return { dx: lx * c + lz * s, dz: -lx * s + lz * c };
  };
  const at = (u: number, w: number) => {
    const { dx, dz } = offset(u, w);
    return surfaceY(x + dx, z + dz);
  };
  const [ll, rl, lr, rr] = [at(-1, -1), at(1, -1), at(-1, 1), at(1, 1)];
  const across = (rl + rr - ll - lr) / (4 * half.x);
  const along = (lr + rr - ll - rl) / (4 * half.z);
  const [gx, gz] = [across * c + along * s, -across * s + along * c];
  const [nu, nw] = [Math.max(1, Math.round((2 * half.x) / LAID_STEP)), Math.max(1, Math.round((2 * half.z) / LAID_STEP))];
  const middle = offset(0, 0);
  let y = (ll + rl + lr + rr) / 4 - gx * middle.dx - gz * middle.dz;
  const over = (u: number, w: number) => {
    const { dx, dz } = offset(u, w);
    return surfaceY(x + dx, z + dz) - gx * dx - gz * dz;
  };
  const rise: number[][] = [];
  for (let i = 0; i <= nu; i++) {
    rise.push([]);
    for (let j = 0; j <= nw; j++) y = Math.max(y, (rise[i]![j] = over((2 * i) / nu - 1, (2 * j) / nw - 1)));
  }
  // A cell a paving's edge crosses (its corners a kerb's step apart) is read finely: the surface over the plane rises
  // to the step's foot between the samples, by its slope up to a step's length (G-1517: 1-4 mm under a sign's foot).
  const [fu, fw] = [Math.ceil((2 * half.x) / nu / LAID_FINE), Math.ceil((2 * half.z) / nw / LAID_FINE)];
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nw; j++) {
      const corners = [rise[i]![j]!, rise[i + 1]![j]!, rise[i]![j + 1]!, rise[i + 1]![j + 1]!];
      if (Math.max(...corners) - Math.min(...corners) < LAID_EDGE) continue;
      for (let a = 0; a <= fu; a++)
        for (let b = 0; b <= fw; b++) y = Math.max(y, over((2 * (i + a / fu)) / nu - 1, (2 * (j + b / fw)) / nw - 1));
    }
  return { y, gx, gz };
};

/** How far a laid model's foot may stand off the plane under it and still rest on it (m): the float's rounding, not a step. */
const LAID_ON = 0.01;

/**
 * The plane a laid model (`laid` of its shape) follows: `restingPlane` where its foot at `y` stands on it, none where it
 * stands on a floor of its own (a car park's under the street, a stall's board), level there (G-1517).
 */
export const laidPlane = (x: number, y: number, z: number, yaw: number, half: LaidFootprint): SurfacePlane | null => {
  const plane = restingPlane(x, z, yaw, half);
  return Math.abs(y - plane.y) <= LAID_ON ? plane : null;
};

const VEHICLES: ReadonlySet<BlockStyle> = new Set<BlockStyle>(["car", "van", "wreck"]);

/**
 * A set piece's props in the world with its vehicles (car, van and wreck blocks) level on the
 * paving drawn under their boxes (G-130), not on the terrain under their middles or the set
 * piece's origin. The rest stay as placed.
 */
export const onPaving = (props: readonly StaticProp[]): StaticProp[] =>
  props.map((p) => {
    if (p.view.kind !== "block" || !p.view.skin || !VEHICLES.has(p.view.skin.style)) return p;
    const { x: w, y: h, z: d } = p.view.size;
    const under = [-0.5, 0, 0.5].flatMap((a) => [-0.5, 0, 0.5].map((b) => ({ x: p.center.x + w * a, z: p.center.z + d * b })));
    return { ...p, center: { ...p.center, y: restingY(under) + h / 2 } };
  });
