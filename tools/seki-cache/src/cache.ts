/**
 * The memory of the heavy tools' results per tree (ADR-0122 P22, P8 (b)): a base that `car:probe`, `reach:equal` (and so
 * `lublin:pomiary`) or `hashes:check` worked out once for a tree is read back for the same tree, the same version of the
 * tool and the same arguments, instead of an other slot of `seki-heavy` (12.12: 4 `car:probe all` and the hashes checks
 * worked out the same main's base again).
 *
 * The key: the tool, the tree (`git rev-parse <ref>^{tree}`, or only the subtrees of `paths`, so a merge or a docs commit
 * that changes no code hits the memory), a hash of the tool's source files (another version of the tool misses) and the
 * arguments. Entries live outside the repository, `$SEKI_CACHE/<tool>/<key>.json` (default `/tmp/seki-cache`;
 * `SEKI_CACHE=off` turns the memory off), written atomically (a temporary file, then a rename), read back only when whole
 * (a broken entry is removed and worked out again); past `SEKI_CACHE_MB` (default 500) the oldest read go first.
 */
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** The flag of every tool that uses the memory: work the base out again (and write it anew). */
export const NO_CACHE_FLAG = "bez-pamieci";
export const CACHE_DIR_DEFAULT = "/tmp/seki-cache";
export const CACHE_MB_DEFAULT = 500;

/** What decides a probe of the simulation in a checkout: its code and map tiles, the tiles' installer, the deps, the tests' config. */
export const CODE_PATHS: readonly string[] = ["packages", "tools/osm-import", "tools/city-cache", "pnpm-lock.yaml", "vitest.config.ts", "tsconfig.base.json"];

const ENTRY_FORMAT = 1;
const SELF = fileURLToPath(import.meta.url);

/** The memory's directory, or null when `SEKI_CACHE=off`. */
export const cacheDir = (env: NodeJS.ProcessEnv = process.env): string | null => (env.SEKI_CACHE === "off" ? null : resolve(env.SEKI_CACHE || CACHE_DIR_DEFAULT));

const git = (root: string, args: readonly string[], env?: NodeJS.ProcessEnv): string | null => {
  const r = spawnSync("git", args, { cwd: root, encoding: "utf8", env: env ? { ...process.env, ...env } : process.env, maxBuffer: 64 << 20 });
  return r.status === 0 ? r.stdout.trim() : null;
};

const sha1 = (s: string): string => createHash("sha1").update(s).digest("hex");

/** The id of tree `tree` limited to `paths` (`[]`: the whole tree): the subtrees' ids, a missing path as `-`. */
const subtreeId = (root: string, tree: string, paths: readonly string[]): string | null => {
  if (paths.length === 0) return tree;
  const listed = git(root, ["ls-tree", tree, "--", ...paths]);
  if (listed === null) return null;
  const ids = new Map(listed.split("\n").filter(Boolean).map((l) => [l.slice(l.indexOf("\t") + 1), l.split(/\s+/)[2]!] as const));
  return sha1(paths.map((p) => `${p}=${ids.get(p) ?? "-"}`).join("\n"));
};

/** The tree of a committed ref limited to `paths`, or null when `ref` is not a commit. */
export const treeOf = (root: string, ref: string, paths: readonly string[] = []): string | null => {
  const tree = git(root, ["rev-parse", "--verify", "--quiet", `${ref}^{tree}`]);
  return tree ? subtreeId(root, tree, paths) : null;
};

/**
 * The tree of the checkout as it is (uncommitted and untracked files included, ignored ones not) limited to `paths`:
 * the paths added to a copy of the index, the caller's index untouched. Null when git refuses.
 */
export const workTreeOf = (root: string, paths: readonly string[] = []): string | null => {
  const index = git(root, ["rev-parse", "--git-path", "index"]);
  if (index === null) return null;
  const tmp = join(tmpdir(), `seki-cache-index-${process.pid}-${Math.random().toString(36).slice(2)}`);
  try {
    if (existsSync(resolve(root, index))) copyFileSync(resolve(root, index), tmp);
    const env = { GIT_INDEX_FILE: tmp };
    const inHead = new Set((git(root, ["ls-tree", "--name-only", "HEAD", "--", ...paths]) ?? "").split("\n").filter(Boolean));
    const present = paths.filter((p) => existsSync(join(root, p)) || inHead.has(p));
    if (paths.length === 0 ? git(root, ["add", "-A"], env) === null : present.length > 0 && git(root, ["add", "-A", "--", ...present], env) === null) return null;
    const tree = git(root, ["write-tree"], env);
    return tree ? subtreeId(root, tree, paths) : null;
  } finally {
    rmSync(tmp, { force: true });
  }
};

/** A hash of the tool's source files (files, or directories walked in name order) and this module's own. */
export const toolVersion = (files: readonly string[]): string => {
  const h = createHash("sha1");
  const add = (p: string, base: string): void => {
    if (statSync(p).isDirectory()) {
      for (const e of readdirSync(p).sort()) add(join(p, e), base);
      return;
    }
    h.update(relative(base, p)).update("\0").update(readFileSync(p)).update("\0");
  };
  for (const f of [...files, SELF]) add(resolve(f), dirname(resolve(f)));
  return h.digest("hex").slice(0, 16);
};

export interface CacheSpec {
  readonly tool: string;
  /** The tree's id (`treeOf`, `workTreeOf`); null: no memory for this run. */
  readonly tree: string | null;
  readonly version: string;
  /** Whatever else decides the result (a family, `--quick`, the steps); compared as JSON. */
  readonly args: unknown;
  /** `--bez-pamieci`: worked out, and written anew. */
  readonly off?: boolean;
  readonly dir?: string | null;
  readonly maxBytes?: number;
}

export const cacheKey = (s: Pick<CacheSpec, "tool" | "tree" | "version" | "args">): string => sha1(JSON.stringify([s.tool, s.tree, s.version, s.args]));

/** The line a tool prints for a base read from the memory. */
export const hitLine = (key: string): string => `baza: z pamięci ${key.slice(0, 8)}`;

const dirOf = (s: CacheSpec): string | null => (s.dir === undefined ? cacheDir() : s.dir);
const fileOf = (dir: string, s: CacheSpec, key: string): string => join(dir, s.tool, `${key}.json`);
const maxBytesOf = (s: CacheSpec): number => s.maxBytes ?? Number(process.env.SEKI_CACHE_MB ?? CACHE_MB_DEFAULT) * 1024 * 1024;

/** The entry of `s`, or undefined (none, off, or broken: a broken one is removed). */
export const cacheGet = <T>(s: CacheSpec, valid: (v: unknown) => boolean = () => true): T | undefined => {
  const dir = dirOf(s);
  if (dir === null || s.tree === null || s.off) return undefined;
  const key = cacheKey(s);
  const file = fileOf(dir, s, key);
  if (!existsSync(file)) return undefined;
  try {
    const e = JSON.parse(readFileSync(file, "utf8")) as { format?: number; key?: string; value?: unknown };
    if (e.format !== ENTRY_FORMAT || e.key !== key || !("value" in e) || !valid(e.value)) throw new Error("not an entry");
    const now = new Date();
    utimesSync(file, now, now);
    return e.value as T;
  } catch {
    rmSync(file, { force: true });
    return undefined;
  }
};

/** Writes the entry of `s` atomically, then trims the memory to its size. */
export const cachePut = (s: CacheSpec, value: unknown): string | null => {
  const dir = dirOf(s);
  if (dir === null || s.tree === null) return null;
  const key = cacheKey(s);
  const file = fileOf(dir, s, key);
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Math.random().toString(36).slice(2)}`;
  writeFileSync(tmp, JSON.stringify({ format: ENTRY_FORMAT, key, tool: s.tool, tree: s.tree, version: s.version, args: s.args, at: new Date().toISOString(), value }));
  renameSync(tmp, file);
  pruneCache(dir, maxBytesOf(s));
  return key;
};

export interface Remembered<T> {
  readonly value: T;
  /** Read from the memory, not worked out. */
  readonly hit: boolean;
  /** Null when the run has no memory (off, no tree). */
  readonly key: string | null;
}

/** The value of `s` from the memory, else `compute()` written to it. */
export const remember = <T>(s: CacheSpec, compute: () => T, valid?: (v: unknown) => boolean): Remembered<T> => {
  const got = cacheGet<T>(s, valid);
  if (got !== undefined) return { value: got, hit: true, key: cacheKey(s) };
  const value = compute();
  return { value, hit: false, key: cachePut(s, value) };
};

/** `remember` for a computation that returns a promise. */
export const rememberAsync = async <T>(s: CacheSpec, compute: () => Promise<T>, valid?: (v: unknown) => boolean): Promise<Remembered<T>> => {
  const got = cacheGet<T>(s, valid);
  if (got !== undefined) return { value: got, hit: true, key: cacheKey(s) };
  const value = await compute();
  return { value, hit: false, key: cachePut(s, value) };
};

export interface CacheFile {
  readonly tool: string;
  readonly file: string;
  readonly bytes: number;
  readonly mtimeMs: number;
}

/** The entries under `dir` (and the temporary files of writes), newest first. */
export const cacheFiles = (dir: string): CacheFile[] => {
  if (!existsSync(dir)) return [];
  const out: CacheFile[] = [];
  for (const tool of readdirSync(dir)) {
    const td = join(dir, tool);
    if (!statSync(td).isDirectory()) continue;
    for (const f of readdirSync(td)) {
      const file = join(td, f);
      const st = statSync(file, { throwIfNoEntry: false });
      if (st?.isFile()) out.push({ tool, file, bytes: st.size, mtimeMs: st.mtimeMs });
    }
  }
  return out.sort((a, b) => b.mtimeMs - a.mtimeMs);
};

/** Removes the oldest entries past `maxBytes`, and the temporary files of writes older than an hour. */
export const pruneCache = (dir: string, maxBytes: number, now = Date.now()): number => {
  let total = 0;
  let removed = 0;
  for (const f of cacheFiles(dir)) {
    if (f.file.includes(".tmp-")) {
      if (now - f.mtimeMs <= 3_600_000) continue;
    } else if (total + f.bytes <= maxBytes) {
      total += f.bytes;
      continue;
    }
    rmSync(f.file, { force: true });
    removed++;
  }
  return removed;
};
