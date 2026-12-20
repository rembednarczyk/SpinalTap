/**
 * The city's committed tables as the tools read them (ADR-0114 E1a): the map tiles on disk
 * (`tile-files.ts`), by district in the city's order, as the `*.generated.ts` tables were before.
 * Read once, when first imported; native node, like the generators that import it.
 */
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { readCity } from "./tile-files.ts";

/** The whole city: chunks in the city's order, furniture keyed in the same order. */
export const CITY_TABLES = readCity();

const of = (district: LublinChunkData["district"]): LublinChunkData[] => CITY_TABLES.chunks.filter((c) => c.district === district);

export const KRAKOWSKIE_CHUNKS: readonly LublinChunkData[] = of("shinsekai-7");
export const STARE_MIASTO_CHUNKS: readonly LublinChunkData[] = of("kanal");
export const PODZAMCZE_CHUNKS: readonly LublinChunkData[] = of("targ");
export const NABRZEZE_CHUNKS: readonly LublinChunkData[] = of("doki");
export const CZECHOWKA_CHUNKS: readonly LublinChunkData[] = of("czechowka");
export const PODWALE_CHUNKS: readonly LublinChunkData[] = of("podwale");
export const NIECALA_CHUNKS: readonly LublinChunkData[] = of("niecala");
export const CHOPINA_CHUNKS: readonly LublinChunkData[] = of("chopina");
export const NARUTOWICZA_CHUNKS: readonly LublinChunkData[] = of("narutowicza");
export const LUBLIN_PROP_TABLE = CITY_TABLES.props;
