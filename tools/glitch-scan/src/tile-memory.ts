/**
 * The scan's findings kept per tile (ADR-0114 E4, part 2): after a scan that ran every kind, each
 * tile it scanned keeps its keys of every kind under its fingerprint (`tile-inputs.ts`) in
 * `node_modules/.cache/seki-scan-tiles/<tile>.json`. `pnpm scan:tiles --changed` scans the tiles
 * whose fingerprint has no kept findings and holds the kept ones of the rest to the base as the
 * scan holds its own (`diffKind`), so the base may change without a scan.
 *
 * The keys are what the scan found, not whether it passed: a tile with new keys keeps them, and
 * fails again against the base until the base takes them in. Keys with no tile (`poza`, `? …`)
 * are not kept: only the whole scan checks them, and it stays the source of truth on main and at
 * night (ADR-0114 E4).
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO } from "../../osm-import/src/paths.ts";
import { readKind } from "./scan-base.ts";
import { type FoundKey, type KindDiff, diffKind } from "./scan-keys.ts";
import { type TileIndex, chunkTiles, keyTile, loadTiles } from "./scan-tiles.ts";
import { scanInputs, tileFingerprints } from "./tile-inputs.ts";

/** The directory of the kept findings. */
export const MEMORY_DIR = join(REPO, "node_modules/.cache/seki-scan-tiles");

/** A tile's kept findings: its keys by kind, under the fingerprint they were found under. */
export interface TileMemory {
  readonly fingerprint: string;
  readonly keys: Readonly<Record<string, Readonly<Record<string, FoundKey>>>>;
}

const fileOf = (dir: string, tile: string) => join(dir, `${tile}.json`);

/** Keeps the keys of each of `tiles`, found by every kind (`found`: a kind's keys), under the tile's fingerprint. */
export const keepTiles = (dir: string, tiles: readonly string[], fingerprints: ReadonlyMap<string, string>, found: ReadonlyMap<string, ReadonlyMap<string, FoundKey>>, index: TileIndex): void => {
  const tileOf = chunkTiles(index);
  mkdirSync(dir, { recursive: true });
  for (const tile of tiles) {
    const fingerprint = fingerprints.get(tile);
    if (fingerprint === undefined) continue;
    const keys = Object.fromEntries([...found].map(([kind, m]) => [kind, Object.fromEntries([...m].filter(([key]) => keyTile(key, tileOf) === tile))]));
    // Parallel scans may keep the same tile: each writes its own file and renames it over.
    const tmp = `${fileOf(dir, tile)}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify({ fingerprint, keys } satisfies TileMemory));
    renameSync(tmp, fileOf(dir, tile));
  }
};

/** The tile's kept findings under `fingerprint`, none when it kept none or under another. */
export const recallTile = (dir: string, tile: string, fingerprint: string): TileMemory | undefined => {
  if (!existsSync(fileOf(dir, tile))) return undefined;
  const memory = JSON.parse(readFileSync(fileOf(dir, tile), "utf8")) as TileMemory;
  return memory.fingerprint === fingerprint ? memory : undefined;
};

/** The tiles with no kept findings under their fingerprint, in the fingerprints' order, and the kept findings of the rest. */
export const splitChanged = (dir: string, fingerprints: ReadonlyMap<string, string>): { changed: string[]; kept: Map<string, TileMemory> } => {
  const changed: string[] = [];
  const kept = new Map<string, TileMemory>();
  for (const [tile, fp] of fingerprints) {
    const memory = recallTile(dir, tile, fp);
    if (memory) kept.set(tile, memory);
    else changed.push(tile);
  }
  return { changed, kept };
};

/** The kept keys of the tiles by kind, and their diff with the base's keys of those tiles (`baseDir`). */
export const holdKept = (kept: ReadonlyMap<string, TileMemory>, baseDir: string, index: TileIndex): { keys: Map<string, Map<string, FoundKey>>; diffs: KindDiff[] } => {
  const keys = new Map<string, Map<string, FoundKey>>();
  for (const memory of kept.values())
    for (const [kind, m] of Object.entries(memory.keys)) {
      const own = keys.get(kind) ?? new Map<string, FoundKey>();
      for (const [key, f] of Object.entries(m)) own.set(key, f);
      keys.set(kind, own);
    }
  const tileOf = chunkTiles(index);
  const ours = (key: string) => kept.has(keyTile(key, tileOf) ?? "");
  const diffs = [...keys].map(([kind, m]) => diffKind(kind, new Map([...readKind(baseDir, kind)].filter(([key]) => ours(key))), m));
  return { keys, diffs };
};

/**
 * In a scan of some tiles: the fingerprints of the tiles as the scan starts (`tile-inputs.ts`), and
 * what keeps its targets' findings once every kind has run. A file changed during the scan leaves
 * the tile's findings under the old fingerprint, so the next `--changed` scans it again.
 */
export const startKeeping = (targets: readonly string[], loaded: readonly string[], index: TileIndex, reach: Readonly<Record<string, readonly string[]>>, dir = MEMORY_DIR) => {
  // A process that loaded fewer tiles than `pnpm scan:tiles` loads (`SEKI_MAP_TILES` set by hand) keeps nothing.
  const whole = loaded.length === 0 || loadTiles(targets, index, reach).every((t) => loaded.includes(t));
  const fingerprints = whole ? tileFingerprints(index, reach, scanInputs(index)) : new Map<string, string>();
  return (found: ReadonlyMap<string, ReadonlyMap<string, FoundKey>>): void => keepTiles(dir, targets, fingerprints, found, index);
};
