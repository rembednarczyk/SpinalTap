import { CZECHOWKA_CHUNKS, KRAKOWSKIE_CHUNKS, NABRZEZE_CHUNKS, NIECALA_CHUNKS, PODWALE_CHUNKS, PODZAMCZE_CHUNKS, STARE_MIASTO_CHUNKS, CHOPINA_CHUNKS, NARUTOWICZA_CHUNKS } from "./tables";
import { chunkReach } from "./chunk-reach";
import { mapHeight } from "./shape";
import { mapChunkHeld } from "./tile-slot";
import type { LublinChunkData } from "./types";

/** The map's chunks in table order (the generated data, before the game's shaping). */
export const MAP_CHUNKS: readonly LublinChunkData[] = [...KRAKOWSKIE_CHUNKS, ...STARE_MIASTO_CHUNKS, ...PODZAMCZE_CHUNKS, ...NABRZEZE_CHUNKS, ...CZECHOWKA_CHUNKS, ...PODWALE_CHUNKS, ...NIECALA_CHUNKS, ...CHOPINA_CHUNKS, ...NARUTOWICZA_CHUNKS];

/** The map's chunks by their bounds (ADR-0115 B3b): the chunks near a place, without their content. */
export const MAP_REACH = chunkReach(MAP_CHUNKS);

/**
 * Whether the content round (x, z) is in (ADR-0115 B3c6d3b): every chunk there with the tiles its content reads
 * (`mapChunkHeld`), so a place of the content there may be read; always for the whole city.
 */
export const mapPointHeld = (x: number, z: number): boolean => MAP_REACH.near({ minX: x, maxX: x, minZ: z, maxZ: z }, 0).every((c) => mapChunkHeld(c.id));

/**
 * How far a building's outline reaches past the bounds of the chunk listing it, at most (m): the
 * import files a building in one chunk, by its centre. 35.6 m on the map of 5.12 (a test pins it).
 */
export const BUILDING_OVERHANG = 40;

/** Height of the map's own terrain at (x, z): the grid of one chunk, chosen by the chunks' bounds (`mapHeight`). */
export const rawHeight = (x: number, z: number): number => mapHeight(MAP_CHUNKS, x, z);
