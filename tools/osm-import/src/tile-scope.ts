/**
 * The part of the city a process of the scan of some tiles reads (ADR-0114 E4, part 2):
 * `SEKI_MAP_TILES` (`pnpm scan:tiles`) names the tiles whose tables it loads
 * (`tiles-install.ts`), and the raw data of the districts with a chunk in them is all it reads of
 * `data/osm` and `data/terrain` (`readDistricts`), so a district's import changes the fingerprint
 * of the tiles that read it (`tools/glitch-scan/src/tile-inputs.ts`), not of the whole city.
 * Unset: every district, as before.
 *
 * Every module of the scan that reads a district's raw data reads `readDistricts()`
 * (`tile-inputs.test.ts` holds the list of such modules).
 */
import { DISTRICTS, type DistrictSpec } from "./config.ts";
import { readIndex } from "./tile-files.ts";

/** A chunk's district: its id without the cell (`podzamcze-1-0` is `podzamcze`). */
export const districtOf = (chunk: string): string => chunk.replace(/-\d+-\d+$/, "");

/** The tiles of `SEKI_MAP_TILES`, none when unset (the whole city). */
export const mapTilesOnly = (): readonly string[] | undefined => {
  const ids = (process.env.SEKI_MAP_TILES ?? "").split(",").filter((s) => s !== "");
  return ids.length === 0 ? undefined : ids;
};

/** The chunks of the tiles, in the index's order. */
export const chunksOfTiles = (tiles: readonly string[], index = readIndex()): string[] => {
  const want = new Set(tiles);
  return index.tiles.filter((t) => want.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id));
};

/** The districts with a chunk in `chunks`, in `DISTRICTS`' order. */
export const districtsOf = (chunks: readonly string[]): DistrictSpec[] => {
  const slugs = new Set(chunks.map(districtOf));
  return DISTRICTS.filter((d) => slugs.has(d.slug));
};

/** The districts whose raw data this process reads: those of `SEKI_MAP_TILES`, else every one. */
export const readDistricts = (): readonly DistrictSpec[] => {
  const tiles = mapTilesOnly();
  return tiles === undefined ? DISTRICTS : districtsOf(chunksOfTiles(tiles));
};
