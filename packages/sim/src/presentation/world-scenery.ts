import { MAP_CHUNKS } from "../content/lublin/sites";
import { WORLD_SCENERY } from "../content/world-map";
import { type SceneryCatalog, sceneryCatalog } from "./scenery-catalog";

/**
 * The game's scenery by chunk and ring (ADR-0115 point 2): `WORLD_SCENERY` over the map's chunks,
 * which every view of it names (the chunk its point lies in, or the nearest). Read on first use.
 */
export const WORLD_SCENERY_CATALOG: SceneryCatalog = sceneryCatalog(WORLD_SCENERY, () => MAP_CHUNKS.map((c) => ({ id: c.id, bounds: c.bounds })));
