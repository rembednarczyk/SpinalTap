import { mapChunkOf } from "./map-layer";
import { lublinTables } from "./tile-slot";
import type { LublinMapChunkData } from "./types";

/**
 * Every chunk of the city as the map tiles' `map` layer holds it (ADR-0115 B3), in the city's
 * order: what the city map draws and names, without the chunks' content. A city a tool or a test
 * set without the layer has it cut from its chunks, the same cut `pnpm osm:build` writes.
 */
export const LUBLIN_MAP_CHUNKS: readonly LublinMapChunkData[] = lublinTables().map ?? lublinTables().chunks.map(mapChunkOf);
