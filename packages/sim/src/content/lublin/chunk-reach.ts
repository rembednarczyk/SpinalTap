import { SpatialHash } from "@seki/core";
import type { LublinChunkData } from "./types";

/**
 * The chunks near a place by their bounds alone (ADR-0115 B3b): what a map tile's index holds of a
 * chunk, never its content, so a reader asks for the content of the chunks its result depends on
 * and of no other. Pattern: Spatial Partition (Nystrom, "Game Programming Patterns") over the
 * chunks' bounds, as `SpatialHash` in core; a box query gives the chunks in the table's order, so
 * what a reader gathers from them keeps the order of the pass over the whole map.
 */

export interface Box {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface ChunkReach {
  /** The chunks whose bounds meet the box grown by `reach` metres on every side, in the table's order. */
  near(box: Box, reach: number): readonly LublinChunkData[];
  /** A chunk's place in the table. */
  order(c: LublinChunkData): number;
}

/** Side of the hash's cells (m): about a third of a chunk. */
const CELL = 64;

export const chunkReach = (chunks: readonly LublinChunkData[]): ChunkReach => {
  const hash = new SpatialHash<number>(CELL);
  chunks.forEach((c, i) => hash.insert(i, c.bounds.minX, c.bounds.minZ, c.bounds.maxX, c.bounds.maxZ));
  const index = new Map(chunks.map((c, i) => [c, i]));
  return {
    near: (b, reach) => hash.query(b.minX - reach, b.minZ - reach, b.maxX + reach, b.maxZ + reach).map((i) => chunks[i]!),
    order: (c) => index.get(c)!,
  };
};

/** Something listed in a chunk's content, computed once per chunk, the first time it is asked for. */
export const perChunk = <T>(compute: (c: LublinChunkData) => T): ((c: LublinChunkData) => T) => {
  const cache = new Map<LublinChunkData, T>();
  return (c) => {
    if (!cache.has(c)) cache.set(c, compute(c));
    return cache.get(c)!;
  };
};

/**
 * Whether `c` is the first chunk in the table listing an item (by `listed`), the one the pass over
 * the whole map takes it from: any other chunk listing it lies within `overhang` of `c`'s bounds
 * (the item lies at most half that past each chunk listing it; the data's invariant, tested).
 */
export const firstListing = (reach: ChunkReach, c: LublinChunkData, overhang: number, listed: (k: LublinChunkData) => boolean): boolean => {
  const at = reach.order(c);
  return !reach.near(c.bounds, overhang).some((k) => reach.order(k) < at && listed(k));
};
