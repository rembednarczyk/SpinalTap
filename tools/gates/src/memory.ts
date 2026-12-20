/**
 * The memory of the gates' checkers shared by the work trees of the machine (measurement 19.12: a
 * new work tree checked the types of 39 packages from nothing, 88–131 s): tsc's `.tsbuildinfo` of
 * each package and ESLint's cache, one copy a machine in `/tmp/seki-gates-memory`. Taken only when
 * the work tree has none of its own, given back only after a green run. Both checkers test every
 * entry against the content of the file (tsc: the hash of each source and declaration file and
 * its options; ESLint `--cache-strategy content`: the hash of the file and of its config), so an
 * entry of another tree is only a head start, never a result: a changed file and the files that
 * depend on it are checked again (`tools/gates/test/memory.test.ts`). `SEKI_CACHE=off` turns the
 * memory off, the gates check everything from nothing.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const MEMORY_DIR_DEFAULT = "/tmp/seki-gates-memory";

/** The shared memory's directory, or null when it is off (`SEKI_CACHE=off`, as `tools/seki-cache`). */
export const memoryDir = (env: NodeJS.ProcessEnv = process.env): string | null =>
  env.SEKI_CACHE === "off" ? null : (env.SEKI_GATES_MEMORY ?? MEMORY_DIR_DEFAULT);

/** The name of a package directory's entry in the memory: `packages/sim` → `packages__sim`. */
export const entryName = (dir: string): string => dir.replace(/[\\/]+/g, "__");

/** Writes `text` to `file` through a temporary file and a rename, so a reader never sees half of it. */
const writeAtomic = (file: string, write: (tmp: string) => void): void => {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  write(tmp);
  renameSync(tmp, file);
};

/** Copies the memory's `entry` to the work tree's `local` when the tree has none; true when copied. */
export const seedFile = (entry: string, local: string): boolean => {
  if (existsSync(local) || !existsSync(entry)) return false;
  writeAtomic(local, (tmp) => copyFileSync(entry, tmp));
  return true;
};

/** Gives the work tree's `local` to the memory's `entry` (after a green run). */
export const publishFile = (local: string, entry: string): void => {
  if (existsSync(local)) writeAtomic(entry, (tmp) => copyFileSync(local, tmp));
};

/**
 * ESLint's cache keeps the absolute paths of the files: the paths of another work tree's root
 * become this tree's. Only whole JSON strings that start with the root and a slash, so a root that
 * begins another (`/r` and `/r/.claude/worktrees/x`) is not cut inside it.
 */
export const rerootText = (text: string, from: string, to: string): string => (from === to ? text : text.split(`"${from}/`).join(`"${to}/`));

/** ESLint's cache from the memory (its first line the root its paths start with), the paths moved to `root`; true when copied. */
export const seedEslint = (entry: string, local: string, root: string): boolean => {
  if (existsSync(local) || !existsSync(entry)) return false;
  const text = readFileSync(entry, "utf8");
  const nl = text.indexOf("\n");
  if (nl < 1) return false;
  writeAtomic(local, (tmp) => writeFileSync(tmp, rerootText(text.slice(nl + 1), text.slice(0, nl), root)));
  return true;
};

/** ESLint's cache to the memory, the root its paths start with on the first line (one file, one rename). */
export const publishEslint = (local: string, entry: string, root: string): void => {
  if (existsSync(local)) writeAtomic(entry, (tmp) => writeFileSync(tmp, `${root}\n${readFileSync(local, "utf8")}`));
};

/**
 * The files of a directory of results named by the key of their inputs (the whole city of
 * `tools/osm-import/test/city.ts` in `node_modules/.cache/seki-city`, 6 MB, ok. 40 s to make in a new
 * tree): the memory's files the tree lacks are copied in. A file of another key is left alone by
 * the tree's tests and removed when they make a new one.
 */
export const seedDir = (memory: string, local: string): number => {
  if (!existsSync(memory)) return 0;
  let n = 0;
  for (const f of readdirSync(memory)) {
    if (f.endsWith(".tmp") || existsSync(join(local, f))) continue;
    writeAtomic(join(local, f), (tmp) => copyFileSync(join(memory, f), tmp));
    n++;
  }
  return n;
};

/** The tree's files the memory lacks are copied out; the memory keeps the `keep` newest. */
export const publishDir = (local: string, memory: string, keep = 6): void => {
  if (!existsSync(local)) return;
  for (const f of readdirSync(local)) if (!f.endsWith(".tmp") && !existsSync(join(memory, f))) writeAtomic(join(memory, f), (tmp) => copyFileSync(join(local, f), tmp));
  const files = readdirSync(memory)
    .filter((f) => !f.endsWith(".tmp"))
    .map((f) => ({ f, t: statSync(join(memory, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  for (const { f } of files.slice(keep)) rmSync(join(memory, f), { force: true });
};

/** The work tree's own place of a checker's memory (`node_modules` is ignored by git, ESLint and tsc). */
export const localCache = (root: string, name: string): string => join(root, "node_modules/.cache/seki-gates", name);
