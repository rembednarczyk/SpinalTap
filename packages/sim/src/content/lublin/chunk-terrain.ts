import type { TerrainGrid } from "@seki/core";
import { flightGrid } from "./shape";
import { tilesLeftCheck } from "./tile-slot";
import { type SteepWay, type WayRamp, shapeWays, waySegments } from "./steep-ways";
import type { LublinChunkData } from "./types";

/**
 * The game's terrain by chunk (ADR-0115): each chunk's grid computed when it is first asked for,
 * from its own grid and the map's items near it, to the bit what the whole map's pass (`laid` of
 * every chunk, the steep ways, `underDecks`, `stitchSeams`) gives it. Pattern: Lazy Load (Fowler,
 * PoEAA) per chunk, with each step's reach bounded:
 * - `laid` reads the chunk's own grid and the items near it (`rampsNear`, bounded by `shapeGrid`'s blocks);
 * - a steep way reaching it is laid at the heights baked with it (the whole map's laid ground under its line);
 * - the points `underDecks` lowers under the decks and the seams set on a coarser neighbour's surface
 *   are baked with the chunk (`patch`): the decks lower the cells sharing a corner in every grid at once,
 *   and a seam reads its owner's grid, so either would read the neighbours' neighbourhood.
 * So a chunk's terrain reads the content of the chunks near it alone (ADR-0115 B3c6d1e, `terrainReach`).
 * Pattern for the seams: the crack fixing of terrain patches of different density (de Boer's
 * geomipmapping, Ulrich's chunked LOD), done once when the map is baked, not when a chunk loads.
 */
export interface ChunkTerrainInputs {
  /** The map's chunks in table order. */
  readonly chunks: readonly LublinChunkData[];
  /** A chunk's grid with the pads, ramps, flights, digs and breaklines laid (`terrain.ts`). */
  readonly laid: (c: LublinChunkData) => TerrainGrid;
  /** The steep ways meeting the box, in the ways' order over the whole map; all of them without a box. */
  readonly ways: (box?: Box) => readonly SteepWay[];
  /** A steep way laid at its baked heights, or null where the terrain lets a walker up it as it is. */
  readonly laidWay: (w: SteepWay) => WayRamp | null;
  /** The points of a chunk's grid the decks and the seams move, `[index, height, …]` (baked). */
  readonly patch: (id: string) => readonly number[];
}

export interface ChunkTerrain {
  /** A chunk's shaped terrain, as `SHAPED_TERRAIN` has it. */
  readonly terrainOf: (id: string) => TerrainGrid;
  /** The steep ways' ramps over the whole map, in the ways' order (`WAY_RAMPS`). */
  readonly wayRamps: () => WayRamp[];
  /** The chunks whose laid grid has been computed so far (for the tests: what one chunk costs). */
  readonly laidSoFar: () => readonly string[];
}

type Box = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
const extentOf = (g: TerrainGrid): Box => ({ minX: g.originX, maxX: g.originX + (g.cols - 1) * g.cell, minZ: g.originZ, maxZ: g.originZ + (g.rows - 1) * g.cell });
const grown = (b: Box, by: number): Box => ({ minX: b.minX - by, maxX: b.maxX + by, minZ: b.minZ - by, maxZ: b.maxZ + by });

/**
 * How far past its line a steep way's ramp may change a grid (m): more than its half width and
 * blend (`steep-ways.ts`, 2.5 + 1.5) and the cell `flightGrid` grows its reach by (5 m at most).
 * A way taken that reaches no point changes nothing, so the margin only has to be enough.
 */
const WAY_REACH = 16;

/** The grid with the points of `patch` (`[index, height, …]`) set: a copy, the grid given stays as it is. */
export const patched = (g: TerrainGrid, patch: readonly number[]): TerrainGrid => {
  if (patch.length === 0) return g;
  const heights = [...g.heights];
  for (let i = 0; i + 1 < patch.length; i += 2) heights[patch[i]!] = patch[i + 1]!;
  return { ...g, heights };
};

export const chunkTerrain = (inputs: ChunkTerrainInputs): ChunkTerrain => {
  const byId = new Map(inputs.chunks.map((c) => [c.id, c]));
  const laidOrder: string[] = [];
  const memo = new Map<string, TerrainGrid>();
  // A chunk's grid goes once its content is no longer held (ADR-0115 B3c8b): made afresh, the same, once it is back.
  const check = tilesLeftCheck((held) => {
    for (const id of memo.keys()) if (!held?.(id)) memo.delete(id);
  });
  const terrainOf = (id: string): TerrainGrid => {
    check();
    const known = memo.get(id);
    if (known) return known;
    const c = byId.get(id)!;
    const laid = inputs.laid(c);
    laidOrder.push(id);
    const ramps = inputs.ways(grown(extentOf(c.terrain), WAY_REACH)).flatMap((w) => inputs.laidWay(w) ?? []);
    const shaped = shapeWays(flightGrid(laid, waySegments(ramps)), ramps);
    const out = patched(shaped, inputs.patch(id));
    memo.set(id, out);
    return out;
  };
  return {
    terrainOf,
    wayRamps: () => inputs.ways().flatMap((w) => inputs.laidWay(w) ?? []),
    laidSoFar: () => [...laidOrder],
  };
};
