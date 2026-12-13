/**
 * `pnpm wt:start <gałąź> [--base origin/main] [--log <plik>]` (ADR-0122 P13): the start of an
 * agent's work in the worktree the harness made (branch `worktree-agent-…`). Fetches the base and
 * the branch from origin, creates the branch from `origin/<gałąź>` when origin has it (a round of
 * fixes) or else from the base, switches to it, runs `pnpm install --offline --frozen-lockfile`
 * into a log (once more without `--offline` when the store lacks packages) and prints one line:
 * `wt: <gałąź> od <sha 8> install ok (12 s) load 2.1`.
 * Exit 0 ok, 1 fetch or install failed (with the log's last 20 lines), 2 a wrong call, a dirty
 * tree or the branch checked out in another worktree, 3 the local branch on another commit than
 * expected. No stash, no reset, no force; another worktree's checkout is never touched.
 */
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync, realpathSync, writeSync } from "node:fs";
import { loadavg } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { HELP, parseArgs, remoteBranchOf, type WtArgs } from "./args.ts";
import { needsOnline, parseWorktrees, planFor, refusalBefore, resultLine } from "./plan.ts";

const TAIL = 20;

class Stop extends Error {
  readonly code: number;
  readonly lines: readonly string[];
  constructor(code: number, lines: readonly string[]) {
    super(lines[0] ?? "");
    this.code = code;
    this.lines = lines;
  }
}

const git = (args: readonly string[], cwd: string): { ok: boolean; out: string; err: string } => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() };
};

const must = (args: readonly string[], cwd: string, code: number, what: string): string => {
  const r = git(args, cwd);
  if (!r.ok) throw new Stop(code, [`wt: ${what} nieudany: git ${args.join(" ")}`, ...r.err.split("\n").slice(-TAIL).map((l) => `  ${l}`)]);
  return r.out;
};

const real = (p: string): string => {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
};

/** Another worktree's path with the branch checked out, null when none. */
const takenElsewhere = (branch: string, root: string): string | null => {
  const here = real(root);
  const w = parseWorktrees(must(["worktree", "list", "--porcelain"], root, 1, "git worktree list")).find((x) => x.branch === branch && real(x.path) !== here);
  return w ? w.path : null;
};

/** The commit the branch should be on and where it comes from; fetches what origin has of both. */
const expectedCommit = (a: WtArgs, root: string): { sha: string; from: string } => {
  const baseBranch = remoteBranchOf(a.base);
  const refs = [`refs/heads/${a.branch}`, ...(baseBranch ? [`refs/heads/${baseBranch}`] : [])];
  const heads = new Map(
    must(["ls-remote", "--heads", "origin", ...refs], root, 1, "git ls-remote origin")
      .split("\n")
      .filter(Boolean)
      .map((l) => [l.split(/\s+/)[1]!.replace(/^refs\/heads\//, ""), l.split(/\s+/)[0]!] as const),
  );
  if (baseBranch && !heads.has(baseBranch)) throw new Stop(2, [`wt: bazy ${a.base} nie ma na origin`]);
  const names = [...(baseBranch ? [baseBranch] : []), ...(heads.has(a.branch) && a.branch !== baseBranch ? [a.branch] : [])];
  if (names.length > 0) must(["fetch", "--quiet", "origin", ...names], root, 1, "git fetch");
  const onOrigin = heads.get(a.branch);
  const pick = onOrigin ? { sha: onOrigin, from: `origin/${a.branch}` } : baseBranch ? { sha: heads.get(baseBranch)!, from: a.base } : null;
  if (pick) {
    must(["cat-file", "-e", `${pick.sha}^{commit}`], root, 1, `po fetch brak commitu ${pick.sha}`);
    return pick;
  }
  const r = git(["rev-parse", "--verify", "--quiet", `${a.base}^{commit}`], root);
  if (!r.ok) throw new Stop(2, [`wt: --base ${a.base}: nie ma takiego commitu`]);
  return { sha: r.out, from: a.base };
};

const runInstall = (root: string, log: string, offline: boolean, append: boolean): number | null => {
  const fd = openSync(log, append ? "a" : "w");
  try {
    const args = ["install", ...(offline ? ["--offline"] : []), "--frozen-lockfile"];
    writeSync(fd, `$ pnpm ${args.join(" ")}\n`);
    return spawnSync("pnpm", args, { cwd: root, stdio: ["ignore", fd, fd] }).status;
  } finally {
    closeSync(fd);
  }
};

/** Offline first; once more online when the store lacks packages. */
const install = (root: string, log: string): { code: number | null; online: boolean; seconds: number } => {
  const t0 = Date.now();
  mkdirSync(dirname(log), { recursive: true });
  let code = runInstall(root, log, true, false);
  let online = false;
  if (code !== 0 && needsOnline(readFileSync(log, "utf8"))) {
    online = true;
    code = runInstall(root, log, false, true);
  }
  return { code, online, seconds: Math.round((Date.now() - t0) / 1000) };
};

const start = (a: WtArgs): { lines: string[]; code: number } => {
  if (!git(["check-ref-format", "--branch", a.branch], process.cwd()).ok) throw new Stop(2, [`wt: zła nazwa gałęzi: ${a.branch}`]);
  const top = git(["rev-parse", "--show-toplevel"], process.cwd());
  if (!top.ok) throw new Stop(2, ["wt: poza repozytorium git"]);
  const root = top.out;
  const dirty = must(["status", "--porcelain"], root, 1, "git status").split("\n").filter(Boolean);
  const takenBy = takenElsewhere(a.branch, root);
  const early = refusalBefore({ branch: a.branch, dirty, takenBy });
  if (early) throw new Stop(early.code, early.lines);
  const expected = expectedCommit(a, root);
  const localRef = git(["rev-parse", "--verify", "--quiet", `refs/heads/${a.branch}`], root);
  const current = git(["symbolic-ref", "--quiet", "--short", "HEAD"], root);
  const plan = planFor({ branch: a.branch, expected: expected.sha, expectedFrom: expected.from, local: localRef.ok ? localRef.out : null, current: current.ok ? current.out : null, takenBy, dirty });
  if (plan.kind === "refuse") throw new Stop(plan.code, plan.lines);
  if (plan.kind === "create") must(["switch", "--quiet", "--no-track", "-c", a.branch, plan.from], root, 1, "git switch -c");
  if (plan.kind === "switch") must(["switch", "--quiet", a.branch], root, 1, "git switch");
  const log = isAbsolute(a.log) ? a.log : join(root, a.log);
  const r = install(root, log);
  const line = resultLine({ branch: a.branch, sha: expected.sha, ok: r.code === 0, code: r.code, seconds: r.seconds, online: r.online, load: loadavg()[0]! });
  if (r.code === 0) return { lines: [line], code: 0 };
  const tail = readFileSync(log, "utf8").trimEnd().split("\n").slice(-TAIL);
  return { lines: [line, `log: ${log}, ostatnie ${tail.length} linii:`, ...tail.map((l) => `  ${l}`)], code: 1 };
};

export const main = (argv: readonly string[]): number => {
  const p = parseArgs(argv);
  if ("help" in p) {
    console.log(HELP);
    return 0;
  }
  if ("error" in p) {
    console.error(`wt: ${p.error}\n${HELP.split("\n")[0]}`);
    return 2;
  }
  try {
    const r = start(p.args);
    console.log(r.lines.join("\n"));
    return r.code;
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    console.error(e.lines.join("\n"));
    return e.code;
  }
};

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
