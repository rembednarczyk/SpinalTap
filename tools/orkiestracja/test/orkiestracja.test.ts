import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { atrapa, calls, git, HERE, run, write } from "./pomoc.ts";

/**
 * `oddaj.sh` and `scal.sh` (ADR-0122 P5) on a throwaway repository: a bare origin, the orchestrator's clone
 * and an agent's worktree, with `gh` replaced by a stub in PATH that logs each call and answers from files.
 * Each guard has a case on both sides: CI green and not, main moved in sim and only in docs, push failing
 * once and rejected, merge clean and in conflict.
 */

const ODDAJ = join(HERE, "..", "oddaj.sh");
const SCAL = join(HERE, "..", "scal.sh");
const STOPKA = "Co-Authored-By: Testowy <test@example.com>\nClaude-Session: https://example.com/sesja";

const dirs: string[] = [];
// Each test's repositories go right after it: all at once in afterAll took past the hook's 10 s on a loaded machine.
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

/** Fake `rej.py index`: the index is the number of lines of the registers. */
const REJ = `import os
lines = [l for f in ('docs/rejestr.txt', 'docs/rejestr2.txt') if os.path.exists(f) for l in open(f).read().splitlines()]
open('docs/rejestry-indeks.md', 'w').write('indeks: %d\\n' % len(lines))
`;

interface Fx {
  root: string;
  origin: string;
  seed: string;
  work: string;
  wt: string;
  stub: string;
  env: Record<string, string>;
  body: string;
}

const identity = (cwd: string): void => {
  git(cwd, "config", "user.name", "Test");
  git(cwd, "config", "user.email", "test@example.com");
};

/** Origin with main, the orchestrator's clone `work`, an agent's worktree `wt-x` on `feat/x` with one commit. */
function fixture(): Fx {
  const root = mkdtempSync(join(tmpdir(), "orkiestracja-test-"));
  dirs.push(root);
  const origin = join(root, "origin.git");
  const seed = join(root, "seed");
  const work = join(root, "work");
  const wt = join(root, "wt-x");
  const stub = join(root, "stub");
  git(root, "init", "-q", "--bare", "-b", "main", origin);
  git(root, "clone", "-q", origin, seed);
  identity(seed);
  git(seed, "checkout", "-q", "-b", "main");
  write(join(seed, "tools/rejestry/rej.py"), REJ);
  write(join(seed, "docs/rejestr.txt"), "a\n");
  write(join(seed, "docs/rejestry-indeks.md"), "indeks: 1\n");
  write(join(seed, "packages/sim/src/a.ts"), "export const a = 1;\n");
  write(join(seed, "wspolny.txt"), "main\n");
  git(seed, "add", "-A");
  git(seed, "commit", "-q", "-m", "start");
  git(seed, "push", "-q", "origin", "main");
  git(root, "clone", "-q", origin, work);
  identity(work);
  git(work, "worktree", "add", "-q", "-b", "feat/x", wt, "origin/main");
  write(join(wt, "packages/sim/src/b.ts"), "export const b = 2;\n");
  git(wt, "add", "-A");
  git(wt, "commit", "-q", "-m", "feat: b");
  atrapa(stub);
  writeFileSync(join(stub, "create.json"), JSON.stringify({ number: 42 }));
  writeFileSync(join(stub, "merge.json"), JSON.stringify({ sha: "f".repeat(40), merged: true }));
  const body = join(root, "opis.md");
  writeFileSync(body, "Opis PR-a.\n");
  const env = {
    PATH: `${join(stub, "bin")}:${process.env.PATH ?? ""}`,
    GH_STUB: stub,
    ORKIESTRACJA_REPO: "wlasciciel/repo",
    ORKIESTRACJA_PRZERWA: "0",
    ORKIESTRACJA_STOPKA: STOPKA,
  };
  return { root, origin, seed, work, wt, stub, env, body };
}

/** A commit on origin's main from the seed clone. */
const mainCommit = (fx: Fx, file: string, text: string): void => {
  write(join(fx.seed, file), text);
  git(fx.seed, "add", "-A");
  git(fx.seed, "commit", "-q", "-m", `main: ${file}`);
  git(fx.seed, "push", "-q", "origin", "main");
};

const oddaj = (fx: Fx, extra: string[] = [], env: Record<string, string> = {}): Run =>
  run("bash", [ODDAJ, ...extra, fx.wt, "Tytuł PR-a", fx.body], fx.work, { ...fx.env, ...env });

describe("oddaj.sh", () => {
  it("merges main with the footer, commits the register index, pushes and opens the PR", () => {
    const fx = fixture();
    mainCommit(fx, "docs/rejestr.txt", "a\nb\n");
    const r = oddaj(fx);
    expect(r.status, r.stderr).toBe(0);
    const head = git(fx.wt, "rev-parse", "HEAD");
    expect(r.stdout.trim()).toBe(`oddaj: PR #42 sha ${head} gałąź feat/x (PR nowy; scalenie main: tak; indeks: commit)`);
    expect(git(fx.wt, "log", "-1", "--format=%B", "HEAD")).toBe(`docs: indeks rejestrów po scaleniu main\n\n${STOPKA}`);
    expect(git(fx.wt, "log", "-1", "--format=%B", "HEAD^")).toBe(`chore: scalenie main do feat/x\n\n${STOPKA}`);
    expect(git(fx.wt, "rev-list", "--parents", "-n", "1", "HEAD^").split(" ")).toHaveLength(3);
    expect(readFileSync(join(fx.wt, "docs/rejestry-indeks.md"), "utf8")).toBe("indeks: 2\n");
    expect(git(fx.origin, "rev-parse", "refs/heads/feat/x")).toBe(head);
    const c = calls(fx);
    expect(c.map((x) => `${x.m} ${x.ep}`)).toEqual(["GET repos/wlasciciel/repo/pulls?head=wlasciciel:feat/x&state=open", "POST repos/wlasciciel/repo/pulls"]);
    expect(c[1].a).toEqual(["api", "repos/wlasciciel/repo/pulls", "-f", "title=Tytuł PR-a", "-f", "head=feat/x", "-f", "base=main", "-F", `body=@${fx.body}`, "--jq", ".number"]);
    expect(readFileSync(join(fx.stub, "body.txt"), "utf8")).toBe("Opis PR-a.\n");
  });

  it("refuses without the footer and leaves the branch untouched", () => {
    const fx = fixture();
    mainCommit(fx, "docs/rejestr.txt", "a\nb\n");
    const before = git(fx.wt, "rev-parse", "HEAD");
    const r = oddaj(fx, [], { ORKIESTRACJA_STOPKA: "" });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("brak stopki");
    expect(git(fx.wt, "rev-parse", "HEAD")).toBe(before);
    expect(calls(fx)).toEqual([]);
  });

  it("takes the footer from a file and skips the merge when the branch already has main", () => {
    const fx = fixture();
    const f = join(fx.root, "stopka.txt");
    writeFileSync(f, `${STOPKA}\n`);
    const r = oddaj(fx, ["--stopka", f], { ORKIESTRACJA_STOPKA: "" });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("scalenie main: nie trzeba; indeks: bez zmian");
    expect(git(fx.wt, "log", "-1", "--format=%s")).toBe("feat: b");
  });

  /** The branch adds a register of two lines with its index, main adds a line to the other: the index conflicts. */
  const indexConflict = (fx: Fx): void => {
    mainCommit(fx, "docs/rejestr.txt", "a\nb\n");
    mainCommit(fx, "docs/rejestry-indeks.md", "indeks: 2\n");
    write(join(fx.wt, "docs/rejestr2.txt"), "x\ny\n");
    write(join(fx.wt, "docs/rejestry-indeks.md"), "indeks: 3\n");
    git(fx.wt, "add", "-A");
    git(fx.wt, "commit", "-q", "-m", "docs: rejestr 2");
  };

  it("resolves a conflict in the register index alone by regenerating it, and goes on", () => {
    const fx = fixture();
    indexConflict(fx);
    const r = oddaj(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("scalenie main: tak (konflikt indeksu przeliczony); indeks: bez zmian");
    expect(readFileSync(join(fx.wt, "docs/rejestry-indeks.md"), "utf8")).toBe("indeks: 4\n");
    expect(git(fx.wt, "log", "-1", "--format=%B")).toBe(`chore: scalenie main do feat/x\n\n${STOPKA}`);
    expect(git(fx.wt, "rev-list", "--parents", "-n", "1", "HEAD").split(" ")).toHaveLength(3);
    expect(git(fx.wt, "status", "--porcelain", "--untracked-files=no")).toBe("");
    expect(git(fx.origin, "rev-parse", "refs/heads/feat/x")).toBe(git(fx.wt, "rev-parse", "HEAD"));
  });

  it("stops with code 3 when the index conflicts together with another file", () => {
    const fx = fixture();
    indexConflict(fx);
    mainCommit(fx, "wspolny.txt", "main 2\n");
    write(join(fx.wt, "wspolny.txt"), "gałąź\n");
    git(fx.wt, "commit", "-q", "-am", "feat: wspólny");
    const r = oddaj(fx);
    expect(r.status).toBe(3);
    expect(r.stderr).toContain("  docs/rejestry-indeks.md\n  wspolny.txt");
    expect(git(fx.wt, "rev-parse", "-q", "--verify", "MERGE_HEAD")).not.toBe("");
    expect(calls(fx)).toEqual([]);
  });

  it("stops on a conflict with the merge left open, its message carrying the footer", () => {
    const fx = fixture();
    mainCommit(fx, "wspolny.txt", "main 2\n");
    write(join(fx.wt, "wspolny.txt"), "gałąź\n");
    git(fx.wt, "commit", "-q", "-am", "feat: wspólny");
    const r = oddaj(fx);
    expect(r.status).toBe(3);
    expect(r.stderr).toContain("  wspolny.txt");
    expect(calls(fx)).toEqual([]);
    expect(run("git", ["rev-parse", "-q", "--verify", "refs/heads/feat/x"], fx.origin).status).not.toBe(0);
    write(join(fx.wt, "wspolny.txt"), "razem\n");
    git(fx.wt, "add", "wspolny.txt");
    expect(oddaj(fx).stderr).toContain("trwa scalenie");
    git(fx.wt, "commit", "-q", "--no-edit");
    expect(git(fx.wt, "log", "-1", "--format=%B")).toBe(`chore: scalenie main do feat/x\n\n${STOPKA}`);
    const again = oddaj(fx);
    expect(again.status, again.stderr).toBe(0);
    expect(again.stdout).toContain("scalenie main: nie trzeba");
  });

  it("keeps an open PR of the branch instead of opening a second", () => {
    const fx = fixture();
    writeFileSync(join(fx.stub, "list.json"), JSON.stringify([{ number: 7 }]));
    const r = oddaj(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("PR #7 ");
    expect(calls(fx).map((x) => x.m)).toEqual(["GET"]);
  });

  it("--dry-run merges locally but neither pushes nor opens the PR", () => {
    const fx = fixture();
    mainCommit(fx, "docs/rejestr.txt", "a\nb\n");
    const r = oddaj(fx, ["--dry-run"]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("PR #(dry-run)");
    expect(r.stderr).toContain("[dry-run] git -C");
    expect(r.stderr).toMatch(/\[dry-run\] gh api repos\/wlasciciel\/repo\/pulls -f/);
    expect(run("git", ["rev-parse", "-q", "--verify", "refs/heads/feat/x"], fx.origin).status).not.toBe(0);
    expect(calls(fx).map((x) => x.m)).toEqual(["GET"]);
    expect(git(fx.wt, "log", "-1", "--format=%s", "HEAD^")).toBe("chore: scalenie main do feat/x");
  });

  it("retries a push that failed, and does not retry a rejected one", () => {
    const fx = fixture();
    const hook = join(fx.work, ".git", "hooks", "pre-push");
    write(hook, `#!/bin/sh\n[ -e "${fx.root}/raz" ] && exit 0\ntouch "${fx.root}/raz"\necho "fatal: unable to access: Connection reset" >&2\nexit 1\n`);
    chmodSync(hook, 0o755);
    const r = oddaj(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain("ponowienie 1 z 4");
    expect(r.stderr).not.toContain("ponowienie 2");
    rmSync(hook);
    const other = mkdtempSync(join(tmpdir(), "orkiestracja-inny-"));
    dirs.push(other);
    git(other, "clone", "-q", "-b", "feat/x", fx.origin, "k");
    identity(join(other, "k"));
    write(join(other, "k", "c.txt"), "c\n");
    git(join(other, "k"), "add", "-A");
    git(join(other, "k"), "commit", "-q", "-m", "inny");
    git(join(other, "k"), "push", "-q", "origin", "feat/x");
    write(join(fx.wt, "d.txt"), "d\n");
    git(fx.wt, "add", "-A");
    git(fx.wt, "commit", "-q", "-m", "d");
    const rej = oddaj(fx);
    expect(rej.status).toBe(5);
    expect(rej.stderr).toContain("bez ponowień");
    expect(rej.stderr).not.toContain("ponowienie");
  });

  it("reads the GitHub repository from origin's URL", () => {
    const fx = fixture();
    for (const url of ["https://github.com/wl/Repo", "git@github.com:wl/Repo.git", "https://github.com/wl/Repo.git"]) {
      git(fx.work, "remote", "set-url", "origin", url);
      const r = run("bash", ["-c", `NAZWA=t; . "${join(HERE, "..", "wspolne.sh")}"; repo_of .`], fx.work, { ORKIESTRACJA_REPO: "" });
      expect(r.stdout.trim(), url).toBe("wl/Repo");
    }
  });
});

const green = { check_runs: [{ name: "unit", status: "completed", conclusion: "success" }, { name: "e2e", status: "completed", conclusion: "skipped" }] };

/** The agent's branch pushed and a PR on its head, CI as given. */
function pushed(checks: object = green): Fx & { head: string } {
  const fx = fixture();
  git(fx.wt, "push", "-q", "-u", "origin", "HEAD:feat/x");
  const head = git(fx.wt, "rev-parse", "HEAD");
  writeFileSync(join(fx.stub, "pr.json"), JSON.stringify({ state: "open", merged: false, head: { sha: head, ref: "feat/x" }, base: { ref: "main" } }));
  writeFileSync(join(fx.stub, "checks.json"), JSON.stringify(checks));
  return { ...fx, head };
}

const scal = (fx: Fx, extra: string[] = []): Run => run("bash", [SCAL, ...extra, "42", fx.wt], fx.work, fx.env);

describe("scal.sh", () => {
  it("squash-merges a green PR with the full head sha and removes the agent's worktree and branch", () => {
    const fx = pushed();
    mainCommit(fx, "docs/rejestr.txt", "a\nb\n");
    git(fx.work, "worktree", "lock", fx.wt);
    const r = scal(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout.trim()).toBe(`scal: PR #42 scalony squash, sha ${"f".repeat(40)} (head ${fx.head}); CI 2 zielonych; worktree usunięte: 1; gałęzie: feat/x`);
    const c = calls(fx);
    expect(c.map((x) => `${x.m} ${x.ep}`)).toEqual([
      "GET repos/wlasciciel/repo/pulls/42",
      `GET repos/wlasciciel/repo/commits/${fx.head}/check-runs?per_page=100&page=1`,
      "PUT repos/wlasciciel/repo/pulls/42/merge",
    ]);
    expect(c[1].a).not.toContain("--paginate");
    expect(c[2].a).toEqual(["api", "-X", "PUT", "repos/wlasciciel/repo/pulls/42/merge", "-f", "merge_method=squash", "-f", `sha=${fx.head}`, "--jq", ".sha"]);
    expect(existsSync(fx.wt)).toBe(false);
    expect(run("git", ["rev-parse", "-q", "--verify", "refs/heads/feat/x"], fx.work).status).not.toBe(0);
  });

  it("also deletes the harness branch named after the worktree directory", () => {
    const fx = pushed();
    git(fx.work, "branch", "worktree-wt-x", "origin/main");
    git(fx.work, "branch", "worktree-inna", "origin/main");
    const r = scal(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("gałęzie: feat/x worktree-wt-x");
    expect(run("git", ["rev-parse", "-q", "--verify", "refs/heads/worktree-wt-x"], fx.work).status).not.toBe(0);
    expect(run("git", ["rev-parse", "-q", "--verify", "refs/heads/worktree-inna"], fx.work).status).toBe(0);
  });

  it.each([
    ["a failed check", { check_runs: [...green.check_runs, { name: "lint", status: "completed", conclusion: "failure" }] }, "lint: completed failure"],
    ["a running check", { check_runs: [...green.check_runs, { name: "e2e (2)", status: "in_progress", conclusion: null }] }, "e2e (2): in_progress brak"],
    ["a neutral check", { check_runs: [{ name: "x", status: "completed", conclusion: "neutral" }] }, "x: completed neutral"],
    ["no checks", { check_runs: [] }, "brak check-runs"],
  ])("stops on %s without merging", (_name, checks, line) => {
    const fx = pushed(checks);
    const r = scal(fx);
    expect(r.status).toBe(3);
    expect(r.stderr).toContain(line);
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(false);
    expect(existsSync(fx.wt)).toBe(true);
  });

  it("merges a PR of docs or tools even when main moved in sim since its merge base", () => {
    const fx = fixture();
    git(fx.wt, "rm", "-q", "packages/sim/src/b.ts");
    write(join(fx.wt, "docs/notatka.md"), "tylko docs\n");
    git(fx.wt, "add", "-A");
    git(fx.wt, "commit", "-q", "-m", "docs: notatka");
    git(fx.wt, "push", "-q", "-u", "origin", "HEAD:feat/x");
    const head = git(fx.wt, "rev-parse", "HEAD");
    writeFileSync(join(fx.stub, "pr.json"), JSON.stringify({ state: "open", merged: false, head: { sha: head, ref: "feat/x" }, base: { ref: "main" } }));
    writeFileSync(join(fx.stub, "checks.json"), JSON.stringify(green));
    mainCommit(fx, "packages/sim/src/a.ts", "export const a = 3;\n");
    const r = scal({ ...fx, head } as Fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).not.toContain("main ruszył");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(true);
  });

  it("stops when main moved in sim, engine or app since the branch's merge base", () => {
    const fx = pushed();
    mainCommit(fx, "packages/sim/src/a.ts", "export const a = 3;\n");
    const r = scal(fx);
    expect(r.status).toBe(4);
    expect(r.stderr).toContain("main ruszył w sim/engine/app");
    expect(r.stderr).toContain("  packages/sim/src/a.ts");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(false);
  });

  it("merges when main moved in sim only in test files", () => {
    const fx = pushed();
    mainCommit(fx, "packages/sim/test/a.test.ts", "export {};\n");
    const r = scal(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).not.toContain("main ruszył");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(true);
  });

  it("stops when the PR's head is not the pushed branch", () => {
    const fx = pushed();
    const other = git(fx.work, "rev-parse", "origin/main");
    writeFileSync(join(fx.stub, "pr.json"), JSON.stringify({ state: "open", merged: false, head: { sha: other, ref: "feat/x" }, base: { ref: "main" } }));
    writeFileSync(join(fx.stub, "checks.json"), JSON.stringify(green));
    const r = scal(fx);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("to nie head PR-a");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(false);
  });

  it("stops on a PR that is not open", () => {
    const fx = pushed();
    writeFileSync(join(fx.stub, "pr.json"), JSON.stringify({ state: "closed", merged: true, head: { sha: fx.head, ref: "feat/x" }, base: { ref: "main" } }));
    const r = scal(fx);
    expect(r.status).toBe(2);
    expect(calls(fx)).toHaveLength(1);
  });

  it("--dry-run checks everything but neither merges nor removes anything", () => {
    const fx = pushed();
    const r = scal(fx, ["--dry-run"]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("sha (dry-run)");
    expect(r.stderr).toContain("[dry-run] gh api -X PUT repos/wlasciciel/repo/pulls/42/merge -f merge_method=squash");
    expect(r.stderr).toContain("[dry-run] git worktree remove --force");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(false);
    expect(existsSync(fx.wt)).toBe(true);
    expect(git(fx.work, "rev-parse", "--verify", "refs/heads/feat/x")).toBe(fx.head);
  });

  it("never removes the worktree it runs in", () => {
    const fx = pushed();
    const r = run("bash", [SCAL, "42", fx.work], fx.work, fx.env);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain("pomijam bieżący albo główny worktree");
    expect(existsSync(fx.work)).toBe(true);
  });
});
