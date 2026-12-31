/**
 * The real port of `runs.ts`: copies as detached git worktrees of one commit in a work directory,
 * with their own `node_modules` (`pnpm install --frozen-lockfile --prefer-offline`, ~2 s) and the
 * caller's cache of the generated city copied in (`node_modules/.cache/seki-city`: its key follows
 * the inputs, so a mutated input still rebuilds it). Vitest runs in the copy with a JSON report
 * and a time limit that kills its whole process group. The caller's checkout is never written.
 */
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join, relative } from "node:path";
import { must, run } from "../../shots/src/checkout.ts";
import type { VitestReport } from "../../test-rerun/src/classify.ts";
import { outcomeOf } from "./outcome.ts";
import type { Copy, Ports } from "./runs.ts";
import { relatedOf } from "./users.ts";

export const git = (cwd: string, ...args: string[]): string => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr.trim()}`);
  return r.stdout.trim();
};

export const repoRoot = (cwd = process.cwd()): string => git(cwd, "rev-parse", "--show-toplevel");

/** The commit of a ref, full sha. */
export const shaOf = (root: string, ref: string): string => git(root, "rev-parse", "--verify", `${ref}^{commit}`);

/** Uncommitted changes of the caller in `paths` (they are not in the copies: the copies are of the commit). */
export const dirtyIn = (root: string, paths: readonly string[]): string[] => {
  if (paths.length === 0) return [];
  // Not `git()`: its trim takes the first line's leading space of the status (" M a.ts").
  const r = spawnSync("git", ["status", "--porcelain", "--", ...paths], { cwd: root, encoding: "utf8" });
  return r.status === 0 ? r.stdout.split("\n").filter(Boolean).map((l) => l.slice(3)) : [];
};

/** A detached worktree of `sha` in `dir`; `install` adds `node_modules` when the commit has a lockfile. */
export const openWorktree = (root: string, sha: string, dir: string, log: string, install: boolean): void => {
  if (existsSync(dir)) closeWorktree(root, dir, log); // left by a run that was killed
  mkdirSync(join(dir, ".."), { recursive: true });
  must("git", ["worktree", "add", "--detach", dir, sha], { cwd: root, log });
  try {
    if (install && existsSync(join(dir, "pnpm-lock.yaml"))) must("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], { cwd: dir, log });
    const cache = join(root, "node_modules/.cache/seki-city");
    if (install && existsSync(cache)) cpSync(cache, join(dir, "node_modules/.cache/seki-city"), { recursive: true });
  } catch (e) {
    closeWorktree(root, dir, log);
    throw e;
  }
};

/** Removes a worktree made by `openWorktree`, its directory and its entry. Never throws. */
export const closeWorktree = (root: string, dir: string, log: string): void => {
  run("git", ["worktree", "remove", "--force", dir], { cwd: root, log });
  if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
  run("git", ["worktree", "prune"], { cwd: root, log });
};

/** The base's version of each file in the worktree `dir`; a file the base has not is removed. */
export const restoreFiles = (dir: string, base: string, files: readonly string[]): void => {
  for (const f of files) {
    const inBase = spawnSync("git", ["cat-file", "-e", `${base}:${f}`], { cwd: dir }).status === 0;
    if (inBase) git(dir, "checkout", base, "--", f);
    else rmSync(join(dir, f), { force: true });
  }
};

/** The environment of a test run: two Vitest workers unless set, no colours (as `pnpm gates`). */
export const testEnv = (env: NodeJS.ProcessEnv): NodeJS.ProcessEnv => ({ ...env, VITEST_MAX_WORKERS: env.VITEST_MAX_WORKERS ?? "2", NO_COLOR: "1", FORCE_COLOR: "0" });

/** Runs `cmd` in its own process group with output to `log`; on `timeoutS` the group is killed. */
const runLimited = (cmd: string, args: readonly string[], cwd: string, log: string, timeoutS: number): Promise<{ code: number; timedOut: boolean }> =>
  new Promise((done) => {
    const child = spawn("bash", ["-c", 'exec "$@" >>"$LOG" 2>&1', "run", cmd, ...args], { cwd, env: { ...testEnv(process.env), LOG: log }, detached: true, stdio: "ignore" });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        process.kill(-child.pid!, "SIGKILL");
      } catch {
        // already gone
      }
    }, timeoutS * 1000);
    child.on("exit", (code) => {
      clearTimeout(timer);
      done({ code: code ?? 1, timedOut });
    });
  });

const readReport = (path: string): VitestReport | null => {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as VitestReport;
  } catch {
    return null;
  }
};

export interface CopyOptions {
  readonly root: string;
  readonly sha: string;
  /** The base of `restore` (`pnpm dowod`). */
  readonly base?: string;
  /** Logs and Vitest reports. */
  readonly out: string;
  /** The copies' parent directory (outside the caller's checkout, so its Vitest and lint never see them). */
  readonly work: string;
  readonly timeoutS: number;
}

/** The real port; `open` keeps every open copy, so a signal handler can remove them (`closeAll`). */
export const worktreePorts = (o: CopyOptions): Ports & { closeAll(): void } => {
  const open = new Set<string>();
  const log = (tag: string): string => join(o.out, `${tag}.log`);
  return {
    open(tag) {
      const dir = join(o.work, `${tag}-${o.sha.slice(0, 8)}`);
      rmSync(log(tag), { force: true });
      openWorktree(o.root, o.sha, dir, log(tag), true);
      open.add(dir);
      return { dir };
    },
    reset(copy: Copy) {
      // `node_modules` and the caches are ignored files: they stay.
      git(copy.dir, "reset", "-q", "--hard", o.sha);
      git(copy.dir, "clean", "-fdq");
    },
    close(copy: Copy) {
      closeWorktree(o.root, copy.dir, join(o.out, "kopie.log"));
      open.delete(copy.dir);
    },
    async runTests(copy, tests, tag, bail = false) {
      const report = join(o.out, `${tag}.json`);
      rmSync(report, { force: true });
      const args = ["exec", "vitest", "run", ...tests, "--reporter=default", "--reporter=json", `--outputFile.json=${report}`, ...(bail ? ["--bail=1"] : [])];
      const r = await runLimited("pnpm", args, copy.dir, log(tag), o.timeoutS);
      const note = r.timedOut ? `przerwany po ${o.timeoutS} s (limit --timeout)` : "";
      return outcomeOf(r.timedOut ? null : readReport(report), (p) => relative(copy.dir, p), note, r.code);
    },
    relatedTests(copy, files, constants = []) {
      // The copy's own sources: the graph of the commit, not of the caller's work tree.
      return relatedOf(copy.dir, files, constants).tests;
    },
    restore(copy, files) {
      if (!o.base) throw new Error("restore: brak bazy");
      restoreFiles(copy.dir, o.base, files);
    },
    closeAll() {
      for (const dir of [...open]) {
        closeWorktree(o.root, dir, join(o.out, "kopie.log"));
        open.delete(dir);
      }
    },
  };
};

export const HEAVY_BIN = "/home/user/bin/seki-heavy";

/**
 * The whole run under the machine's lock of heavy tasks (one slot, its test runs inside it), so the
 * time limit of a run does not count the wait for a slot. Returns the exit code of the run under
 * the lock, or null when this process is to do the run (already in a slot, no lock, `--no-lock`).
 */
export const underLock = (script: string, argv: readonly string[], noLock: boolean): number | null => {
  if (noLock || process.env.SEKI_HEAVY_SLOT || !existsSync(HEAVY_BIN)) return null;
  const r = spawnSync(HEAVY_BIN, [process.execPath, script, ...argv], { stdio: "inherit" });
  return r.status ?? 1;
};
