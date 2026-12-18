import { chmodSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { calls, git, HERE, run, write, type Run } from "./pomoc.ts";
import { cleanup, type Fx, green, pushed, STOPKA } from "./repo.ts";

/**
 * `registry-commit.sh` and `after-merge.sh` (ADR-0122 P23, P24) on the throwaway repositories of `repo.ts`: a
 * registry worktree on its own branch beside the agent's, `gh` replaced by the stub. The index restored from
 * HEAD, the next free glitch number from both registers, a push failing once and rejected; after a merge the
 * glitches archived, and the open PRs of the map listed (or refreshed) only when the merged PR touched packages/.
 */

const REGISTRY = join(HERE, "..", "registry-commit.sh");
const AFTER = join(HERE, "..", "after-merge.sh");

afterEach(cleanup);

type Rx = Fx & { head: string; reg: string };

/** A pushed PR #42 and the registry worktree `reg` on `rejestr-1` with glitches up to G-1460 and G-1470 archived. */
function registry(checks: object = green): Rx {
  const fx = pushed(checks);
  const reg = join(fx.root, "reg");
  git(fx.work, "worktree", "add", "-q", "-b", "rejestr-1", reg, "origin/main");
  write(join(reg, "docs/glitches.md"), "G-1459 a\nG-1460 b (zob. G-99)\n");
  write(join(reg, "docs/glitches-archiwum.md"), "G-1470 stary\n");
  git(reg, "add", "-A");
  git(reg, "commit", "-q", "-m", "docs: rejestr");
  git(reg, "push", "-q", "-u", "origin", "HEAD:rejestr-1");
  return { ...fx, reg };
}

const archive = (fx: Rx, g: string): void => {
  const r = run("python3", ["-I", "tools/rejestry/rej.py", "g-archive", g, "42"], fx.reg);
  expect(r.status, r.stderr).toBe(0);
};

const commit = (fx: Rx, args: string[], env: Record<string, string> = {}): Run => run("bash", [REGISTRY, ...args], fx.reg, { ...fx.env, ...env });

describe("registry-commit.sh", () => {
  it("commits the registers with the footer and the index from HEAD, pushes, prints the sha and the next free G", () => {
    const fx = registry();
    archive(fx, "G-1460");
    expect(readFileSync(join(fx.reg, "docs/rejestry-indeks.md"), "utf8")).not.toBe("indeks: 1\n");
    const stan = join(fx.root, "stan.md");
    writeFileSync(stan, "Rejestr. Następny wolny G-1400.\nDziennik: Następny wolny G-1401.\nReszta.\n");
    const r = commit(fx, ["--stan", stan, "archiwum G-1460 po #42"]);
    expect(r.status, r.stderr).toBe(0);
    const head = git(fx.reg, "rev-parse", "HEAD");
    expect(r.stdout).toBe(`${head} G-1471\n`);
    expect(git(fx.reg, "log", "-1", "--format=%B")).toBe(`docs(rejestr): archiwum G-1460 po #42\n\n${STOPKA}`);
    expect(git(fx.reg, "show", "--name-only", "--format=", "HEAD")).toBe("docs/glitches-archiwum.md");
    expect(readFileSync(join(fx.reg, "docs/rejestry-indeks.md"), "utf8")).toBe("indeks: 1\n");
    expect(git(fx.reg, "status", "--porcelain")).toBe("");
    expect(git(fx.origin, "rev-parse", "refs/heads/rejestr-1")).toBe(head);
    expect(readFileSync(stan, "utf8")).toBe("Rejestr. Następny wolny G-1471.\nDziennik: Następny wolny G-1471.\nReszta.\n");
  });

  it("without changes makes no commit but still pushes; refuses without footer, description or branch", () => {
    const fx = registry();
    const before = git(fx.reg, "rev-parse", "HEAD");
    write(join(fx.reg, "docs/rejestry-indeks.md"), "indeks: 9\n");
    const r = commit(fx, ["nic"]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toBe(`${before} G-1471\n`);
    expect(git(fx.reg, "status", "--porcelain")).toBe("");
    expect(commit(fx, ["opis"], { ORKIESTRACJA_STOPKA: "" }).stderr).toContain("brak stopki");
    expect(commit(fx, []).status).toBe(2);
    expect(commit(fx, [" "]).status).toBe(2);
    git(fx.reg, "checkout", "-q", "--detach");
    expect(commit(fx, ["opis"]).stderr).toContain("nie stoi na gałęzi rejestru");
  });

  it("takes the footer from a file; --dry-run commits but only prints the push", () => {
    const fx = registry();
    archive(fx, "G-1459");
    const f = join(fx.root, "stopka.txt");
    writeFileSync(f, `${STOPKA}\n`);
    const before = git(fx.origin, "rev-parse", "refs/heads/rejestr-1");
    const r = commit(fx, ["--dry-run", "--stopka", f, "archiwum G-1459"], { ORKIESTRACJA_STOPKA: "" });
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain("[dry-run] git push");
    expect(git(fx.reg, "log", "-1", "--format=%B")).toBe(`docs(rejestr): archiwum G-1459\n\n${STOPKA}`);
    expect(git(fx.origin, "rev-parse", "refs/heads/rejestr-1")).toBe(before);
  });

  it("retries a push that failed, and does not retry a rejected one", () => {
    const fx = registry();
    const hook = join(fx.work, ".git", "hooks", "pre-push");
    write(hook, `#!/bin/sh\n[ -e "${fx.root}/raz" ] && exit 0\ntouch "${fx.root}/raz"\necho "fatal: Connection reset" >&2\nexit 1\n`);
    chmodSync(hook, 0o755);
    archive(fx, "G-1459");
    const r = commit(fx, ["a"]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain("ponowienie 1 z 4");
    expect(r.stderr).not.toContain("ponowienie 2");
    git(fx.seed, "fetch", "-q", "origin", "rejestr-1");
    git(fx.seed, "checkout", "-q", "-b", "r", "origin/rejestr-1");
    write(join(fx.seed, "docs/inny.md"), "x\n");
    git(fx.seed, "add", "-A");
    git(fx.seed, "commit", "-q", "-m", "inny");
    git(fx.seed, "push", "-q", "origin", "HEAD:rejestr-1");
    archive(fx, "G-1460");
    const rej = commit(fx, ["b"]);
    expect(rej.status).toBe(5);
    expect(rej.stderr).toContain("bez ponowień");
    expect(rej.stderr).not.toContain("ponowienie");
  });
});

const after = (fx: Rx, args: string[]): Run => run("bash", [AFTER, ...args], fx.work, fx.env);

/** The stub's open PRs (#42 merged now, but GitHub lists it until the merge) and the merged PR's files. */
const github = (fx: Rx, open: Array<[number, string]>, files: string[]): void => {
  writeFileSync(join(fx.stub, "open.json"), JSON.stringify(open.map(([number, title]) => ({ number, title }))));
  writeFileSync(join(fx.stub, "files.json"), JSON.stringify(files.map((filename) => ({ filename }))));
};

describe("after-merge.sh", () => {
  it("merges, archives the PR's glitches in the registry and lists the map's open PRs with a handoff command", () => {
    const fx = registry();
    github(fx, [[42, "ten"], [50, "Etap 2: „dół”"], [51, "Inny"]], ["docs/a.md", "packages/sim/src/b.ts"]);
    const map = join(fx.root, "mapa.txt");
    writeFileSync(map, "# PR|worktree|opis\n50|agent-a|opis-50.md\n51 | /abs/wt | /abs/opis.md\n42|wt-x|o.md\n60|agent-c|c.md\n");
    const f = join(fx.root, "stopka.txt");
    writeFileSync(f, STOPKA);
    const r = after(fx, ["--registry", fx.reg, "--map", map, "--stopka", f, "42", fx.wt, "G-1460", "G-1459"]);
    expect(r.status, r.stderr).toBe(0);
    const lines = r.stdout.trimEnd().split("\n");
    const regHead = git(fx.reg, "rev-parse", "HEAD");
    const work = realpathSync(fx.work);
    expect(lines).toEqual([
      expect.stringMatching(/^merge-pr: PR #42 scalony squash/),
      `after-merge: rejestr G-1460 G-1459: ${regHead} G-1471`,
      "after-merge: PR #42 dotykał packages/; main do 2 otwartych PR-ów z mapy (komendy)",
      `  #50: pnpm handoff --stopka ${f} ${work}/.claude/worktrees/agent-a 'Etap 2: „dół”' ${fx.root}/opis-50.md`,
      `  #51: pnpm handoff --stopka ${f} /abs/wt Inny /abs/opis.md`,
    ]);
    expect(readFileSync(join(fx.reg, "docs/glitches-archiwum.md"), "utf8")).toBe("G-1470 stary\nG-1460 naprawione (#42)\nG-1459 naprawione (#42)\n");
    expect(git(fx.reg, "log", "-1", "--format=%s")).toBe("docs(rejestr): archiwum G-1460 G-1459 po #42");
    expect(git(fx.origin, "rev-parse", "refs/heads/rejestr-1")).toBe(regHead);
    expect(calls(fx).map((x) => `${x.m} ${x.ep}`).slice(2)).toEqual([
      "PUT repos/wlasciciel/repo/pulls/42/merge",
      "GET repos/wlasciciel/repo/pulls/42/files?per_page=100&page=1",
      "GET repos/wlasciciel/repo/pulls?state=open&per_page=100",
    ]);
  });

  it("needs no refresh after a PR without packages/; refuses G-NNN without a registry before merging", () => {
    const fx = registry();
    github(fx, [[50, "x"]], ["docs/a.md", "tools/x.sh"]);
    const bad = after(fx, ["42", "G-1460"]);
    expect(bad.status).toBe(2);
    expect(bad.stderr).toContain("bez --registry");
    expect(calls(fx)).toEqual([]);
    const map = join(fx.root, "mapa.txt");
    writeFileSync(map, "50|agent-a|o.md\n");
    const r = after(fx, ["--map", map, "42"]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout.trimEnd().split("\n")[1]).toBe("after-merge: PR #42 nie dotykał packages/, main do innych PR-ów niepotrzebny");
    expect(calls(fx).some((x) => x.ep.includes("state=open"))).toBe(false);
  });

  it("stops with merge-pr's code when CI is red, touching neither the registry nor other PRs", () => {
    const fx = registry({ check_runs: [{ name: "unit", status: "completed", conclusion: "failure" }] });
    const r = after(fx, ["--registry", fx.reg, "42", "G-1460"]);
    expect(r.status).toBe(3);
    expect(r.stdout).toBe("");
    expect(readFileSync(join(fx.reg, "docs/glitches-archiwum.md"), "utf8")).toBe("G-1470 stary\n");
  });

  it("--refresh hands each open PR of the map off, and reports one that fails with code 8", () => {
    const fx = registry();
    const wt2 = join(fx.root, "wt-y");
    git(fx.work, "worktree", "add", "-q", "-b", "feat/y", wt2, "origin/main");
    write(join(wt2, "y.txt"), "y\n");
    git(wt2, "add", "-A");
    git(wt2, "commit", "-q", "-m", "feat: y");
    github(fx, [[50, "Y"], [51, "Brak"]], ["packages/sim/src/b.ts"]);
    writeFileSync(join(fx.stub, "list.json"), JSON.stringify([{ number: 50 }]));
    const map = join(fx.root, "mapa.txt");
    writeFileSync(map, `50|${wt2}|${fx.body}\n51|${join(fx.root, "brak")}|${fx.body}`);
    const r = after(fx, ["--refresh", "--map", map, "42", fx.wt]);
    expect(r.status).toBe(8);
    const lines = r.stdout.trimEnd().split("\n");
    expect(lines[1]).toBe("after-merge: PR #42 dotykał packages/; main do 2 otwartych PR-ów z mapy (odświeżam)");
    expect(lines[2]).toBe(`  #50: handoff: PR #50 sha ${git(wt2, "rev-parse", "HEAD")} gałąź feat/y (PR istniejący; scalenie main: nie trzeba; indeks: bez zmian)`);
    expect(lines[3]).toMatch(/^ {2}#51: BŁĄD kod 2: handoff: brak worktree /);
    expect(git(fx.origin, "rev-parse", "refs/heads/feat/y")).toBe(git(wt2, "rev-parse", "HEAD"));
  });

  it("keeps the output to 10 lines however many PRs the map holds", () => {
    const fx = registry();
    const open: Array<[number, string]> = Array.from({ length: 12 }, (_, i) => [100 + i, `PR ${i}`]);
    github(fx, open, ["packages/app/src/x.ts"]);
    const map = join(fx.root, "mapa.txt");
    writeFileSync(map, open.map(([n]) => `${n}|agent-${n}|o-${n}.md`).join("\n"));
    const r = after(fx, ["--map", map, "42"]);
    expect(r.status, r.stderr).toBe(0);
    const lines = r.stdout.trimEnd().split("\n");
    expect(lines).toHaveLength(10);
    expect(lines[2]).toMatch(/^ {2}#100: pnpm handoff /);
    expect(lines[9]).toBe(`  … i jeszcze 5 (pełna lista: ${map})`);
  });

  it("answers --help without touching anything", () => {
    const fx = registry();
    for (const s of [AFTER, REGISTRY]) {
      const h = run("bash", [s, "--help"], fx.work, fx.env);
      expect(h.status).toBe(0);
      expect(h.stdout).toMatch(/Użycie: pnpm (after-merge|registry-commit) /);
    }
    expect(calls(fx)).toEqual([]);
  });
});
