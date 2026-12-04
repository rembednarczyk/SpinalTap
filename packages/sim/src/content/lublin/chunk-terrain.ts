import { type TerrainGrid, terrainHeightAt } from "@seki/core";
import type { GroundDeck } from "../../world/deck";
import { lazy } from "../lazy";
import { deckCorners, mapDecks, underDecks } from "./abutments";
import { type SeamSource, stitchedChunk } from "./seams";
import { flightGrid, mapHeight } from "./shape";
import { type SteepWay, type WayRamp, shapeWays, wayRamps, waySegments } from "./steep-ways";
import type { LublinChunkData } from "./types";

/**
 * The game's terrain by chunk (ADR-0115): each chunk's grid computed when it is first asked for,
 * from its own grid and the few neighbours its shaping reads, to the bit what the whole map's pass
 * (`laid` of every chunk, the steep ways, `underDecks`, `stitchSeams`) gives it. Pattern: Lazy Load
 * (Fowler, PoEAA) per chunk, with each step's reach bounded:
 * - `laid` reads the chunk's own grid and the lists of pads and ramps (bounded by `shapeGrid`'s blocks);
 * - a steep way's ramp reads the laid ground under its line, so a chunk takes the ways reaching it;
 * - `underDecks` lowers the points under a deck in every grid holding them at once, so a chunk is
 *   lowered with the grids sharing such a point with it, and theirs, until none is left;
 * - the seams take the coarser neighbour's surface, in `stitchSeams`' order (`stitchedChunk`).
 */
export interface ChunkTerrainInputs {
  /** The map's chunks in table order. */
  readonly chunks: readonly LublinChunkData[];
  /** A chunk's grid with the pads, ramps, flights, digs and breaklines laid (`terrain.ts`). */
  readonly laid: (c: LublinChunkData) => TerrainGrid;
  readonly ways: readonly SteepWay[];
  /** The ground walked at (x, z) from the terrain's height there: a bridge's deck over it. */
  readonly ground: (x: number, z: number, terrain: number) => number;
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
const meets = (a: Box, b: Box): boolean => a.minX <= b.maxX && b.minX <= a.maxX && a.minZ <= b.maxZ && b.minZ <= a.maxZ;
const extentOf = (g: TerrainGrid): Box => ({ minX: g.originX, maxX: g.originX + (g.cols - 1) * g.cell, minZ: g.originZ, maxZ: g.originZ + (g.rows - 1) * g.cell });
const grown = (b: Box, by: number): Box => ({ minX: b.minX - by, maxX: b.maxX + by, minZ: b.minZ - by, maxZ: b.maxZ + by });

/**
 * How far past its line a steep way's ramp may change a grid (m): more than its half width and
 * blend (`steep-ways.ts`, 2.5 + 1.5) and the cell `flightGrid` grows its reach by (5 m at most).
 * A way taken that reaches no point changes nothing, so the margin only has to be enough.
 */
const WAY_REACH = 16;
/** Slack for a grid's points off a world key by rounding (m). */
const SLACK = 1e-6;

export const chunkTerrain = (inputs: ChunkTerrainInputs): ChunkTerrain => {
  const { chunks } = inputs;
  const byId = new Map(chunks.map((c) => [c.id, c]));
  const index = new Map(chunks.map((c, i) => [c.id, i]));
  const extents = new Map(chunks.map((c) => [c.id, extentOf(c.terrain)]));
  const chunkOf = (id: string): LublinChunkData => byId.get(id)!;
  const memo = <T>(compute: (id: string) => T): ((id: string) => T) => {
    const cache = new Map<string, T>();
    return (id) => {
      if (!cache.has(id)) cache.set(id, compute(id));
      return cache.get(id)!;
    };
  };

  const laidOrder: string[] = [];
  const laid = memo((id) => {
    laidOrder.push(id);
    return inputs.laid(chunkOf(id));
  });

  // The steep ways' ramps (G-755), each read on the laid ground under its line, as `wayRamps` over the map.
  const under = (x: number, z: number): number => {
    const c = chunks.find((k) => x >= k.bounds.minX && x <= k.bounds.maxX && z >= k.bounds.minZ && z <= k.bounds.maxZ);
    return c ? terrainHeightAt(laid(c.id), x, z) : 0;
  };
  const wayCache = new Map<number, WayRamp[]>();
  const wayRampOf = (k: number): WayRamp[] => {
    if (!wayCache.has(k)) wayCache.set(k, wayRamps([inputs.ways[k]!], under, inputs.ground));
    return wayCache.get(k)!;
  };
  const wayBoxes = lazy(() =>
    inputs.ways.map((w) => grown({ minX: Math.min(...w.line.map((p) => p.x)), maxX: Math.max(...w.line.map((p) => p.x)), minZ: Math.min(...w.line.map((p) => p.z)), maxZ: Math.max(...w.line.map((p) => p.z)) }, WAY_REACH)),
  );
  const shaped = memo((id) => {
    const near = extents.get(id)!;
    const ramps = wayBoxes().flatMap((b, k) => (meets(b, near) ? wayRampOf(k) : []));
    return shapeWays(flightGrid(laid(id), waySegments(ramps)), ramps);
  });

  // The ground kept under the decks (G-736): `underDecks` lowers cells sharing a corner together,
  // in whichever grids hold them, and cells joined by none apart. A chunk is lowered with the cells
  // joined to its own, so with the grids holding them; the rest of those grids' cells are lowered
  // too, maybe without all theirs, but apart, so only this chunk's grid is kept.
  const decks = lazy((): readonly GroundDeck[] => mapDecks(chunks, (x, z) => mapHeight(chunks, x, z)));
  const cellsByKey = memo((id) => {
    const out = new Map<string, string[][]>();
    for (const cell of deckCorners(shaped(id), decks())) for (const key of cell) out.set(key, [...(out.get(key) ?? []), cell]);
    return out;
  });
  const decked = memo((id) => {
    const group = new Set([id]);
    const keys = new Set<string>();
    const todo: string[] = [];
    const take = (cells: readonly (readonly string[])[]) => {
      for (const cell of cells) {
        for (const key of cell) {
          if (keys.has(key)) continue;
          keys.add(key);
          todo.push(key);
        }
      }
    };
    take([...cellsByKey(id).values()].flat());
    for (let key = todo.pop(); key !== undefined; key = todo.pop()) {
      const [x, z] = key.split(",").map(Number) as [number, number];
      const at = { minX: x, maxX: x, minZ: z, maxZ: z };
      for (const c of chunks) {
        if (c.id === id || !meets(grown(extents.get(c.id)!, SLACK), at)) continue;
        group.add(c.id);
        take(cellsByKey(c.id).get(key) ?? []);
      }
    }
    const grids = new Map(chunks.filter((c) => group.has(c.id)).map((c) => [c.id, shaped(c.id)]));
    return underDecks(chunks, grids, decks()).get(id)!;
  });

  const src: SeamSource = {
    index,
    chunk: chunkOf,
    touching: (id) => {
      const b = chunkOf(id).bounds;
      return chunks.filter((c) => c.id !== id && meets(c.bounds, b)).map((c) => c.id);
    },
    cell: (id) => shaped(id).cell,
    grid: decked,
  };
  const terrainOf = memo((id) => stitchedChunk(src, id));
  return {
    terrainOf,
    wayRamps: () => inputs.ways.flatMap((_, k) => wayRampOf(k)),
    laidSoFar: () => [...laidOrder],
  };
};
