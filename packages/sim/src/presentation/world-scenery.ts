import { type EntityId, tileOfBounds, tileSlot } from "@seki/core";
import { MAP_CHUNKS } from "../content/lublin/sites";
import type { SceneryItem } from "../content/lublin/city";
import { WORLD_SCENERY, worldSceneryOf } from "../content/world-map";
import { lazy } from "../content/lazy";
import { SCENERY_TIERS, type SceneryCatalog, type SceneryChunk, chunkedSceneryCatalog } from "./scenery-catalog";

/** The map's chunks, each filed in the map tile under its centre, as the index holds it (ADR-0115 commit 6). */
const WORLD_SCENERY_CHUNKS = lazy((): readonly SceneryChunk[] =>
  MAP_CHUNKS.map((c) => {
    const t = tileOfBounds(c.bounds);
    return { id: c.id, bounds: c.bounds, tile: tileSlot(t.col, t.row) };
  }),
);

/**
 * The game's scenery by chunk and ring (ADR-0115 point 2): each map chunk's views of `WORLD_SCENERY`
 * (those naming it: the chunk their point lies in, or the nearest), with its tile's ids. A chunk's
 * views are made at the first question about it, with those of the chunks before it in its tile
 * (ADR-0115 A2); the rest of the city is not.
 */
export const WORLD_SCENERY_CATALOG: SceneryCatalog = chunkedSceneryCatalog(WORLD_SCENERY_CHUNKS, worldSceneryOf);

/** Each view of the whole `WORLD_SCENERY` with the id the catalog gives it, by the very view (the parts are shared). */
const WORLD_SCENERY_IDS = lazy((): readonly (EntityId | null)[] => {
  const ids = new Map<SceneryItem, EntityId>();
  for (const c of WORLD_SCENERY_CATALOG.chunks()) for (const t of SCENERY_TIERS) WORLD_SCENERY_CATALOG.itemsOf(c.id, t).forEach((s, i) => ids.set(s, WORLD_SCENERY_CATALOG.viewId(c.id, t, i)));
  return WORLD_SCENERY.map((s) => ids.get(s) ?? null);
});

/**
 * The id the game gives the `i`-th view of `WORLD_SCENERY` (null for one past its tile's span): what
 * frames the city as the renderer does (the patrols' air, the furniture's fixed blocks, the glitch
 * scan) takes it, because the map city orders some of its work by the views' ids. It reads the whole
 * city (ADR-0115 A2: the engine's readers go per chunk in step C).
 */
export const worldSceneryId = (i: number): EntityId | null => WORLD_SCENERY_IDS()[i] ?? null;
