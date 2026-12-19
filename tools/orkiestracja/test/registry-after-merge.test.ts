import { chmodSync, existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { calls, git, HERE, run, write, type Run } from "./pomoc.ts";
import { cleanup, type Fx, green, pushed, STOPKA } from "./repo.ts";

/**
 * `registry-commit.sh` and `after-merge.sh` (ADR-0122 P23, P24) on the throwaway repositories of `repo.ts`: a
 * registry worktree on its own branch beside the agent's, `gh` replaced by the stub. The index restored from
 * HEAD, the next free glitch number from both registers, a push failing once and rejected; after a merge the
 * glitches archived, and the open PRs of the map listed (or refreshed) only when the merged PR touched packages/;
 * the glitches taken from the PR's title and first section, the merged PR gone from every map, the night log and
 * the board's write plan, each step skipped with a note when its script is missing.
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

  it("retries a push that failed; a rejected one pulls with --no-rebase once and pushes, a conflict undoes the pull", () => {
    const fx = registry();
    const hook = join(fx.work, ".git", "hooks", "pre-push");
    write(hook, `#!/bin/sh\n[ -e "${fx.root}/raz" ] && exit 0\ntouch "${fx.root}/raz"\necho "fatal: Connection reset" >&2\nexit 1\n`);
    chmodSync(hook, 0o755);
    archive(fx, "G-1459");
    const r = commit(fx, ["a"]);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stderr).toContain("ponowienie 1 z 4");
    expect(r.stderr).not.toContain("ponowienie 2");
    const other = (file: string, text: string): void => {
      git(fx.seed, "fetch", "-q", "origin", "rejestr-1");
      git(fx.seed, "checkout", "-q", "-B", "r", "origin/rejestr-1");
      write(join(fx.seed, file), text);
      git(fx.seed, "add", "-A");
      git(fx.seed, "commit", "-q", "-m", "inny");
      git(fx.seed, "push", "-q", "origin", "HEAD:rejestr-1");
    };
    other("docs/inny.md", "x\n");
    archive(fx, "G-1460");
    const pulled = commit(fx, ["b"]);
    expect(pulled.status, pulled.stderr).toBe(0);
    expect(pulled.stderr).toContain("git pull --no-rebase origin rejestr-1 i ponowienie");
    const head = git(fx.reg, "rev-parse", "HEAD");
    expect(pulled.stdout).toBe(`${head} G-1471\n`);
    expect(git(fx.reg, "log", "-1", "--format=%B")).toBe(`chore: scalenie origin/rejestr-1 do rejestr-1\n\n${STOPKA}`);
    expect(git(fx.origin, "rev-parse", "refs/heads/rejestr-1")).toBe(head);
    other("docs/glitches-archiwum.md", "G-1470 inny\n");
    write(join(fx.reg, "docs/glitches-archiwum.md"), "G-1470 nasz\n");
    const bad = commit(fx, ["c"]);
    expect(bad.status).toBe(5);
    expect(bad.stderr).toContain("z konfliktem, scalenie cofnięte");
    expect(run("git", ["rev-parse", "-q", "--verify", "MERGE_HEAD"], fx.reg).status).not.toBe(0);
    expect(git(fx.reg, "log", "-1", "--format=%s")).toBe("docs(rejestr): c");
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

/** Fake `night.sh` (mode on while $NIGHT_STATE holds the marker, `--log` appends) and `refresh-board.py plan`. */
const NIGHT = `#!/usr/bin/env bash
set -euo pipefail
on() { grep -qF '<!-- TRYB-NOCNY -->' "$NIGHT_STATE"; }
case "$1" in
  --status) if on; then echo "night: włączony"; echo "## TRYB NOCNY"; else echo "night: wyłączony"; fi ;;
  --log) on || exit 1; echo "- $2" >>"$NIGHT_LOG" ;;
esac
`;
const BOARD = `import json, os
st = os.environ['BOARD_STATE']
os.makedirs(os.path.join(st, 'out'), exist_ok=True)
json.dump({'changed': {}}, open(os.path.join(st, 'plan.json'), 'w'))
print('2 zapisów w 1 batch(ach); po każdym udanym: confirm')
print('--- batch 1')
print(json.dumps([{'op': 'set', 'doc_id': 'g07'}, {'op': 'set', 'doc_id': 'meta'}]))
`;

describe("after-merge.sh: glitches from the PR, several maps, night log, board", () => {
  /** PR #42 naming G-1460 and G-99 in the title, G-1459 in its first section and G-1458 only below it. */
  const titled = (fx: Rx): void => {
    write(join(fx.reg, "docs/glitches.md"), "### G-1458 c\n### G-1459 a\n### G-1460 b\n");
    const pr = JSON.parse(readFileSync(join(fx.stub, "pr.json"), "utf8")) as object;
    writeFileSync(join(fx.stub, "pr.json"), JSON.stringify({ ...pr, title: "fix: coś (G-1460, G-99)", body: "Zamyka G-1459 i G-1460.\n\n## Dowód\nG-1458" }));
  };

  it("archives the PR's glitches found in the registry, drops the PR from every map and lists both maps' PRs", () => {
    const fx = registry();
    titled(fx);
    github(fx, [[42, "ten"], [50, "Pięćdziesiąt"], [51, "Pięćdziesiąt jeden"]], ["packages/sim/src/b.ts"]);
    const [m1, m2] = [join(fx.root, "m1.txt"), join(fx.root, "m2.txt")];
    writeFileSync(m1, "42|wt-x|o.md\n50|/abs/a|/abs/a.md\n");
    writeFileSync(m2, "# PR|worktree|opis\n 42 | x | y\n51|/abs/b|/abs/b.md\n50|/abs/dup|/abs/dup.md\n");
    const r = after(fx, ["--registry", fx.reg, "--map", m1, "--map", m2, "--board", "42", fx.wt]);
    expect(r.status, r.stderr).toBe(0);
    const regHead = git(fx.reg, "rev-parse", "HEAD");
    expect(r.stdout.trimEnd().split("\n")).toEqual([
      expect.stringMatching(/^merge-pr: PR #42 scalony squash.*; mapy: #42 usunięty z m1\.txt m2\.txt$/),
      `after-merge: rejestr G-1460 G-1459 (z PR-a; nie ma w docs/glitches.md: G-99): ${regHead} G-1471`,
      "after-merge: PR #42 dotykał packages/; main do 2 otwartych PR-ów z map (2) (komendy)",
      "  #50: pnpm handoff /abs/a 'Pięćdziesiąt' /abs/a.md",
      "  #51: pnpm handoff /abs/b 'Pięćdziesiąt jeden' /abs/b.md",
      `after-merge: tablica: pominięto (brak ${realpathSync(fx.reg)}/tools/orkiestracja/refresh-board.py)`,
    ]);
    expect(r.stderr).toContain("after-merge: noc: pominięto (brak ");
    expect(readFileSync(m1, "utf8")).toBe("50|/abs/a|/abs/a.md\n");
    expect(readFileSync(m2, "utf8")).toBe("# PR|worktree|opis\n51|/abs/b|/abs/b.md\n50|/abs/dup|/abs/dup.md\n");
    expect(readFileSync(join(fx.reg, "docs/glitches-archiwum.md"), "utf8")).toBe("G-1470 stary\nG-1460 naprawione (#42)\nG-1459 naprawione (#42)\n");
  });

  it("explicit G-NNN win over the PR's, --no-auto-g reads nothing, and a failed step names the steps left", () => {
    const fx = registry();
    titled(fx);
    github(fx, [], ["docs/a.md"]);
    const own = after(fx, ["--registry", fx.reg, "42", "G-1458"]);
    expect(own.status, own.stderr).toBe(0);
    expect(own.stdout.split("\n")[1]).toMatch(/^after-merge: rejestr G-1458: [0-9a-f]{40} G-1471$/);
    expect(calls(fx).filter((c) => c.ep === "repos/wlasciciel/repo/pulls/42")).toHaveLength(1);
    // The stub keeps PR #42 open, so the same fixture merges it again.
    writeFileSync(join(fx.stub, "files.fail"), "");
    const off = after(fx, ["--registry", fx.reg, "--no-auto-g", "42"]);
    expect(off.status).toBe(6);
    expect(off.stdout.trimEnd().split("\n")).toEqual([expect.stringMatching(/^merge-pr: PR #42 scalony/)]);
    expect(off.stderr).toContain("after-merge: zostało: odświeżenie main\n");
    expect(calls(fx).filter((c) => c.ep === "repos/wlasciciel/repo/pulls/42")).toHaveLength(2);
  });

  it("logs the merge in the night log and writes the board's batch; --dry-run changes no map, log or board state", () => {
    const fx = registry();
    titled(fx);
    github(fx, [], ["docs/a.md"]);
    write(join(fx.reg, "tools/orkiestracja/night.sh"), NIGHT);
    write(join(fx.reg, "tools/orkiestracja/refresh-board.py"), BOARD);
    const [state, log, board, outDir] = ["stan.md", "noc.md", "tablica", "wynik"].map((x) => join(fx.root, x));
    writeFileSync(state, "# Stan\n<!-- TRYB-NOCNY -->\n");
    writeFileSync(log, "# Dziennik nocy\n");
    write(join(board, "sent.json"), "{}");
    write(join(outDir, ".keep"), "");
    const map = join(fx.root, "m.txt");
    writeFileSync(map, "42|wt-x|o.md\n");
    const env = { ...fx.env, NIGHT_STATE: state, NIGHT_LOG: log, BOARD_STATE: board };
    const go = (args: string[]): Run => run("bash", [AFTER, "--registry", fx.reg, "--map", map, "--board", ...args, "42"], fx.work, env);
    const dry = go(["--dry-run"]);
    expect(dry.status, dry.stderr).toBe(0);
    const d = dry.stdout.trimEnd().split("\n");
    expect(d[0]).toMatch(/; \[dry-run\] mapy: #42 do usunięcia z m\.txt$/);
    expect(d[1]).toMatch(/^after-merge: \[dry-run\] w .*: rej\.py g-archive G-1460 G-1459 42 \(z PR-a; nie ma w docs\/glitches\.md: G-99\), registry-commit$/);
    expect(d[2]).toBe("after-merge: [dry-run] noc: night.sh --log 'Scalone #42 (G-1460, G-1459)'");
    expect(d[4]).toMatch(new RegExp(`^after-merge: \\[dry-run\\] tablica: 2 zapisów w 1 batch\\(ach\\): \\S+/board-batch-1\\.json \\(kopia stanu; ${board} nietknięty\\)`));
    expect(readFileSync(map, "utf8")).toBe("42|wt-x|o.md\n");
    expect(readFileSync(log, "utf8")).toBe("# Dziennik nocy\n");
    expect(readdirSync(board)).toEqual(["sent.json"]);
    expect(readFileSync(join(fx.reg, "docs/glitches-archiwum.md"), "utf8")).toBe("G-1470 stary\n");
    const r = go(["--out", outDir]);
    expect(r.status, r.stderr).toBe(0);
    const lines = r.stdout.trimEnd().split("\n");
    expect(lines[2]).toBe("after-merge: noc: dopisano „Scalone #42 (G-1460, G-1459)”");
    expect(lines[4]).toBe(`after-merge: tablica: 2 zapisów w 1 batch(ach): ${realpathSync(outDir)}/board-batch-1.json; po każdym udanym: refresh-board.py confirm`);
    expect(JSON.parse(readFileSync(join(outDir, "board-batch-1.json"), "utf8"))).toEqual([{ op: "set", doc_id: "g07" }, { op: "set", doc_id: "meta" }]);
    expect(existsSync(join(board, "plan.json"))).toBe(true);
    expect(readFileSync(log, "utf8")).toBe("# Dziennik nocy\n- Scalone #42 (G-1460, G-1459)\n");
    expect(readFileSync(map, "utf8")).toBe("");
  });
});
