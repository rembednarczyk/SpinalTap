import { type Box, type LublinChunkData, MAP_REACH } from "@seki/sim/lublin";

/**
 * The map's chunks near a place, for the renderer's readers of the map data (ADR-0115 B3c3): a reader asks about a
 * view of the chunks the scenery holds round the player, so it reads those chunks and their neighbours within its
 * reach, never the whole city, and a chunk whose tile is not in is read only by a place near it. Pattern: Spatial
 * Partition (Nystrom, "Game Programming Patterns") over the chunks' bounds (`MAP_REACH`, sim), each chunk's part
 * worked out the first time a place near it asks (Lazy Load, Fowler, PoEAA).
 */

/**
 * How far a place the renderer asks about may lie past the bounds of the chunk listing its item (m): a building's and
 * a roof on posts' position, a street's and a run of steps' points lie in their chunk's bounds (0 on the map of 6.12,
 * tested), and a view's position is the data's rounded to 0.1 m.
 */
export const AT_SLACK = 1;

/** The chunks whose bounds come within `reach` of the box, in the table's order. */
export const chunksNearBox = (box: Box, reach: number): readonly LublinChunkData[] => MAP_REACH.near(box, reach);

/** The chunks whose bounds come within `reach` of (x, z), in the table's order. */
export const chunksNear = (x: number, z: number, reach: number): readonly LublinChunkData[] => MAP_REACH.near({ minX: x, maxX: x, minZ: z, maxZ: z }, reach);

/** Something worked out of a chunk's data, once, the first time it is asked for (a cache to clear with the tile, B3c8). */
export const perMapChunk = <T>(compute: (c: LublinChunkData) => T): ((c: LublinChunkData) => T) => {
  const cache = new Map<LublinChunkData, T>();
  return (c) => {
    let v = cache.get(c);
    if (v === undefined && !cache.has(c)) cache.set(c, (v = compute(c)));
    return v as T;
  };
};

/**
 * A value keyed at an item's place, from the chunks within `AT_SLACK` of the place: what one map of the whole city
 * gave (`new Map(chunks.flatMap(...))` keeps the last chunk's in the table's order listing the key), each chunk's
 * keys worked out once.
 */
export const keyedAt = <T>(of: (c: LublinChunkData) => ReadonlyMap<string, T>): ((x: number, z: number, key: string) => T | undefined) => {
  const own = perMapChunk(of);
  return (x, z, key) => {
    let found: T | undefined;
    for (const c of chunksNear(x, z, AT_SLACK)) found = own(c).get(key) ?? found;
    return found;
  };
};
