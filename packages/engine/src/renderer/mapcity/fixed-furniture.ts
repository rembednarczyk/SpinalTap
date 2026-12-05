import type { EntityId, StreetPropItem } from "@seki/core";
import { GAME_SCENERY, type SceneryIndex } from "../scenery-held";
import { cellKey } from "./map-index";
import { PROP_BLOCK } from "./prop-shapes";

/**
 * Which furniture block a map barrier (ADR-0077) joins must not depend on what else the port
 * holds at the moment (ADR-0115, #1349): with the scenery in rings it comes in by chunks, in the
 * order the player travels. The answer is the city's instead: a block holds furniture when a
 * view of the city's scenery puts a piece other than a barrier there, whether the port holds it
 * or not. Read per chunk (ADR-0115 C1): the chunks whose pieces may lie in the block, each one's
 * furnished blocks counted once, as a baked navigation or light index is (no runtime state).
 */
export interface FixedFurniture {
  /** Does block `key` hold furniture for view `id` with `items`? Null when the view is not the catalog's (then the blocks held decide). */
  furnished(key: string, id: EntityId, items: readonly StreetPropItem[]): boolean | null;
}

/**
 * How far past its chunk's bounds a piece of the chunk's views may lie (m): a room's detail goes in the chunk of
 * its first piece (`ROOM_DETAIL_SCENERY`), and the longest reaches some 200 m on (a test holds the city to this).
 */
export const PIECE_REACH = PROP_BLOCK;

/**
 * The blocks with furniture by the chunks of a catalog (ADR-0115 C1). Until C1 the table was the whole
 * `WORLD_SCENERY` in its order, and a block held furniture for a view when a view before it put some there; in
 * the city every barrier lands in the same block with "any view" as with "a view before it" (a test checks each),
 * and "any view" needs no order of the whole list, so a block asks only the chunks whose pieces may reach it.
 */
export const chunkedFurniture = (index: SceneryIndex): FixedFurniture => {
  const byChunk = new Map<string, ReadonlySet<string>>();
  const blocksOf = (chunk: string): ReadonlySet<string> => {
    let keys = byChunk.get(chunk);
    if (!keys) {
      const out = new Set<string>();
      for (const s of index.catalog.itemsOf(chunk, "near")) {
        if (s.view.kind !== "street-props") continue;
        for (const i of s.view.items) if (i.prop !== "barrier") out.add(cellKey(i.x + s.at.x, i.z + s.at.z, PROP_BLOCK));
      }
      byChunk.set(chunk, (keys = out));
    }
    return keys;
  };
  return {
    furnished(key, id, items) {
      const at = index.locate(id);
      const s = at ? index.catalog.itemsOf(at.chunk, at.tier)[at.i] : undefined;
      // Only the very view of the catalog: another scene's or a test's view keeps the blocks held.
      if (s?.view.kind !== "street-props" || s.view.items !== items) return null;
      const [i, j] = key.split(":").map(Number) as [number, number];
      const [minX, minZ] = [i * PROP_BLOCK - PIECE_REACH, j * PROP_BLOCK - PIECE_REACH];
      const [maxX, maxZ] = [(i + 1) * PROP_BLOCK + PIECE_REACH, (j + 1) * PROP_BLOCK + PIECE_REACH];
      return index.catalog.chunks().some((c) => c.bounds.minX <= maxX && c.bounds.maxX >= minX && c.bounds.minZ <= maxZ && c.bounds.maxZ >= minZ && blocksOf(c.id).has(key));
    },
  };
};

/** The game's scenery (`WORLD_SCENERY_CATALOG` under the ids `RenderSync` gives it). A view off its tiles (an entity's, a test's) is never its. */
export const WORLD_FURNITURE: FixedFurniture = chunkedFurniture(GAME_SCENERY);
