/**
 * The inputs of the scan of one tile and their fingerprint (ADR-0114 E4, part 2): a tile whose
 * fingerprint is the one its kept findings were found under is not scanned again
 * (`tile-memory.ts`, `pnpm scan:tiles --changed`).
 *
 * The scan of a tile reads the tiles `loadTiles` names (its reach, ring and the curated
 * districts' tiles) and the raw data of their districts (`readDistricts`,
 * `tools/osm-import/src/tile-scope.ts`). Every file it reads is in one of three parts:
 * - a tile's: the layers `chunks`, `props` and `map` of a tile of the index and its entry there;
 * - a district's: `data/osm/<slug>.json` and `data/terrain/<slug>.*` of a district of `DISTRICTS`;
 * - every tile's: the modules of the scan and the processes it starts (`SCAN_ENTRIES` and their
 *   imports, the city's generated tables among them), the lockfile, and every other file of the
 *   data the scan reads (`SCAN_DATA`): the traffic's net (every tile's `traffic` layer and the table
 *   of routes, read whole), GUGiK, the orthophoto's covers (read for every region), the furniture's
 *   points, the registers the kinds read.
 * A file of the data neither a tile's nor a district's is every tile's, so a reader the parts do
 * not know of costs time, not a missed change. A reader of a district's data that reads more than
 * `readDistricts` would miss one: `tile-inputs.test.ts` holds the list of such modules.
 *
 * Pattern: the action key of a build cache (Bazel: the digest of a target's inputs and command),
 * with the inputs of a tile from the reach the scan of tiles loads (part 1).
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { DISTRICTS } from "../../osm-import/src/config.ts";
import { REPO } from "../../osm-import/src/paths.ts";
import { moduleClosure } from "../../osm-import/src/table-inputs.ts";
import { districtOf } from "../../osm-import/src/tile-scope.ts";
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
  "packages/app/public/map",
  "packages/app/public/city",
  "docs/world",
  "docs/topografia.md",
  "docs/mapa-pokrycie.json",
];
const MAP = "packages/app/public/map";

/** Whose a file of the data is: a tile's, a district's, or every tile's. */
export type InputPart = { readonly tile: string } | { readonly district: string } | "whole";

const TILE_FILE = new RegExp(`^${MAP}/(-?\\d+_-?\\d+)\\.(?:chunks|props|map)\\.json$`);
const DISTRICT_FILE = /^data\/(?:osm\/([a-z-]+)\.json|terrain\/([a-z-]+)\.(?:json|bin|eudem\.json))$/;
const SLUGS = new Set(DISTRICTS.map((d) => d.slug));

/** The part of a file of the data (see the head of this file); `tiles`: the index's ids. */
export const partOf = (file: string, tiles: ReadonlySet<string>): InputPart => {
  const tile = TILE_FILE.exec(file)?.[1];
  if (tile !== undefined && tiles.has(tile)) return { tile };
  const m = DISTRICT_FILE.exec(file);
  const district = m?.[1] ?? m?.[2];
  return district !== undefined && SLUGS.has(district) ? { district } : "whole";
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
  readonly districts: ReadonlyMap<string, string>;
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
    add(p === "whole" ? "whole" : "tile" in p ? `t ${p.tile}` : `d ${p.district}`, line(f));
  }
  // The index: each tile's entry is its own; the list of tiles is every tile's (the traffic's net spans them).
  add("whole", `index ${index.tiles.map((t) => t.id).join(",")}`);
  for (const t of index.tiles) add(`t ${t.id}`, `index ${JSON.stringify(t)}`);
  const of = (prefix: string) => new Map([...byPart].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), digest(v)]));
  return { whole: digest(byPart.get("whole") ?? []), tiles: of("t "), districts: of("d ") };
};

/**
 * The fingerprint of each tile of the index: the whole part, and the parts of the tiles its scan
 * loads (`loadTiles`) and of their districts.
 */
export const tileFingerprints = (index: TileIndex, reach: Readonly<Record<string, readonly string[]>>, inputs: ScanInputs, core?: readonly string[]): Map<string, string> =>
  new Map(
    index.tiles.map((t) => {
      const loaded = loadTiles([t.id], index, reach, core);
      const chunks = index.tiles.filter((x) => loaded.includes(x.id)).flatMap((x) => x.chunks.map((c) => c.id));
      const districts = [...new Set(chunks.map(districtOf))].filter((d) => SLUGS.has(d)).sort();
      const parts = [`whole ${inputs.whole}`, ...loaded.map((id) => `t ${id} ${inputs.tiles.get(id) ?? ""}`), ...districts.map((d) => `d ${d} ${inputs.districts.get(d) ?? ""}`)];
      return [t.id, digest(parts)] as const;
    }),
  );
