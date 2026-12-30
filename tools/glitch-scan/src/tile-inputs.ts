/**
 * The inputs of the scan of one tile and their fingerprint (ADR-0114 E4, part 2): a tile whose
 * fingerprint is the one its kept findings were found under is not scanned again
 * (`tile-memory.ts`, `pnpm scan:tiles --changed`).
 *
 * The scan of a tile installs the tables of the tiles `loadTiles` names (its reach, ring and the
 * curated districts' tiles, part 1). Every file it reads is in one of two parts:
 * - a tile's: the layers `chunks`, `props` and `map` of a tile of the index and its entry there;
 * - every tile's: the modules of the scan and the processes it starts (`SCAN_ENTRIES` and their
 *   imports, the city's generated tables among them), the lockfile, and every other file of the
 *   data the scan reads (`SCAN_DATA`).
 * A file of the data that is not a tile's is every tile's, so a reader the parts do not know of
 * costs time, not a missed change.
 *
 * Read whole, so every tile's (measured 13.12, ADR-0114 „Wykonanie E4”):
 * - the traffic's net: every tile's `traffic` layer and the table of routes (part 1);
 * - the raw data (`data/osm`, `data/terrain`, `data/orto`, `data/gugik`): the city generated from
 *   it (`generatedCity`). Since the street net is laid a district at a time (ADR-0114 E4 cz. 3,
 *   `generate-local.test.ts`) a district built with its neighbours is the whole city's there, but a
 *   tile's part would gain nothing yet: every tile's scan loads every curated district's tiles, and
 *   every district with data is curated. Split at the first raw district outside them (E5), by the
 *   elements whose boxes reach its chunks: a file's ways reach other districts, and the water any file holds is every tile's.
 *
 * Pattern: the action key of a build cache (Bazel: the digest of a target's inputs and command),
 * with the inputs of a tile from the reach the scan of tiles loads (part 1).
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { REPO } from "../../osm-import/src/paths.ts";
import { moduleClosure } from "../../osm-import/src/table-inputs.ts";
import { type TileIndex, loadTiles } from "./scan-tiles.ts";

/** The modules the scan runs: its test, Vitest's setup of it, and the processes it starts (the makers, the city). */
export const SCAN_ENTRIES: readonly string[] = [
  "tools/glitch-scan/test/glitch-scan.test.ts",
  "tools/glitch-scan/test/scan-make.ts",
  "tools/glitch-scan/test/node-resolve.ts",
  "tools/osm-import/test/city-make.ts",
  "tools/osm-import/src/tiles-install.ts",
  "tools/city-cache/src/setup.ts",
  "tools/city-cache/src/warm-city.ts",
  "packages/engine/test/free-engines.ts",
];
/** Files of the scan's code besides its modules. */
const CODE_FILES = ["package.json", "pnpm-lock.yaml", "vitest.config.ts", "tsconfig.json"];
/** The data the scan reads (files or directories). */
export const SCAN_DATA: readonly string[] = [
  "data/osm",
  "data/terrain",
  "data/orto",
  "data/gugik",
  "data/nid",
  "packages/app/public/map",
  "packages/app/public/city",
  "docs/world",
  "docs/topografia.md",
  "docs/mapa-pokrycie.json",
];
const MAP = "packages/app/public/map";

/** Whose a file of the data is: a tile's or every tile's. */
export type InputPart = { readonly tile: string } | "whole";

const TILE_FILE = new RegExp(`^${MAP}/(-?\\d+_-?\\d+)\\.(?:chunks|props|map)\\.json$`);

/** The part of a file of the data (see the head of this file); `tiles`: the index's ids. */
export const partOf = (file: string, tiles: ReadonlySet<string>): InputPart => {
  const tile = TILE_FILE.exec(file)?.[1];
  return tile !== undefined && tiles.has(tile) ? { tile } : "whole";
};

const filesUnder = (root: string, path: string): string[] => {
  if (!existsSync(join(root, path))) return [];
  if (!statSync(join(root, path)).isDirectory()) return [path];
  return readdirSync(join(root, path), { recursive: true, encoding: "utf8" })
    .map((f) => `${path}/${f}`)
    .filter((f) => statSync(join(root, f)).isFile());
};

/** The files of the data under `root`, sorted. */
export const scanDataFiles = (root = REPO, data: readonly string[] = SCAN_DATA): string[] => [...new Set(data.flatMap((p) => filesUnder(root, p)))].sort();

/** The scan's code: its modules with their imports and `CODE_FILES`, sorted. */
export const scanCodeFiles = (root = REPO): string[] => [...new Set([...moduleClosure([...SCAN_ENTRIES], root), ...CODE_FILES.filter((f) => existsSync(join(root, f)))])].sort();

const digest = (parts: readonly string[]): string => {
  const h = createHash("sha256");
  for (const p of parts) h.update(p).update("\0");
  return h.digest("hex");
};

/** The digests of the scan's inputs by part, each file's path and bytes in a fixed order. */
export interface ScanInputs {
  /** The code and the data every tile reads. */
  readonly whole: string;
  readonly tiles: ReadonlyMap<string, string>;
}

/** Reads and digests the scan's inputs: `code` and `data` relative to `root`. */
export const scanInputs = (index: TileIndex, root = REPO, code: readonly string[] = scanCodeFiles(root), data: readonly string[] = scanDataFiles(root)): ScanInputs => {
  const ids = new Set(index.tiles.map((t) => t.id));
  const byPart = new Map<string, string[]>();
  const add = (part: string, line: string) => {
    const lines = byPart.get(part);
    if (lines) lines.push(line);
    else byPart.set(part, [line]);
  };
  const line = (f: string) => `${f} ${createHash("sha256").update(readFileSync(join(root, f))).digest("hex")}`;
  for (const f of code) add("whole", line(f));
  for (const f of data) {
    if (f === `${MAP}/index.json`) continue;
    const p = partOf(f, ids);
    add(p === "whole" ? "whole" : `t ${p.tile}`, line(f));
  }
  // The index: each tile's entry is its own; the list of tiles is every tile's (the traffic's net spans them).
  add("whole", `index ${index.tiles.map((t) => t.id).join(",")}`);
  for (const t of index.tiles) add(`t ${t.id}`, `index ${JSON.stringify(t)}`);
  const of = (prefix: string) => new Map([...byPart].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), digest(v)]));
  return { whole: digest(byPart.get("whole") ?? []), tiles: of("t ") };
};

/**
 * The fingerprint of each tile of the index: the whole part and the parts of the tiles its scan
 * loads (`loadTiles`).
 */
export const tileFingerprints = (
  index: TileIndex,
  reach: Readonly<Record<string, readonly string[]>>,
  inputs: ScanInputs,
  core?: readonly string[],
  planned?: readonly string[],
): Map<string, string> =>
  new Map(
    index.tiles.map((t) => {
      const loaded = loadTiles([t.id], index, reach, core, planned);
      const parts = [`whole ${inputs.whole}`, ...loaded.map((id) => `t ${id} ${inputs.tiles.get(id) ?? ""}`)];
      return [t.id, digest(parts)] as const;
    }),
  );
