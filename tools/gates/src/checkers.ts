/**
 * The typecheck and lint gates with a memory (measurement 19.12, `tools/gates/README.md`): the same
 * checks as `pnpm typecheck` and `pnpm lint`, which CI runs and which stay as they are.
 *
 * - typecheck: each workspace package's own `tsc --noEmit -p .` (the set of `pnpm -r typecheck`),
 *   with `--incremental` and its `.tsbuildinfo` in `node_modules/.cache/seki-gates/tsc`, at most
 *   `jobs` at once. `pnpm -r --parallel` started all 39 at once: on 4 cores and a memory shared by
 *   the agents the kernel killed two of them (OOM, 19.12). A package whose script is not exactly
 *   `tsc --noEmit -p .` runs its own script (`pnpm run typecheck`). The output keeps pnpm's
 *   `<dir> typecheck: <line>` (the reader `tscFailures`).
 * - lint: `eslint . --cache --cache-strategy content`. Every rule of `eslint.config.js` reads one
 *   file (no type information, no rule across files), so a file whose content and config did not
 *   change has the same result.
 *
 * Both take the memory of another work tree when the tree has none (`memory.ts`).
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { entryName, localCache, publishEslint, publishFile, seedEslint, seedFile } from "./memory.ts";

export const TSC_SCRIPT = "tsc --noEmit -p .";

export interface TscJob {
  /** The package's directory, relative to the root (`packages/sim`). */
  readonly dir: string;
  readonly cmd: readonly string[];
  /** The work tree's `.tsbuildinfo` and its entry in the memory (null: a run without memory). */
  readonly buildinfo: string | null;
  readonly entry: string | null;
}

/**
 * The command of one package: its `tsc` (the package's own binary first, as `pnpm run` finds it)
 * with `--incremental` when there is a memory, else its own script.
 */
export const tscJobOf = (root: string, dir: string, script: string, memory: string | null, has: (p: string) => boolean = existsSync): TscJob => {
  if (script.trim() !== TSC_SCRIPT) return { dir, cmd: ["pnpm", "run", "typecheck"], buildinfo: null, entry: null };
  const own = join(root, dir, "node_modules/.bin/tsc");
  const tsc = has(own) ? own : join(root, "node_modules/.bin/tsc");
  if (memory === null) return { dir, cmd: [tsc, "--noEmit", "-p", "."], buildinfo: null, entry: null };
  const buildinfo = localCache(root, `tsc/${entryName(dir)}.tsbuildinfo`);
  return { dir, cmd: [tsc, "--noEmit", "-p", ".", "--incremental", "--tsBuildInfoFile", buildinfo], buildinfo, entry: join(memory, "tsc", `${entryName(dir)}.tsbuildinfo`) };
};

/** The output of one package as pnpm -r gives it: each line after `<dir> typecheck: `, then Done or Failed. */
export const prefixed = (dir: string, out: string, code: number): string[] => [
  ...out
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((l) => `${dir} typecheck: ${l}`),
  `${dir} typecheck: ${code === 0 ? "Done" : `Failed (kod ${code})`}`,
];

export interface PackageScript {
  readonly dir: string;
  readonly script: string;
}

/** The workspace packages with a `typecheck` script (`pnpm -r typecheck`: the root left out). */
export const workspaceTypechecks = (root: string): PackageScript[] => {
  const r = spawnSync("pnpm", ["ls", "-r", "--depth", "-1", "--json"], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`pnpm ls: kod ${r.status}\n${r.stderr}`);
  const pkgs = JSON.parse(r.stdout) as { path: string }[];
  const out: PackageScript[] = [];
  for (const p of pkgs) {
    if (p.path === root) continue;
    const script = (JSON.parse(readFileSync(join(p.path, "package.json"), "utf8")) as { scripts?: Record<string, string> }).scripts?.typecheck;
    if (script) out.push({ dir: p.path.slice(root.length + 1), script });
  }
  return out.sort((a, b) => a.dir.localeCompare(b.dir));
};

const runJob = (root: string, job: TscJob): Promise<{ code: number; out: string }> =>
  new Promise((done) => {
    const chunks: Buffer[] = [];
    const child = spawn(job.cmd[0]!, job.cmd.slice(1), { cwd: join(root, job.dir), stdio: ["ignore", "pipe", "pipe"] });
    child.stdout.on("data", (c: Buffer) => chunks.push(c));
    child.stderr.on("data", (c: Buffer) => chunks.push(c));
    child.on("error", (e) => done({ code: 127, out: String(e) }));
    // A process killed by a signal (the OOM killer) failed: never a green without tsc's word.
    child.on("close", (code) => done({ code: code ?? 1, out: Buffer.concat(chunks).toString("utf8") }));
  });

/**
 * The largest programs first, so the last to end is a small one (longest processing time first):
 * the size of a package's `.tsbuildinfo` (its own, else the memory's) stands for its time; a
 * package with none (0) goes last.
 */
export const largestFirst = (jobs: readonly TscJob[], sizeOf: (file: string) => number): TscJob[] => {
  const size = (j: TscJob): number => Math.max(j.buildinfo ? sizeOf(j.buildinfo) : 0, j.entry ? sizeOf(j.entry) : 0);
  return [...jobs].sort((a, b) => size(b) - size(a));
};

const fileSize = (file: string): number => {
  try {
    return statSync(file).size;
  } catch {
    return 0;
  }
};

export interface TypecheckResult {
  readonly code: number;
  readonly failed: readonly string[];
  /** Packages whose `.tsbuildinfo` came from the memory of another work tree. */
  readonly seeded: number;
}

/** Checks the packages, `jobs` at once; prints each package's output when it ends. */
export const runTypecheck = async (root: string, pkgs: readonly PackageScript[], o: { jobs: number; memory: string | null; print: (line: string) => void }): Promise<TypecheckResult> => {
  const jobs = largestFirst(
    pkgs.map((p) => tscJobOf(root, p.dir, p.script, o.memory)),
    fileSize,
  );
  let seeded = 0;
  for (const j of jobs) if (j.buildinfo && j.entry && seedFile(j.entry, j.buildinfo)) seeded++;
  const failed: string[] = [];
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < jobs.length) {
      const job = jobs[next++]!;
      const r = await runJob(root, job);
      for (const l of prefixed(job.dir, r.out, r.code)) o.print(l);
      if (r.code !== 0) failed.push(job.dir);
      else if (job.buildinfo && job.entry) publishFile(job.buildinfo, job.entry);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(o.jobs, jobs.length)) }, worker));
  return { code: failed.length > 0 ? 1 : 0, failed, seeded };
};

/** ESLint's arguments: with a memory its content cache in the work tree. */
export const eslintArgs = (cacheFile: string | null): string[] => (cacheFile ? [".", "--cache", "--cache-strategy", "content", "--cache-location", cacheFile] : ["."]);

/**
 * Lints the tree with ESLint's cache (seeded from the memory, given back after a green run); its
 * exit code. `eslint`: the command before the arguments.
 */
export const runLint = (root: string, memory: string | null, eslint: readonly string[] = ["pnpm", "exec", "eslint"]): number => {
  const local = memory === null ? null : localCache(root, "eslint.json");
  const entry = memory === null ? null : join(memory, "eslint.json");
  if (local && entry && seedEslint(entry, local, root)) console.log("lint: pamięć ESLint z innego drzewa (sprawdzana treścią plików)");
  const r = spawnSync(eslint[0]!, [...eslint.slice(1), ...eslintArgs(local)], { cwd: root, stdio: "inherit" });
  const code = r.status ?? 1;
  if (code === 0 && local && entry) publishEslint(local, entry, root);
  return code;
};
