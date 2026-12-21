import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { atrapa, git, write } from "./pomoc.ts";

/** The throwaway repositories of the tests of `handoff`, `merge-pr`, `registry-commit` and `after-merge`. */

export const STOPKA = "Co-Authored-By: Testowy <test@example.com>\nClaude-Session: https://example.com/sesja";

const dirs: string[] = [];
/**
 * `afterEach(cleanup)` in each test file: the repositories go right after their test (all at once in afterAll took
 * past the hook's 10 s on a loaded machine). Not registered here: a worker without isolation evaluates this module once.
 */
export const cleanup = (): void => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
};

/** A fresh temporary directory, removed by `cleanup`. */
export const tempDir = (prefix: string): string => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(d);
  return d;
};

/**
 * Fake `rej.py`: `index` writes the number of lines of the registers; `g-archive G PR` appends a line to the
 * glitch archive and, like every write of the real one, recounts the index.
 */
const REJ = `import os, sys
if sys.argv[1:2] == ['g-archive']:
    open('docs/glitches-archiwum.md', 'a').write('%s naprawione (#%s)\\n' % (sys.argv[2], sys.argv[3]))
regs = ('docs/rejestr.txt', 'docs/rejestr2.txt', 'docs/glitches.md', 'docs/glitches-archiwum.md')
lines = [l for f in regs if os.path.exists(f) for l in open(f).read().splitlines()]
open('docs/rejestry-indeks.md', 'w').write('indeks: %d\\n' % len(lines))
`;

export interface Fx {
  root: string;
  origin: string;
  seed: string;
  work: string;
  wt: string;
  stub: string;
  env: Record<string, string>;
  body: string;
}

export const identity = (cwd: string): void => {
  git(cwd, "config", "user.name", "Test");
  git(cwd, "config", "user.email", "test@example.com");
};

/** Origin with main, the orchestrator's clone `work`, an agent's worktree `wt-x` on `feat/x` with one commit. */
export function fixture(): Fx {
  const root = tempDir("orkiestracja-test-");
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
  // The change in src brings its changelog entry (handoff warns without one, lesson G-1092).
  write(join(wt, "changelog.d/2026-12-19-b.md"), "Wartość b w symulacji (G-1).\n");
  git(wt, "add", "-A");
  git(wt, "commit", "-q", "-m", "feat: b");
  atrapa(stub);
  writeFileSync(join(stub, "create.json"), JSON.stringify({ number: 42 }));
  writeFileSync(join(stub, "merge.json"), JSON.stringify({ sha: "f".repeat(40), merged: true }));
  const body = join(root, "opis.md");
  writeFileSync(body, "Opis PR-a.\n");
  const env = {
    // The locale of the CI runner (C.UTF-8): awk differs there (gawk rejects byte ranges in UTF-8, mawk does not).
    LC_ALL: "C.UTF-8",
    PATH: `${join(stub, "bin")}:${process.env.PATH ?? ""}`,
    GH_STUB: stub,
    ORKIESTRACJA_REPO: "wlasciciel/repo",
    ORKIESTRACJA_PRZERWA: "0",
    ORKIESTRACJA_STOPKA: STOPKA,
    // The orchestrator's state outside the repository (night, board, state file): never the real one under /root/.claude.
    NIGHT_STATE: join(root, "noc-stan.md"),
    NIGHT_LOG: join(root, "noc-dziennik.md"),
    BOARD_STATE: join(root, "tablica"),
    ORKIESTRACJA_STAN: join(root, "stan-orkiestratora.md"),
    ORKIESTRACJA_DZIENNIK: join(root, "stan-dziennik.md"),
    ORKIESTRACJA_WSTRZYMANE: join(root, "wstrzymane-pr.txt"),
  };
  return { root, origin, seed, work, wt, stub, env, body };
}

/** A commit on origin's main from the seed clone. */
export const mainCommit = (fx: Fx, file: string, text: string): void => {
  write(join(fx.seed, file), text);
  git(fx.seed, "add", "-A");
  git(fx.seed, "commit", "-q", "-m", `main: ${file}`);
  git(fx.seed, "push", "-q", "origin", "main");
};

export const green = { check_runs: [{ name: "unit", status: "completed", conclusion: "success" }, { name: "e2e", status: "completed", conclusion: "skipped" }] };

/** The agent's branch pushed and a PR on its head, CI as given. */
export function pushed(checks: object = green): Fx & { head: string } {
  const fx = fixture();
  git(fx.wt, "push", "-q", "-u", "origin", "HEAD:feat/x");
  const head = git(fx.wt, "rev-parse", "HEAD");
  writeFileSync(join(fx.stub, "pr.json"), JSON.stringify({ state: "open", merged: false, head: { sha: head, ref: "feat/x" }, base: { ref: "main" } }));
  writeFileSync(join(fx.stub, "checks.json"), JSON.stringify(checks));
  return { ...fx, head };
}
