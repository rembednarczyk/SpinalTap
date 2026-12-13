import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { BASE_DEFAULT, HELP, LOG_DEFAULT, parseArgs } from "../src/args.ts";
import { needsOnline, parseWorktrees, resultLine } from "../src/plan.ts";
import { main } from "../src/wt-start.ts";

/**
 * `pnpm wt:start` (ADR-0122 P13) on a real repository: a bare origin, a clone, the harness's
 * worktree (`worktree-agent-x`) and `pnpm` replaced by a stub in PATH. Origin's main moves after
 * the worktree is made, so a start without a fetch would land on the old commit.
 */

const CLI = join(import.meta.dirname, "../src/wt-start.ts");
const tmp = mkdtempSync(join(tmpdir(), "wt-start-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const bin = join(tmp, "bin");
mkdirSync(bin);
writeFileSync(
  join(bin, "pnpm"),
  [
    "#!/bin/sh",
    'echo "pnpm $*" >> "$FAKE_PNPM_CALLS"',
    'case "$FAKE_PNPM:$*" in',
    '  fail:*) i=1; while [ $i -le 30 ]; do echo "linia $i"; i=$((i+1)); done; echo "ERR_PNPM_X boom"; exit 7;;',
    '  store:*--offline*) echo " ERR_PNPM_NO_OFFLINE_TARBALL  A package is missing from the store"; exit 1;;',
    '  *) echo "Done in 0.1s"; exit 0;;',
    "esac",
  ].join("\n"),
);
chmodSync(join(bin, "pnpm"), 0o755);
const gitconfig = join(tmp, "gitconfig");
writeFileSync(gitconfig, "[user]\n\tname = t\n\temail = t@t\n[init]\n\tdefaultBranch = main\n[commit]\n\tgpgsign = false\n[advice]\n\tdetachedHead = false\n");
const ENV = { ...process.env, GIT_CONFIG_GLOBAL: gitconfig, GIT_CONFIG_NOSYSTEM: "1", PATH: `${bin}:${process.env.PATH ?? ""}` };

const git = (cwd: string, ...args: string[]): string => {
  const r = spawnSync("git", args, { cwd, env: ENV, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};

const commit = (cwd: string, file: string, text: string): string => {
  writeFileSync(join(cwd, file), text);
  git(cwd, "add", file);
  git(cwd, "commit", "-q", "-m", text);
  return git(cwd, "rev-parse", "HEAD");
};

let n = 0;
/** A fresh origin with main and `feat/runda`, the clone, its worktree on `worktree-agent-x`; main moved on origin afterwards. */
const fresh = () => {
  const dir = join(tmp, `r${n++}`);
  mkdirSync(dir);
  const origin = join(dir, "origin.git");
  git(dir, "init", "-q", "--bare", origin);
  const clone = join(dir, "clone");
  git(dir, "clone", "-q", origin, clone);
  commit(clone, ".gitignore", "/reports/\n");
  const oldMain = commit(clone, "a.txt", "a1");
  git(clone, "push", "-q", "origin", "main");
  git(clone, "switch", "-q", "-c", "feat/runda");
  const runda = commit(clone, "b.txt", "runda");
  git(clone, "push", "-q", "origin", "feat/runda");
  git(clone, "switch", "-q", "main");
  git(clone, "branch", "-q", "-D", "feat/runda");
  const wt = join(dir, "wt");
  git(clone, "worktree", "add", "-q", "-b", "worktree-agent-x", wt, "main");
  const other = join(dir, "other");
  git(dir, "clone", "-q", origin, other);
  const newMain = commit(other, "a.txt", "a2");
  git(other, "push", "-q", "origin", "main");
  const calls = join(dir, "pnpm-calls.txt");
  const run = (args: string[], pnpm = "ok") => {
    const r = spawnSync(process.execPath, [CLI, ...args], { cwd: wt, env: { ...ENV, FAKE_PNPM: pnpm, FAKE_PNPM_CALLS: calls }, encoding: "utf8" });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };
  const pnpmCalls = (): string[] => (existsSync(calls) ? readFileSync(calls, "utf8").trim().split("\n") : []);
  return { dir, clone, wt, oldMain, newMain, runda, run, pnpmCalls, branch: () => git(wt, "branch", "--show-current"), head: () => git(wt, "rev-parse", "HEAD") };
};

const LINE = /^wt: (\S+) od ([0-9a-f]{8}) install ok \(\d+ s\) load \d+\.\d$/;

describe("pnpm wt:start in a real worktree", () => {
  it("creates a new branch from origin's fresh main, installs offline into the log and prints one line", () => {
    const r = fresh();
    const res = r.run(["feat/nowa"]);
    expect(res.code).toBe(0);
    expect(res.out.trim()).toMatch(LINE);
    expect(res.out.trim()).toContain(`wt: feat/nowa od ${r.newMain.slice(0, 8)} install ok`);
    expect(r.branch()).toBe("feat/nowa");
    expect(r.head()).toBe(r.newMain);
    expect(r.pnpmCalls()).toEqual(["pnpm install --offline --frozen-lockfile"]);
    expect(readFileSync(join(r.wt, LOG_DEFAULT), "utf8")).toContain("Done in 0.1s");
    // A second start on the branch it is on: nothing to switch, the install again.
    const again = r.run(["feat/nowa"]);
    expect([again.code, again.out.trim()]).toEqual([0, expect.stringMatching(LINE)]);
    expect(r.branch()).toBe("feat/nowa");
  });

  it("takes a branch origin has (a round of fixes) from origin/<branch>, not from the base", () => {
    const r = fresh();
    const res = r.run(["feat/runda"]);
    expect(res.code).toBe(0);
    expect(res.out).toContain(`od ${r.runda.slice(0, 8)}`);
    expect([r.branch(), r.head()]).toEqual(["feat/runda", r.runda]);
  });

  it("starts from a local --base and writes the log where --log says", () => {
    const r = fresh();
    const log = join(r.dir, "logi", "i.log");
    const res = r.run(["feat/stara-baza", "--base", r.oldMain, "--log", log]);
    expect(res.code).toBe(0);
    expect(r.head()).toBe(r.oldMain);
    expect(existsSync(log)).toBe(true);
  });

  it("refuses a dirty tree with code 2 and keeps the change", () => {
    const r = fresh();
    writeFileSync(join(r.wt, "a.txt"), "moja zmiana");
    const res = r.run(["feat/nowa"]);
    expect(res.code).toBe(2);
    expect(res.err).toContain("brudne drzewo (1 zmian)");
    expect(res.err).toContain("a.txt");
    expect(readFileSync(join(r.wt, "a.txt"), "utf8")).toBe("moja zmiana");
    expect(r.branch()).toBe("worktree-agent-x");
    expect(r.pnpmCalls()).toEqual([]);
  });

  it("refuses a branch checked out in another worktree with code 2 and switches nothing", () => {
    const r = fresh();
    const wt2 = join(r.dir, "wt2");
    git(r.clone, "worktree", "add", "-q", "-b", "feat/zajeta", wt2, "main");
    const res = r.run(["feat/zajeta"]);
    expect(res.code).toBe(2);
    expect(res.err).toContain(`gałąź feat/zajeta jest wybrana w innym worktree: ${wt2}`);
    expect(r.branch()).toBe("worktree-agent-x");
    expect(git(wt2, "branch", "--show-current")).toBe("feat/zajeta");
    expect(r.pnpmCalls()).toEqual([]);
  });

  it("refuses a local branch on another commit than expected with code 3 and prints both", () => {
    const r = fresh();
    git(r.clone, "branch", "feat/stara", r.oldMain);
    const res = r.run(["feat/stara"]);
    expect(res.code).toBe(3);
    expect(res.err).toContain(`lokalnie     ${r.oldMain}`);
    expect(res.err).toContain(`oczekiwany   ${r.newMain} (origin/main)`);
    expect(r.branch()).toBe("worktree-agent-x");
    expect(git(r.clone, "rev-parse", "feat/stara")).toBe(r.oldMain);
  });

  it("reports a failed install with code 1 and the log's last 20 lines", () => {
    const r = fresh();
    const res = r.run(["feat/nowa"], "fail");
    expect(res.code).toBe(1);
    expect(res.out).toMatch(/^wt: feat\/nowa od [0-9a-f]{8} install BŁĄD kod 7 \(\d+ s\) load \d+\.\d\n/);
    const tail = res.out.trim().split("\n").slice(2);
    expect(tail).toHaveLength(20);
    expect([tail[0], tail[19]]).toEqual(["  linia 12", "  ERR_PNPM_X boom"]);
  });

  it("runs the install once more without --offline when the store lacks packages", () => {
    const r = fresh();
    const res = r.run(["feat/nowa"], "store");
    expect(res.code).toBe(0);
    expect(res.out).toMatch(/install ok \(\d+ s, bez --offline\)/);
    expect(r.pnpmCalls()).toEqual(["pnpm install --offline --frozen-lockfile", "pnpm install --frozen-lockfile"]);
  });

  it("refuses a base origin does not have with code 2", () => {
    const r = fresh();
    const res = r.run(["feat/nowa", "--base", "origin/nie-ma"]);
    expect([res.code, res.err.trim()]).toEqual([2, "wt: bazy origin/nie-ma nie ma na origin"]);
    expect(r.branch()).toBe("worktree-agent-x");
  });
});

describe("the options and the line", () => {
  it("reads the branch, --base and --log, and refuses wrong calls", () => {
    expect(parseArgs(["feat/x"])).toEqual({ args: { branch: "feat/x", base: BASE_DEFAULT, log: LOG_DEFAULT } });
    expect(parseArgs(["feat/x", "--base=origin/dev", "--log", "l.txt"])).toEqual({ args: { branch: "feat/x", base: "origin/dev", log: "l.txt" } });
    expect(parseArgs(["feat/x", "--help"])).toEqual({ help: true });
    expect(parseArgs([])).toEqual({ error: "brak nazwy gałęzi" });
    expect(parseArgs(["a", "b"])).toEqual({ error: "jedna gałąź, podano 2: a b" });
    expect(parseArgs(["a", "--base"])).toEqual({ error: "--base: brak wartości" });
    expect(parseArgs(["a", "--force"])).toEqual({ error: "nieznana opcja --force" });
  });

  it("answers --help with code 0 and the four parts of P11", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    expect(main(["--help"])).toBe(0);
    expect(log).toHaveBeenCalledWith(HELP);
    log.mockRestore();
    for (const part of ["pnpm wt:start <gałąź>", "Wejście:", "Wyjście:", "Kody:"]) expect(HELP).toContain(part);
  });

  it("reads worktrees, the store's lack and prints the line", () => {
    const porcelain = "worktree /a\nHEAD 1\nbranch refs/heads/main\n\nworktree /b\nHEAD 2\ndetached\n\nworktree /c\nHEAD 3\nbranch refs/heads/feat/x\n";
    expect(parseWorktrees(porcelain)).toEqual([
      { path: "/a", branch: "main" },
      { path: "/b", branch: null },
      { path: "/c", branch: "feat/x" },
    ]);
    expect(needsOnline(" ERR_PNPM_NO_OFFLINE_META  Failed")).toBe(true);
    expect(needsOnline("ERR_PNPM_OUTDATED_LOCKFILE")).toBe(false);
    expect(resultLine({ branch: "feat/x", sha: "1a2b3c4d5e6f", ok: true, code: 0, seconds: 12, online: false, load: 2.14 })).toBe("wt: feat/x od 1a2b3c4d install ok (12 s) load 2.1");
  });
});
