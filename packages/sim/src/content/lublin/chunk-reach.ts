import { SpatialHash } from "@seki/core";
import { lublinTables, mapChunkHeld } from "./tile-slot";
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

/**
 * Something listed in a chunk's content, computed once per chunk, the first time it is asked for. When map tiles left
 * (`LublinTables.left` grew, ADR-0115 B3c8a) it lets go of the chunks whose content is no longer held (`mapChunkHeld`: its
 * tile with the tiles its content reads), so what it kept of a tile gone goes with it, and a chunk asked for again
 * once its tile is back is computed afresh, to the same value. A computation that fails keeps nothing.
 */
export const perChunk = <T>(compute: (c: LublinChunkData) => T): ((c: LublinChunkData) => T) => {
  const cache = new Map<LublinChunkData, T>();
  let seen = 0;
  // The tables' counter, taken on the first call (the tables are in by then): a hit in a hot loop reads no slot.
  let left: (() => number) | null = null;
  return (c) => {
    left ??= lublinTables().left ?? NONE_LEFT;
    const n = left();
    if (n !== seen) {
      seen = n;
      for (const k of cache.keys()) if (!mapChunkHeld(k.id)) cache.delete(k);
    }
    let value = cache.get(c);
    if (value === undefined && !cache.has(c)) {
      value = compute(c);
      cache.set(c, value);
    }
    return value as T;
  };
};

/** The whole city's counter of tiles left: none ever leaves it. */
const NONE_LEFT = (): number => 0;

/** Edge of the cells `chunksNearPoint` keeps its lists by (m). */
export const POINT_CELL = 16;

/**
 * The chunks whose bounds come within `overhang` + `r` of a point (ADR-0115 B3c2b), for the readers of items lying up
 * to `overhang` past their chunk's bounds that ask point by point in a pass over a chunk's things (a passage, a flight).
 * Up to `r` = `pad` the list of the point's 16 m cell, the chunks within `overhang` + `pad` of the cell, kept: more
 * than the point's, never fewer, so the reader's own test on each item gives the same answer; past `pad` a query of
 * its own. The cells' lists are a cache to clear with the tiles (B3c8).
 */
export const chunksNearPoint = (reach: ChunkReach, overhang: number, pad: number): ((x: number, z: number, r: number) => readonly LublinChunkData[]) => {
  const cells = new Map<number, readonly LublinChunkData[]>();
  return (x, z, r) => {
    if (r > pad) return reach.near({ minX: x, maxX: x, minZ: z, maxZ: z }, overhang + r);
    const [cx, cz] = [Math.floor(x / POINT_CELL), Math.floor(z / POINT_CELL)];
    // A number, not a string: a pass asks at every sample (cells within ±32 km).
    const k = (cx + 2048) * 4096 + (cz + 2048);
    let known = cells.get(k);
    if (!known) {
      known = reach.near({ minX: cx * POINT_CELL, maxX: (cx + 1) * POINT_CELL, minZ: cz * POINT_CELL, maxZ: (cz + 1) * POINT_CELL }, overhang + pad);
      cells.set(k, known);
    }
    return known;
  };
};

/** The box of a flat list of x, z pairs. */
export const boxOfPairs = (pts: readonly number[]): Box => {
  let [minX, maxX, minZ, maxZ] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i + 1 < pts.length; i += 2) {
    minX = Math.min(minX, pts[i]!);
    maxX = Math.max(maxX, pts[i]!);
    minZ = Math.min(minZ, pts[i + 1]!);
    maxZ = Math.max(maxZ, pts[i + 1]!);
  }
  return { minX, maxX, minZ, maxZ };
};

/** Do two boxes come within `reach` of each other? */
export const boxesMeet = (a: Box, b: Box, reach: number): boolean => a.minX <= b.maxX + reach && a.maxX >= b.minX - reach && a.minZ <= b.maxZ + reach && a.maxZ >= b.minZ - reach;

/** Items the import lists in several chunks, found near a place, each once, in the order of the pass over the whole map that keeps an id's first listing. */
export interface ListedOnce<T> {
  /** The items a chunk is the first in the table to list. */
  own(c: LublinChunkData): readonly T[];
  /** The items whose boxes come within `reach` of the box, in the whole map's order. */
  near(box: Box, reach: number): T[];
  /** An item's place in the whole map's order (its first listing chunk's in the table, then its own there), once `near` or `own` gave it. */
  place(t: T): number;
}

/** Slack for a listing chunk's bounds off its item's box by rounding (m). */
const LISTED_SLACK = 0.01;

/**
 * Items the import lists in every chunk they meet, whole (a car park in each chunk its outline
 * crosses, ADR-0115 B3b2), gathered as `[...new Map(chunks.flatMap(list).map((t) => [id, t])).values()]`
 * over the whole map gathers them: each from the first chunk in the table listing it. A chunk
 * listing an item meets its box (tested), so the first one lies among the chunks the box meets, and
 * an item near a place among the chunks within `overhang` (the items' longest side, tested) of it.
 */
export const listedOnce = <T>(reach: ChunkReach, list: (c: LublinChunkData) => readonly T[], idOf: (t: T) => string, boxOf: (t: T) => Box, overhang: number): ListedOnce<T> => {
  const places = new Map<T, number>();
  const own = perChunk((c): readonly T[] => {
    const at = reach.order(c);
    const firsts = new Map<string, T>();
    for (const t of list(c)) {
      const id = idOf(t);
      if (!firsts.has(id) && !reach.near(boxOf(t), LISTED_SLACK).some((k) => reach.order(k) < at && list(k).some((u) => idOf(u) === id))) firsts.set(id, t);
    }
    const out = [...firsts.values()];
    // Up to 65 536 items a chunk.
    out.forEach((t, i) => places.set(t, at * 65536 + i));
    return out;
  });
  return { own, near: (box, r) => reach.near(box, r + overhang).flatMap((k) => own(k).filter((t) => boxesMeet(boxOf(t), box, r))), place: (t) => places.get(t)! };
};
/**
 * Whether `c` is the first chunk in the table listing an item (by `listed`), the one the pass over the whole map takes
 * it from (ADR-0115 B3c6d1e): every chunk listing an item lies within `overhang` of its `box` (the data's invariant,
 * tested), so whether one before `c` lists it is asked of those alone. A chunk's terrain takes the items of its
 * neighbours near it, so the chunks asked stay near it too, where the chunks round the neighbour's whole bounds (the
 * rule before B3c6d1e) reached the neighbour's other side.
 */
export const firstToList = (reach: ChunkReach, c: LublinChunkData, box: Box, overhang: number, listed: (k: LublinChunkData) => boolean): boolean => {
  const at = reach.order(c);
  return !reach.near(box, overhang).some((k) => reach.order(k) < at && listed(k));
};
