import { type EntityId, tileOfBounds, tileSlot } from "@seki/core";
import { MAP_CHUNKS } from "../content/lublin/sites";
import { WORLD_SCENERY } from "../content/world-map";
import { type ListedSceneryCatalog, sceneryCatalog } from "./scenery-catalog";

/**
 * The game's scenery by chunk and ring (ADR-0115 point 2): `WORLD_SCENERY` over the map's chunks,
 * which every view of it names (the chunk its point lies in, or the nearest). Each chunk is filed in
 * the map tile under its centre, as the index holds it, and its views take that tile's ids (ADR-0115
 * commit 6). Read on first use.
 */
export const WORLD_SCENERY_CATALOG: ListedSceneryCatalog = sceneryCatalog(WORLD_SCENERY, () =>
  MAP_CHUNKS.map((c) => {
    const t = tileOfBounds(c.bounds);
    return { id: c.id, bounds: c.bounds, tile: tileSlot(t.col, t.row) };
  }),
);

/**
 * The id the game gives the `i`-th view of `WORLD_SCENERY` (null for one past its tile's span): what
 * frames the city as the renderer does (the patrols' air, the furniture's fixed blocks, the glitch
 * scan) takes it, because the map city orders some of its work by the views' ids.
 */
export const worldSceneryId = (i: number): EntityId | null => WORLD_SCENERY_CATALOG.idOf(i);
