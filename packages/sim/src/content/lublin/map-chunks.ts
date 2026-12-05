import { KRAKOWSKIE_CHUNKS, NABRZEZE_CHUNKS, PODZAMCZE_CHUNKS, STARE_MIASTO_CHUNKS } from "./tables";
import { chunkReach } from "./chunk-reach";
import { mapHeight } from "./shape";
import type { LublinChunkData } from "./types";

/** The map's chunks in table order (the generated data, before the game's shaping). */
export const MAP_CHUNKS: readonly LublinChunkData[] = [...KRAKOWSKIE_CHUNKS, ...STARE_MIASTO_CHUNKS, ...PODZAMCZE_CHUNKS, ...NABRZEZE_CHUNKS];

/** The map's chunks by their bounds (ADR-0115 B3b): the chunks near a place, without their content. */
export const MAP_REACH = chunkReach(MAP_CHUNKS);

/**
 * How far a building's outline reaches past the bounds of the chunk listing it, at most (m): the
 * import files a building in one chunk, by its centre. 35.6 m on the map of 5.12 (a test pins it).
 */
export const BUILDING_OVERHANG = 40;

/** Height of the map's own terrain at (x, z): the grid of one chunk, chosen by the chunks' bounds (`mapHeight`). */
export const rawHeight = (x: number, z: number): number => mapHeight(MAP_CHUNKS, x, z);
