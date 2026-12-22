import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { filesOf } from "../../map-przelicz/src/tables.ts";
import { IGNORED_DIRS, WATCHED } from "./config.ts";

/** A file's size and sha256. */
export interface FileSig {
  readonly bytes: number;
  readonly sha256: string;
}

/** Repo path (with `/`) to signature, sorted by path. */
export type FileTable = Readonly<Record<string, FileSig>>;

const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

/** The bytes of the files the entries name under `root`, the ignored directories left out, sorted by path. */
export const readFiles = (root: string, entries: readonly string[] = WATCHED): Map<string, Buffer> =>
  new Map(
    filesOf(root, entries)
      .filter((p) => !IGNORED_DIRS.some((i) => p.startsWith(`${i}/`)))
      .map((p) => [p, readFileSync(join(root, p))]),
  );

/** The watched files under `root` (`config.ts`) and their signatures. */
export const fileTable = (root: string): FileTable => Object.fromEntries([...readFiles(root)].map(([p, b]) => [p, { bytes: b.length, sha256: sha256(b) }]));

/** Puts the entries' files back as `kept` (`readFiles` of the same entries) had them: the changed ones rewritten, the new ones removed. */
export const restoreFiles = (root: string, entries: readonly string[], kept: ReadonlyMap<string, Buffer>): void => {
  const now = readFiles(root, entries);
  for (const p of now.keys()) if (!kept.has(p)) rmSync(join(root, p));
  for (const [p, b] of kept) {
    if (now.get(p)?.equals(b)) continue;
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), b);
  }
};

/** The manifests whose `fetched` dates change with every download of the same files. */
export const DATED_MANIFESTS = ["data/gugik/sources.json", "data/orto/sources.json", "data/osm/sources/tiles.json"] as const;

const undated = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(undated);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([k]) => k !== "fetched").map(([k, x]) => [k, undated(x)]));
  return v;
};

/**
 * A manifest that differs from `before` only in its download dates gets its old text back: the
 * same files fetched again are no change of the map (and no pull request a week). Returns the
 * paths given back.
 */
export const restoreDateOnly = (root: string, before: ReadonlyMap<string, string>): string[] => {
  const back: string[] = [];
  for (const [p, old] of before) {
    const file = join(root, p);
    if (!existsSync(file)) continue;
    const now = readFileSync(file, "utf8");
    if (now === old) continue;
    try {
      if (JSON.stringify(undated(JSON.parse(now))) !== JSON.stringify(undated(JSON.parse(old)))) continue;
    } catch {
      continue;
    }
    writeFileSync(file, old);
    back.push(p);
  }
  return back;
};

/** The manifests' texts before a refresh, for `restoreDateOnly`. */
export const readManifests = (root: string, paths: readonly string[] = DATED_MANIFESTS): Map<string, string> =>
  new Map(paths.filter((p) => existsSync(join(root, p))).map((p) => [p, readFileSync(join(root, p), "utf8")]));
