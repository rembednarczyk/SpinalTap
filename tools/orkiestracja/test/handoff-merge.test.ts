import { chmodSync, existsSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { calls, git, HERE, run, write, type Run } from "./pomoc.ts";
import { cleanup, fixture, type Fx, green, identity, mainCommit, pushed, STOPKA, tempDir } from "./repo.ts";

/**
 * `handoff.sh` and `merge-pr.sh` (ADR-0122 P5) on a throwaway repository: a bare origin, the orchestrator's clone
 * and an agent's worktree, with `gh` replaced by a stub in PATH that logs each call and answers from files.
 * Each guard has a case on both sides: CI green and not, main moved in the PR's files and in others, push failing
 * once and rejected, merge clean and in conflict.
 */

const HANDOFF = join(HERE, "..", "handoff.sh");
const MERGE_PR = join(HERE, "..", "merge-pr.sh");

afterEach(cleanup);

const handoff = (fx: Fx, extra: string[] = [], env: Record<string, string> = {}): Run =>
  run("bash", [HANDOFF, ...extra, fx.wt, "Tytuł PR-a", fx.body], fx.work, { ...fx.env, ...env });

describe("handoff.sh", () => {
  it("merges main with the footer, commits the register index, pushes and opens the PR", () => {
    const fx = fixture();
    mainCommit(fx, "docs/rejestr.txt", "a\nb\n");
    const r = handoff(fx);
    expect(r.status, r.stderr).toBe(0);
    const head = git(fx.wt, "rev-parse", "HEAD");
    expect(r.stdout.trim()).toBe(`handoff: PR #42 sha ${head} gałąź feat/x (PR nowy; scalenie main: tak; indeks: commit)`);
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
    const r = handoff(fx, [], { ORKIESTRACJA_STOPKA: "" });
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("brak stopki");
    expect(git(fx.wt, "rev-parse", "HEAD")).toBe(before);
    expect(calls(fx)).toEqual([]);
  });

  it("takes the footer from a file and skips the merge when the branch already has main", () => {
    const fx = fixture();
    const f = join(fx.root, "stopka.txt");
    writeFileSync(f, `${STOPKA}\n`);
    const r = handoff(fx, ["--stopka", f], { ORKIESTRACJA_STOPKA: "" });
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
    const r = handoff(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("scalenie main: tak (konflikt indeksu przeliczony); indeks: bez zmian");
    expect(readFileSync(join(fx.wt, "docs/rejestry-indeks.md"), "utf8")).toBe("indeks: 4\n");
    expect(git(fx.wt, "log", "-1", "--format=%B")).toBe(`chore: scalenie main do feat/x\n\n${STOPKA}`);
    expect(git(fx.wt, "rev-list", "--parents", "-n", "1", "HEAD").split(" ")).toHaveLength(3);
    expect(git(fx.wt, "status", "--porcelain", "--untracked-files=no")).toBe("");
    expect(git(fx.origin, "rev-parse", "refs/heads/feat/x")).toBe(git(fx.wt, "rev-parse", "HEAD"));
  });

  it("takes main's map files on a conflict in the map alone, recomputes the map and commits it apart", () => {
    const fx = fixture();
    indexConflict(fx);
    mainCommit(fx, "packages/app/public/map/index.json", '{"main":2}\n');
    write(join(fx.wt, "packages/app/public/map/index.json"), '{"branch":1}\n');
    git(fx.wt, "add", "-A");
    git(fx.wt, "commit", "-q", "-m", "feat: mapa gałęzi");
    // Fake map:przelicz: rewrites a generated file from the merged sources and writes a log git ignores.
    const przelicz = join(fx.root, "przelicz.sh");
    write(przelicz, 'printf \'{"przeliczona":1}\\n\' > packages/app/public/map/index.json\necho przeliczam\n');
    const r = handoff(fx, [], { ORKIESTRACJA_PRZELICZ: `bash ${przelicz}` });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("scalenie main: tak (konflikt indeksu przeliczony, mapy z main, przeliczona); indeks: bez zmian");
    expect(git(fx.wt, "log", "-1", "--format=%B")).toBe(`chore(map): przeliczenie mapy po scaleniu main\n\n${STOPKA}`);
    expect(git(fx.wt, "show", "HEAD^:packages/app/public/map/index.json")).toBe('{"main":2}');
    expect(git(fx.wt, "log", "-1", "--format=%B", "HEAD^")).toBe(`chore: scalenie main do feat/x\n\n${STOPKA}`);
    expect(readFileSync(join(fx.wt, "packages/app/public/map/index.json"), "utf8")).toBe('{"przeliczona":1}\n');
    expect(git(fx.wt, "status", "--porcelain", "--untracked-files=no")).toBe("");
  });

  it("stops with code 7 when map:przelicz fails, the merge of main already committed", () => {
    const fx2 = fixture();
    const przelicz = join(fx2.root, "przelicz.sh");
    write(przelicz, "exit 1\n");
    mainCommit(fx2, "packages/app/public/map/a.json", "1\n");
    write(join(fx2.wt, "packages/app/public/map/a.json"), "2\n");
    git(fx2.wt, "add", "-A");
    git(fx2.wt, "commit", "-q", "-m", "feat: a");
    const bad = handoff(fx2, [], { ORKIESTRACJA_PRZELICZ: `bash ${przelicz}` });
    expect(bad.status).toBe(7);
    expect(bad.stderr).toContain("map:przelicz padł");
    expect(git(fx2.wt, "rev-list", "--parents", "-n", "1", "HEAD").split(" ")).toHaveLength(3);
  });

  it("stops with code 3 when the index conflicts together with another file", () => {
    const fx = fixture();
    indexConflict(fx);
    mainCommit(fx, "wspolny.txt", "main 2\n");
    write(join(fx.wt, "wspolny.txt"), "gałąź\n");
    git(fx.wt, "commit", "-q", "-am", "feat: wspólny");
    const r = handoff(fx);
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
    const r = handoff(fx);
    expect(r.status).toBe(3);
    expect(r.stderr).toContain("  wspolny.txt");
    expect(calls(fx)).toEqual([]);
    expect(run("git", ["rev-parse", "-q", "--verify", "refs/heads/feat/x"], fx.origin).status).not.toBe(0);
    write(join(fx.wt, "wspolny.txt"), "razem\n");
    git(fx.wt, "add", "wspolny.txt");
    expect(handoff(fx).stderr).toContain("trwa scalenie");
    git(fx.wt, "commit", "-q", "--no-edit");
    expect(git(fx.wt, "log", "-1", "--format=%B")).toBe(`chore: scalenie main do feat/x\n\n${STOPKA}`);
    const again = handoff(fx);
    expect(again.status, again.stderr).toBe(0);
    expect(again.stdout).toContain("scalenie main: nie trzeba");
  });

  it("keeps an open PR of the branch instead of opening a second, and gives it the new description (19.12)", () => {
    const fx = fixture();
    writeFileSync(join(fx.stub, "list.json"), JSON.stringify([{ number: 7 }]));
    writeFileSync(fx.body, "Opis po rundzie poprawek.\n");
    const r = handoff(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toMatch(/^handoff: PR #7 .*\(PR istniejący; .*; opis: zaktualizowany\)$/m);
    const c = calls(fx);
    expect(c.map((x) => `${x.m} ${x.ep}`)).toEqual(["GET repos/wlasciciel/repo/pulls?head=wlasciciel:feat/x&state=open", "PATCH repos/wlasciciel/repo/pulls/7"]);
    expect(c[1].a).toEqual(["api", "-X", "PATCH", "repos/wlasciciel/repo/pulls/7", "-F", `body=@${fx.body}`, "--jq", ".number"]);
    expect(readFileSync(join(fx.stub, "body.txt"), "utf8")).toBe("Opis po rundzie poprawek.\n");
    const keep = handoff(fx, ["--keep-body"]);
    expect(keep.stdout).toContain("; opis: zachowany (--keep-body))");
    expect(calls(fx).slice(2).map((x) => x.m)).toEqual(["GET"]);
  });

  it("takes the hold of its PR off after the push, and only names it with --dry-run (19.12)", () => {
    const fx = fixture();
    writeFileSync(join(fx.stub, "list.json"), JSON.stringify([{ number: 7 }]));
    const holds = fx.env.ORKIESTRACJA_WSTRZYMANE;
    writeFileSync(holds, "5|inny|19.12 10:00 UTC\n7|NIE PRZYJĘTE: wiszą|19.12 11:00 UTC\n");
    const dry = handoff(fx, ["--dry-run"]);
    expect(dry.status, dry.stderr).toBe(0);
    expect(dry.stdout).toContain("; opis: do aktualizacji (dry-run); wstrzymanie do zdjęcia (dry-run: NIE PRZYJĘTE: wiszą))");
    expect(dry.stderr).toContain("[dry-run] gh api -X PATCH repos/wlasciciel/repo/pulls/7");
    expect(readFileSync(holds, "utf8")).toContain("7|NIE PRZYJĘTE");
    expect(calls(fx).map((x) => x.m)).toEqual(["GET"]);
    const r = handoff(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("; wstrzymanie zdjęte (NIE PRZYJĘTE: wiszą))");
    expect(readFileSync(holds, "utf8")).toBe("5|inny|19.12 10:00 UTC\n");
    expect(git(fx.origin, "rev-parse", "refs/heads/feat/x")).toBe(git(fx.wt, "rev-parse", "HEAD"));
  });

  it("--dry-run merges locally but neither pushes nor opens the PR", () => {
    const fx = fixture();
    mainCommit(fx, "docs/rejestr.txt", "a\nb\n");
    const r = handoff(fx, ["--dry-run"]);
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
    const r = handoff(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain("ponowienie 1 z 4");
    expect(r.stderr).not.toContain("ponowienie 2");
    rmSync(hook);
    const other = tempDir("orkiestracja-inny-");
    git(other, "clone", "-q", "-b", "feat/x", fx.origin, "k");
    identity(join(other, "k"));
    write(join(other, "k", "c.txt"), "c\n");
    git(join(other, "k"), "add", "-A");
    git(join(other, "k"), "commit", "-q", "-m", "inny");
    git(join(other, "k"), "push", "-q", "origin", "feat/x");
    write(join(fx.wt, "d.txt"), "d\n");
    git(fx.wt, "add", "-A");
    git(fx.wt, "commit", "-q", "-m", "d");
    const rej = handoff(fx);
    expect(rej.status).toBe(5);
    expect(rej.stderr).toContain("bez ponowień");
    expect(rej.stderr).not.toContain("ponowienie");
  });

  it("warns about a change in packages/*/src without a changelog entry, and pushes anyway (lesson G-1092)", () => {
    const fx = fixture();
    git(fx.wt, "rm", "-q", "changelog.d/2026-12-19-b.md");
    git(fx.wt, "commit", "-q", "-m", "test: bez wpisu");
    const r = handoff(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain("handoff: UWAGA: zmiana w packages/*/src (1 plik(ów)) bez wpisu w changelog.d/");
    expect(r.stdout.trim()).toMatch(/; changelog: BRAK\)$/);
    expect(git(fx.origin, "rev-parse", "refs/heads/feat/x")).toBe(git(fx.wt, "rev-parse", "HEAD"));
    // --no-changelog: the change is not visible to the player, said aloud in the result and without the warning.
    const q = handoff(fx, ["--no-changelog"]);
    expect(q.status, q.stderr).toBe(0);
    expect(q.stderr).not.toContain("UWAGA");
    expect(q.stdout.trim()).toMatch(/; changelog: pominięty\)$/);
  });

  it("does not warn when the branch changes only tests and tools outside packages/*/src", () => {
    const fx = fixture();
    git(fx.wt, "rm", "-q", "changelog.d/2026-12-19-b.md", "packages/sim/src/b.ts");
    write(join(fx.wt, "packages/sim/test/b.test.ts"), "export {};\n");
    write(join(fx.wt, "packages/sim/src/b.test.ts"), "export {};\n");
    write(join(fx.wt, "tools/x.sh"), "true\n");
    git(fx.wt, "add", "-A");
    git(fx.wt, "commit", "-q", "-m", "test: tylko testy");
    const r = handoff(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).not.toContain("UWAGA");
    expect(r.stdout).not.toContain("changelog");
  });

  it("refuses to run from the worktree it hands off, whose copy of the tools can be old (19.12)", () => {
    const fx = fixture();
    for (const f of ["handoff.sh", "common.sh"]) write(join(fx.wt, "tools/orkiestracja", f), readFileSync(join(HERE, "..", f), "utf8"));
    git(fx.wt, "add", "-A");
    git(fx.wt, "commit", "-q", "-m", "chore: stare narzędzia na gałęzi");
    const before = git(fx.wt, "rev-parse", "HEAD");
    const r = run("bash", [join(fx.wt, "tools/orkiestracja/handoff.sh"), fx.wt, "Tytuł PR-a", fx.body], fx.work, fx.env);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("skrypt pochodzi z oddawanego worktree");
    expect(git(fx.wt, "rev-parse", "HEAD")).toBe(before);
    expect(calls(fx)).toEqual([]);
  });

  it("reads the GitHub repository from origin's URL", () => {
    const fx = fixture();
    for (const url of ["https://github.com/wl/Repo", "git@github.com:wl/Repo.git", "https://github.com/wl/Repo.git"]) {
      git(fx.work, "remote", "set-url", "origin", url);
      const r = run("bash", ["-c", `NAZWA=t; . "${join(HERE, "..", "common.sh")}"; repo_of .`], fx.work, { ORKIESTRACJA_REPO: "" });
      expect(r.stdout.trim(), url).toBe("wl/Repo");
    }
  });
});

const mergePr = (fx: Fx, extra: string[] = []): Run => run("bash", [MERGE_PR, ...extra, "42", fx.wt], fx.work, fx.env);

describe("merge-pr.sh", () => {
  it("squash-merges a green PR with the full head sha and removes the agent's worktree and branch", () => {
    const fx = pushed();
    mainCommit(fx, "docs/rejestr.txt", "a\nb\n");
    git(fx.work, "worktree", "lock", fx.wt);
    const r = mergePr(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout.trim()).toBe(`merge-pr: PR #42 scalony squash, sha ${"f".repeat(40)} (head ${fx.head}); CI 2 zielonych; worktree usunięte: 1; gałęzie: feat/x`);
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
    const r = mergePr(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("gałęzie: feat/x worktree-wt-x");
    expect(run("git", ["rev-parse", "-q", "--verify", "refs/heads/worktree-wt-x"], fx.work).status).not.toBe(0);
    expect(run("git", ["rev-parse", "-q", "--verify", "refs/heads/worktree-inna"], fx.work).status).toBe(0);
  });

  it.each([
    ["a commit not pushed", (fx: Fx) => { write(join(fx.wt, "poprawka.txt"), "po uwagach\n"); git(fx.wt, "add", "-A"); git(fx.wt, "commit", "-q", "-m", "fix: po uwagach"); }],
    ["a tracked file changed", (fx: Fx) => { write(join(fx.wt, "wspolny.txt"), "w toku\n"); }],
    ["a file not tracked", (fx: Fx) => { write(join(fx.wt, "nowy.txt"), "w toku\n"); }],
  ])("keeps the worktree on the PR's own branch, and the branch, with %s (G-1913)", (_name, change) => {
    const fx = pushed();
    git(fx.work, "branch", "worktree-wt-x", "origin/main");
    change(fx);
    const head = git(fx.wt, "rev-parse", "HEAD");
    const status = git(fx.wt, "status", "--porcelain");
    const r = mergePr(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(true);
    expect(r.stdout).toContain("worktree usunięte: 0; gałęzie: brak");
    expect(r.stderr).toMatch(/merge-pr: uwaga: zostawiam .* \(gałąź feat\/x PR-a #42: ma commity bez pushu albo zmiany/);
    expect(git(fx.wt, "rev-parse", "HEAD")).toBe(head);
    expect(git(fx.wt, "status", "--porcelain")).toBe(status);
    expect(git(fx.work, "rev-parse", "refs/heads/feat/x")).toBe(head);
  });

  it("keeps the PR's local branch and the harness branch that hold commits outside the merged head (G-1913)", () => {
    const fx = pushed();
    const extra = git(fx.work, "commit-tree", "-p", fx.head, "-m", "fix: bez pushu", `${fx.head}^{tree}`);
    git(fx.wt, "checkout", "-q", "--detach");
    git(fx.work, "branch", "-f", "feat/x", extra);
    git(fx.work, "branch", "worktree-wt-x", extra);
    const r = mergePr(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("worktree usunięte: 1; gałęzie: brak");
    for (const b of ["feat/x", "worktree-wt-x"]) {
      expect(r.stderr).toContain(`zostawiam gałąź ${b} (commity spoza scalonego head PR-a #42)`);
      expect(git(fx.work, "rev-parse", `refs/heads/${b}`)).toBe(extra);
    }
  });

  it.each([
    ["a failed check", { check_runs: [...green.check_runs, { name: "lint", status: "completed", conclusion: "failure" }] }, "lint: completed failure"],
    ["a running check", { check_runs: [...green.check_runs, { name: "e2e (2)", status: "in_progress", conclusion: null }] }, "e2e (2): in_progress brak"],
    ["a neutral check", { check_runs: [{ name: "x", status: "completed", conclusion: "neutral" }] }, "x: completed neutral"],
    ["no checks", { check_runs: [] }, "brak check-runs"],
  ])("stops on %s without merging", (_name, checks, line) => {
    const fx = pushed(checks);
    const r = mergePr(fx);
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
    const r = mergePr({ ...fx, head } as Fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).not.toContain("main ruszył");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(true);
  });

  /** The agent's PR (fixture: adds packages/sim/src/b.ts) with one more file of its own, pushed and green. */
  const pushedWith = (file: string, text: string): Fx & { head: string } => {
    const fx = fixture();
    write(join(fx.wt, file), text);
    git(fx.wt, "add", "-A");
    git(fx.wt, "commit", "-q", "-m", "feat: plik");
    git(fx.wt, "push", "-q", "-u", "origin", "HEAD:feat/x");
    const head = git(fx.wt, "rev-parse", "HEAD");
    writeFileSync(join(fx.stub, "pr.json"), JSON.stringify({ state: "open", merged: false, head: { sha: head, ref: "feat/x" }, base: { ref: "main" } }));
    writeFileSync(join(fx.stub, "checks.json"), JSON.stringify(green));
    return { ...fx, head };
  };

  it("merges a green PR of sim when main moved only other files in sim since its merge base (19.12)", () => {
    const fx = pushed();
    mainCommit(fx, "packages/sim/src/a.ts", "export const a = 3;\n");
    mainCommit(fx, "packages/app/public/map/index.json", "{}\n");
    const r = mergePr(fx);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).not.toContain("main ruszył");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(true);
  });

  it("stops when main changed a file the PR also changes", () => {
    const fx = pushed();
    mainCommit(fx, "packages/sim/src/b.ts", "export const b = 5;\n");
    mainCommit(fx, "packages/sim/src/a.ts", "export const a = 3;\n");
    const r = mergePr(fx);
    expect(r.status).toBe(4);
    expect(r.stderr).toContain("main ruszył we wspólnych albo wrażliwych plikach");
    expect(r.stderr).toContain("  packages/sim/src/b.ts");
    expect(r.stderr).not.toContain("packages/sim/src/a.ts");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(false);
  });

  it.each([
    ["the golden hash, the PR changing sim", "packages/sim/test/determinism.test.ts"],
    ["a core contract", "packages/core/src/events/zdarzenie.ts"],
  ])("stops when main changed %s", (_name, file) => {
    const fx = pushed();
    mainCommit(fx, file, "zmiana\n");
    const r = mergePr(fx);
    expect(r.status).toBe(4);
    expect(r.stderr).toContain(`  ${file}`);
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(false);
  });

  it("stops on main's new map files only when the PR changes map files too", () => {
    const fx = pushedWith("packages/app/public/map/0_0.props.json", "[1]\n");
    mainCommit(fx, "packages/app/public/map/index.json", "{}\n");
    const r = mergePr(fx);
    expect(r.status).toBe(4);
    expect(r.stderr).toContain("  packages/app/public/map/index.json");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(false);
  });

  it("stops when the PR's head is not the pushed branch", () => {
    const fx = pushed();
    const other = git(fx.work, "rev-parse", "origin/main");
    writeFileSync(join(fx.stub, "pr.json"), JSON.stringify({ state: "open", merged: false, head: { sha: other, ref: "feat/x" }, base: { ref: "main" } }));
    writeFileSync(join(fx.stub, "checks.json"), JSON.stringify(green));
    const r = mergePr(fx);
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("to nie head PR-a");
    expect(calls(fx).some((x) => x.m === "PUT")).toBe(false);
  });

  it("refuses a held PR with code 10 before reading it, also with --dry-run (19.12)", () => {
    const fx = pushed();
    writeFileSync(fx.env.ORKIESTRACJA_WSTRZYMANE, "42|NIE PRZYJĘTE: niedopałki wiszą|19.12 21:00 UTC\n");
    for (const extra of [[], ["--dry-run"]]) {
      const r = mergePr(fx, extra);
      expect(r.status).toBe(10);
      expect(r.stderr).toContain("merge-pr: PR #42 wstrzymany: NIE PRZYJĘTE: niedopałki wiszą (od 19.12 21:00 UTC;");
    }
    expect(calls(fx)).toEqual([]);
    expect(existsSync(fx.wt)).toBe(true);
    writeFileSync(fx.env.ORKIESTRACJA_WSTRZYMANE, "420|inny|19.12 21:00 UTC\n");
    expect(mergePr(fx, ["--dry-run"]).status).toBe(0);
  });

  it("stops on a PR that is not open", () => {
    const fx = pushed();
    writeFileSync(join(fx.stub, "pr.json"), JSON.stringify({ state: "closed", merged: true, head: { sha: fx.head, ref: "feat/x" }, base: { ref: "main" } }));
    const r = mergePr(fx);
    expect(r.status).toBe(2);
    expect(calls(fx)).toHaveLength(1);
  });

  it("--dry-run checks everything but neither merges nor removes anything", () => {
    const fx = pushed();
    const r = mergePr(fx, ["--dry-run"]);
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
    const r = run("bash", [MERGE_PR, "42", fx.work], fx.work, fx.env);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain("pomijam bieżący albo główny worktree");
    expect(existsSync(fx.work)).toBe(true);
  });

  it("leaves the worktree of another agent alone, its branch neither the PR nor in its head (13.12)", () => {
    const fx = pushed();
    const other = join(fx.root, "wt-inny");
    git(fx.work, "worktree", "add", "-q", "-b", "feat/inny", other, "origin/main");
    write(join(other, "c.txt"), "c\n");
    git(other, "add", "-A");
    git(other, "commit", "-q", "-m", "feat: c");
    const r = run("bash", [MERGE_PR, "42", other], fx.work, fx.env);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain(`pomijam ${realpathSync(other)} (gałąź feat/inny: nie należy do PR-a #42 albo ma zmiany)`);
    expect(r.stdout).toContain("worktree usunięte: 0;");
    expect(existsSync(other)).toBe(true);
    expect(git(fx.work, "rev-parse", "--verify", "refs/heads/feat/inny")).not.toBe("");
  });
});
