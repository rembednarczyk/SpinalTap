import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { VitestReport } from "../../test-rerun/src/classify.ts";
import { parseDowodArgs, parseMutateArgs, TIMEOUT_DEFAULT_S } from "../src/args.ts";
import { closeWorktree, dirtyIn, openWorktree, restoreFiles, worktreePorts } from "../src/copies.ts";
import { agrees, mutationTable, outcomeOf, proofOf, type MutationRow, type Outcome } from "../src/outcome.ts";
import { baselineFailsOf, runMutations, runProof, type Copy, type Ports } from "../src/runs.ts";
import { applyMutation, parseSpec, type Spec } from "../src/spec.ts";

/**
 * `pnpm mutate` and `pnpm dowod` (ADR-0122 P3, P4): the mutation file, the measure (a Vitest report
 * read as fails/passes, the agreement, the proof's verdict), the copies made and removed around
 * every run (also on an error) with the caller's files untouched, and the git worktrees for real.
 */

const file = (name: string, status: string, tests: [string, string, string?][], message?: string) => ({
  name: `/c/${name}`,
  status,
  message: message ?? null,
  assertionResults: tests.map(([fullName, s, m]) => ({ fullName, status: s, failureMessages: m ? [m] : [] })),
});

const report = (files: ReturnType<typeof file>[]): VitestReport => ({
  success: files.every((f) => f.status === "passed"),
  numTotalTests: files.reduce((n, f) => n + f.assertionResults.length, 0),
  testResults: files,
});

const rel = (p: string): string => p.replace(/^\/c\//, "");
const PASS = report([file("t/a.test.ts", "passed", [["a > ok", "passed"]])]);
const ASSERT = report([file("t/a.test.ts", "failed", [["a > ok", "failed", "AssertionError: expected 1 to be 2\n at x"], ["a > b", "passed"]])]);
const LOAD = report([file("t/a.test.ts", "failed", [], "SyntaxError: Unexpected token\n at y")]);
const TIMEOUT = report([file("t/a.test.ts", "failed", [["a > slow", "failed", "Error: Test timed out in 20000ms."]])]);

describe("the mutation file", () => {
  it("reads a mutation with the file's tests and the defaults", () => {
    const r = parseSpec({ opis: "d", testy: ["t/a.test.ts"], mutacje: [{ plik: "src/a.ts", tekst: "x", zamiana: "y" }] });
    expect(r).toEqual({ spec: { description: "d", mutations: [{ name: "#1", file: "src/a.ts", text: "x", replacement: "y", tests: ["t/a.test.ts"], expected: "pada" }] } });
  });

  it("lists every error at once", () => {
    const r = parseSpec({ mutacje: [{ nazwa: "a", plik: "/abs.ts", tekst: "x", zamiana: "x", oczekiwanie: "zielony" }, { nazwa: "a", plik: "../up.ts", tekst: "", zamiana: 1, testy: [] }] });
    expect("errors" in r && r.errors).toEqual([
      "mutacje[0].plik: ścieżka od katalogu głównego repozytorium",
      "mutacje[0].zamiana: taka sama jak tekst",
      'mutacje[0].testy: lista plików testów (albo "testy" pliku)',
      'mutacje[0].oczekiwanie: "pada" albo "przechodzi"',
      "mutacje[1].plik: ścieżka od katalogu głównego repozytorium",
      "mutacje[1].tekst: pusty albo nie tekst",
      "mutacje[1].zamiana: nie tekst",
      'mutacje[1].testy: lista plików testów (albo "testy" pliku)',
    ]);
    expect(parseSpec({ mutacje: [] })).toEqual({ errors: ["mutacje: niepusta lista"] });
    const dup = parseSpec({ testy: ["t"], mutacje: [{ nazwa: "a", plik: "f", tekst: "x", zamiana: "y" }, { nazwa: "a", plik: "f", tekst: "z", zamiana: "y" }] });
    expect(dup).toEqual({ errors: ['nazwa "a" powtórzona'] });
  });

  it("makes a mutation only where its text occurs once", () => {
    expect(applyMutation("a < b; c", "<", "<=")).toEqual({ source: "a <= b; c" });
    expect(applyMutation("a < b < c", "<", "<=")).toEqual({ error: "tekst występuje 2 razy (ma raz)" });
    expect(applyMutation("a", "<", "<=")).toEqual({ error: "tekst występuje 0 razy (ma raz)" });
  });
});

describe("the measure", () => {
  it("reads a report as one result", () => {
    expect(outcomeOf(PASS, rel)).toMatchObject({ result: "przechodzi", tests: 1, failed: [], failedFiles: [] });
    expect(outcomeOf(ASSERT, rel)).toMatchObject({ result: "pada", loadOnly: false, failed: ["t/a.test.ts > a > ok: AssertionError: expected 1 to be 2"], failedFiles: ["t/a.test.ts"] });
    expect(outcomeOf(LOAD, rel)).toMatchObject({ result: "pada", loadOnly: true, failed: ["t/a.test.ts > (file): SyntaxError: Unexpected token"] });
    expect(outcomeOf(TIMEOUT, rel)).toMatchObject({ result: "limit", failedFiles: ["t/a.test.ts"] });
    expect(outcomeOf(report([]), rel)).toMatchObject({ result: "brak-testów" });
    expect(outcomeOf({ success: false, numTotalTests: 1, testResults: [file("t/a.test.ts", "passed", [["a", "passed"]])] }, rel).result).toBe("błąd");
    expect(outcomeOf(null, rel, "przerwany")).toMatchObject({ result: "błąd", note: "przerwany" });
  });

  const row = (outcome: Outcome, expected: "pada" | "przechodzi", baselineFails: string[] = []): MutationRow => ({ name: "m", file: "f.ts", expected, outcome, baselineFails, seconds: 1 });

  it("agrees only when the result is the expected one and the tests passed without the mutation", () => {
    expect(agrees(row(outcomeOf(ASSERT, rel), "pada"))).toBe(true);
    expect(agrees(row(outcomeOf(PASS, rel), "pada"))).toBe(false); // a mutation no test sees
    expect(agrees(row(outcomeOf(TIMEOUT, rel), "pada"))).toBe(false);
    expect(agrees(row(outcomeOf(null, rel), "pada"))).toBe(false);
    expect(agrees(row(outcomeOf(PASS, rel), "przechodzi"))).toBe(true);
    expect(agrees(row(outcomeOf(ASSERT, rel), "pada", ["t/a.test.ts"]))).toBe(false);
  });

  it("tables the rows with the reasons of a disagreement", () => {
    const lines = mutationTable([row(outcomeOf(ASSERT, rel), "pada"), row(outcomeOf(PASS, rel), "pada"), row(outcomeOf(LOAD, rel), "pada", ["t/a.test.ts"])]);
    expect(lines.slice(2, 5)).toEqual(["| 1 | m | f.ts | pada | pada | tak | 1 |", "| 2 | m | f.ts | przechodzi | pada | NIE | 1 |", "| 3 | m | f.ts | pada (ładowanie) | pada | NIE (baza pada) | 1 |"]);
    expect(lines).toContain("   bez mutacji pada: t/a.test.ts");
    expect(lines.at(-1)).toBe("wynik: 1/3 zgodne z oczekiwaniem (NIE: zob. wyżej)");
  });

  it("gives the proof only for a pass with the change and an assertion failing without it", () => {
    const [pass, fail, load, limit] = [PASS, ASSERT, LOAD, TIMEOUT].map((r) => outcomeOf(r, rel)) as [Outcome, Outcome, Outcome, Outcome];
    expect(proofOf(pass, fail)).toEqual({ ok: true, verdict: "dowód: pada bez zmiany, przechodzi z nią" });
    expect(proofOf(pass, pass)).toEqual({ ok: false, verdict: "brak dowodu: test przechodzi także bez zmiany" });
    expect(proofOf(fail, fail).verdict).toBe("brak dowodu: z HEAD test pada, a ma przechodzić");
    expect(proofOf(pass, load).ok).toBe(false);
    expect(proofOf(pass, load).verdict).toMatch(/^dowód niepełny: bez zmiany plik testu się nie ładuje/);
    expect(proofOf(pass, limit).verdict).toBe("brak dowodu: bez zmiany wynik „limit”");
  });

  it("finds the baseline's failures under a mutation's tests", () => {
    const base = outcomeOf(report([file("t/a.test.ts", "failed", [["x", "failed", "E"]]), file("u/b.test.ts", "passed", [["y", "passed"]])]), rel);
    expect(baselineFailsOf(base, ["t"])).toEqual(["t/a.test.ts"]);
    expect(baselineFailsOf(base, ["t/a.test.ts", "u"])).toEqual(["t/a.test.ts"]);
    expect(baselineFailsOf(base, ["u/b.test.ts", "tt"])).toEqual([]);
    expect(baselineFailsOf(outcomeOf(null, rel, "x"), ["u"])).toEqual(["baza: błąd (x)"]);
    expect(baselineFailsOf(outcomeOf(PASS, rel), ["t"])).toEqual([]);
    expect(baselineFailsOf(null, ["t"])).toEqual([]);
  });
});

const scratch = mkdtempSync(join(tmpdir(), "dowod-test-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

/** A fake port: copies of `src` in `scratch`; a test "fails" when the file holds the marker. */
const fakePorts = (src: string, failOn: string, log: string[], throwOn?: string): Ports => {
  let n = 0;
  return {
    open(tag) {
      const dir = join(scratch, `${tag}-${n++}`);
      cpSync(src, dir, { recursive: true });
      log.push(`open ${tag}`);
      return { dir };
    },
    close(c: Copy) {
      rmSync(c.dir, { recursive: true, force: true });
      log.push("close");
    },
    async runTests(c, tests, tag) {
      log.push(`run ${tag} ${tests.join(",")}`);
      const text = readFileSync(join(c.dir, "src/a.ts"), "utf8");
      if (throwOn && text.includes(throwOn)) throw new Error("runner broke");
      return outcomeOf(text.includes(failOn) ? ASSERT : PASS, rel);
    },
    restore(c) {
      writeFileSync(join(c.dir, "src/a.ts"), readFileSync(join(src, "src/a.base.ts"), "utf8"));
      log.push("restore");
    },
  };
};

const SOURCE = "export const LIMIT = 3;\nexport const ok = (n: number) => n < LIMIT;\n";

const fixture = (): string => {
  const src = mkdtempSync(join(scratch, "src-"));
  mkdirSync(join(src, "src"));
  writeFileSync(join(src, "src/a.ts"), SOURCE);
  writeFileSync(join(src, "src/a.base.ts"), "export const LIMIT = 3;\nexport const ok = (n: number) => n <= LIMIT;\n");
  return src;
};

const spec = (mutations: [string, string, string][]): Spec => ({
  description: "",
  mutations: mutations.map(([name, text, replacement]) => ({ name, file: "src/a.ts", text, replacement, tests: ["t/a.test.ts"], expected: "pada" })),
});

describe("the runs over copies", () => {
  it("runs each mutation on a fresh copy and never writes the source", async () => {
    const src = fixture();
    const log: string[] = [];
    const r = await runMutations(spec([["seen", "n < LIMIT", "n <= LIMIT"], ["unseen", "LIMIT = 3", "LIMIT = 4"], ["missing", "LIMIT = 9", "LIMIT = 1"]]), fakePorts(src, "n <= LIMIT", log), { baseline: true });
    expect(r.rows.map((x) => [x.name, x.outcome.result, agrees(x)])).toEqual([["seen", "pada", true], ["unseen", "przechodzi", false], ["missing", "błąd", false]]);
    expect(r.rows[2]!.outcome.note).toBe("src/a.ts: tekst występuje 0 razy (ma raz)");
    expect(r.baseline?.result).toBe("przechodzi");
    expect(log).toEqual(["open baza", "run baza t/a.test.ts", "close", "open m01", "run m01 t/a.test.ts", "close", "open m02", "run m02 t/a.test.ts", "close", "open m03", "close"]);
    expect(readFileSync(join(src, "src/a.ts"), "utf8")).toBe(SOURCE);
  });

  it("removes the copy when a run throws", async () => {
    const src = fixture();
    const log: string[] = [];
    await expect(runMutations(spec([["boom", "LIMIT = 3", "LIMIT = 0"]]), fakePorts(src, "-", log, "LIMIT = 0"), { baseline: false })).rejects.toThrow("runner broke");
    expect(log).toEqual(["open m01", "run m01 t/a.test.ts", "close"]);
  });

  it("proves with the change against the base's files in one copy", async () => {
    const log: string[] = [];
    const r = await runProof(["t/a.test.ts"], ["src/a.ts"], fakePorts(fixture(), "n <= LIMIT", log));
    expect(r.proof.ok).toBe(true);
    expect([r.head.result, r.base.result]).toEqual(["przechodzi", "pada"]);
    expect(log).toEqual(["open dowod", "run head t/a.test.ts", "restore", "run base t/a.test.ts", "close"]);
  });
});

const git = (cwd: string, ...args: string[]): string => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout.trim();
};

describe("the git worktrees", () => {
  const repo = join(scratch, "repo");
  mkdirSync(join(repo, "src"), { recursive: true });
  git(repo, "init", "-q");
  writeFileSync(join(repo, "src/a.ts"), "base\n");
  git(repo, "add", ".");
  git(repo, "commit", "-qm", "base");
  const base = git(repo, "rev-parse", "HEAD");
  writeFileSync(join(repo, "src/a.ts"), "change\n");
  writeFileSync(join(repo, "src/new.ts"), "new\n");
  git(repo, "add", ".");
  git(repo, "commit", "-qm", "change");
  const head = git(repo, "rev-parse", "HEAD");
  const log = join(scratch, "git.log");
  const worktrees = (): number => git(repo, "worktree", "list").split("\n").length;

  it("makes a copy of the commit, puts the base's files in it and removes it", () => {
    const dir = join(scratch, "wt", "c1");
    openWorktree(repo, head, dir, log, true);
    try {
      expect(readFileSync(join(dir, "src/a.ts"), "utf8")).toBe("change\n");
      restoreFiles(dir, base, ["src/a.ts", "src/new.ts"]);
      expect(readFileSync(join(dir, "src/a.ts"), "utf8")).toBe("base\n");
      expect(existsSync(join(dir, "src/new.ts"))).toBe(false);
    } finally {
      closeWorktree(repo, dir, log); // a failure here leaves no worktree to the next case
    }
    expect(existsSync(dir)).toBe(false);
    expect(worktrees()).toBe(1);
    expect(readFileSync(join(repo, "src/a.ts"), "utf8")).toBe("change\n");
    expect(git(repo, "status", "--porcelain")).toBe("");
  });

  it("names the caller's uncommitted files (they are not in the copies)", () => {
    writeFileSync(join(repo, "src/a.ts"), "dirty\n");
    try {
      expect(dirtyIn(repo, ["src/a.ts", "src/new.ts"])).toEqual(["src/a.ts"]);
    } finally {
      git(repo, "checkout", "--", "src/a.ts");
    }
    expect(dirtyIn(repo, ["src"])).toEqual([]);
  });

  it("removes every copy of the real port after an error, the caller's checkout untouched", async () => {
    const ports = worktreePorts({ root: repo, sha: head, out: scratch, work: join(scratch, "wt2"), timeoutS: 5 });
    const broken: Ports = { ...ports, runTests: () => Promise.reject(new Error("vitest broke")) };
    await expect(runMutations(spec([["m", "change", "mutant"]]), broken, { baseline: false })).rejects.toThrow("vitest broke");
    expect(worktrees()).toBe(1);
    const left = ports.open("left"); // a copy a signal would leave: `closeAll` takes it
    expect(readFileSync(join(left.dir, "src/a.ts"), "utf8")).toBe("change\n");
    ports.closeAll();
    expect(existsSync(left.dir)).toBe(false);
    expect(worktrees()).toBe(1);
    expect(git(repo, "status", "--porcelain")).toBe("");
  });
});

describe("the options", () => {
  it("reads lists up to the next option, with commas", () => {
    expect(parseDowodArgs(["t/a.test.ts", "t/b.test.ts", "--files", "a.ts", "b.ts,c.ts", "--base", "main~1"])).toEqual({
      tests: ["t/a.test.ts", "t/b.test.ts"], files: ["a.ts", "b.ts", "c.ts"], base: "main~1", out: null, ref: "HEAD", timeoutS: TIMEOUT_DEFAULT_S, noLock: false,
    });
    expect(parseMutateArgs(["m.json", "--only=a,b", "--no-baseline", "--out", "o", "--timeout", "60"])).toEqual({ spec: "m.json", only: ["a", "b"], baseline: false, out: "o", ref: "HEAD", timeoutS: 60, noLock: false });
  });

  it("refuses a wrong call", () => {
    expect(() => parseDowodArgs(["t.ts"])).toThrow("--files");
    expect(() => parseDowodArgs(["--files", "a.ts"])).toThrow("co najmniej jeden test");
    expect(() => parseMutateArgs(["a.json", "b.json"])).toThrow("jeden plik mutacji");
    expect(() => parseMutateArgs(["a.json", "--base", "x"])).toThrow("pnpm dowod");
    expect(() => parseMutateArgs(["a.json", "--bogus"])).toThrow("nieznana opcja --bogus");
    expect(() => parseMutateArgs(["a.json", "--timeout", "0"])).toThrow("--timeout");
  });
});
