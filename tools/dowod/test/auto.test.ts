import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { VitestReport } from "../../test-rerun/src/classify.ts";
import { AUTO_MAX_DEFAULT, parseDowodArgs, parseMutateArgs } from "../src/args.ts";
import { autoMutations, autoPlan, candidatesOf, changedSources, constantsIn, inSpec, isCandidateSource, limited, mutatedValues, parseHunks, planLines, thresholdLines } from "../src/auto.ts";
import { agrees, mutationTable, outcomeOf } from "../src/outcome.ts";
import { runMutations, type Ports } from "../src/runs.ts";
import type { Mutation } from "../src/spec.ts";

/**
 * `pnpm mutate --auto-progi` (decision 20.12): the change's numeric constants found in a real git
 * diff, their two values, the file's own mutations left out, the cut at `--max`, and the line of a
 * threshold no test holds from one side.
 */

const scratch = mkdtempSync(join(tmpdir(), "dowod-auto-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const git = (cwd: string, ...args: string[]): string => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout.trim();
};

const write = (root: string, files: Record<string, string>): void => {
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(join(root, p), text);
  }
};

const BASE_LIMITS = [
  "export const USED = 5;",
  "export const UNUSED = 7;",
  "export const IN_SPEC = 2.5;",
  "export const CROSS = 4;",
  "export const CFG = { MAX: 3 } as const;",
  "export const ok = (n: number) => n < USED;",
  "export const far = (n: number) => n > UNUSED;",
  "export const scale = (x: number) => x * IN_SPEC;",
  "",
].join("\n");

const HEAD_LIMITS = BASE_LIMITS.replace("n < USED", "n * 2 < USED")
  .replace("IN_SPEC = 2.5", "IN_SPEC = 3.5")
  .replace("export const CFG = { MAX: 3 } as const;", "export const CFG = { MAX: 4 } as const;\nexport const ADDED = -0.25; // nowy próg");

/** Two commits: the base, and a change of `src/limits.ts`, a new `src/user.ts`, a test and a declaration file. */
const repo = join(scratch, "repo");
mkdirSync(repo);
git(repo, "init", "-q");
write(repo, { "src/limits.ts": BASE_LIMITS, "src/user.ts": "export const x = 1;\n" });
git(repo, "add", ".");
git(repo, "commit", "-qm", "base");
const base = git(repo, "rev-parse", "HEAD");
write(repo, {
  "src/limits.ts": HEAD_LIMITS,
  "src/user.ts": 'import { CROSS } from "./limits.ts";\nexport const x = 1;\nexport const big = (v: number) => v > CROSS;\n',
  "src/test/limits.test.ts": "export const TEST_LIMIT = 9;\n",
  "src/types.d.ts": "export const DTS_LIMIT = 1;\n",
});
git(repo, "add", ".");
git(repo, "commit", "-qm", "change");
const head = git(repo, "rev-parse", "HEAD");

const specMutation = (file: string, text: string, name = "spec"): Mutation => ({ name, file, text, replacement: "x", tests: [], expected: "pada" });

describe("the candidates of a diff", () => {
  it("takes a constant added or changed, and an unchanged one a changed line uses (also from another file); not an unused one, nor tests and declarations", () => {
    const sources = changedSources(repo, base, head);
    expect(sources.map((s) => s.path)).toEqual(["src/limits.ts", "src/user.ts"]);
    expect([...sources[0]!.changed].sort((a, b) => a - b)).toEqual([3, 5, 6, 7]);
    expect(candidatesOf(sources).map((c) => [c.name, c.line, c.reason])).toEqual([
      ["USED", 1, "użycie w zmienionej linii src/limits.ts:7"],
      ["IN_SPEC", 3, "stała w zmianie"],
      ["CROSS", 4, "użycie w zmienionej linii src/user.ts:3"],
      ["ADDED", 6, "stała w zmianie"],
    ]);
  });

  it("leaves out a constant the file of mutations already has, by its declaration's text", () => {
    const plan = autoPlan(repo, { base, max: AUTO_MAX_DEFAULT }, head, [specMutation("src/limits.ts", "IN_SPEC = 3.5"), specMutation("src/other.ts", "USED = 5", "b")]);
    expect(plan.run.map((c) => c.name)).toEqual(["USED", "CROSS", "ADDED"]);
    expect(plan.covered.map((c) => c.name)).toEqual(["IN_SPEC"]);
    expect(planLines(plan)).toEqual([
      `auto-progi: ${base} ${base.slice(0, 8)}...${head.slice(0, 8)}, pliki źródeł w diffie: 2, kandydaci: 4, do uruchomienia: 3 (mutacje: 6)`,
      "  USED (src/limits.ts:1) = 5 → ×0,5: 3, ×3: 15; użycie w zmienionej linii src/limits.ts:7",
      "  CROSS (src/limits.ts:4) = 4 → ×0,5: 2, ×3: 12; użycie w zmienionej linii src/user.ts:3",
      "  ADDED (src/limits.ts:6) = -0.25 → ×0,5: -0.125, ×3: -0.75; stała w zmianie",
      "już w pliku mutacji: IN_SPEC (src/limits.ts)",
    ]);
    const c = plan.run[2]!;
    expect([inSpec([specMutation(c.file, "const ADDED = -0.25;")], c), inSpec([specMutation(c.file, "ADDED")], c), inSpec([specMutation(c.file, "= -0.25")], c), inSpec([specMutation("x.ts", "ADDED = -0.25")], c)]).toEqual([true, true, false, false]);
  });

  it("lists the candidates from the command line without running anything (--lista)", () => {
    const r = spawnSync(process.execPath, [resolve("tools/dowod/src/mutate.ts"), "--auto-progi", "--lista", "--base", base], { cwd: repo, encoding: "utf8" });
    expect([r.status, r.stderr]).toEqual([0, ""]);
    expect(r.stdout.split("\n").filter((l) => l.startsWith("  ")).map((l) => l.trim().split(" ")[0])).toEqual(["USED", "IN_SPEC", "CROSS", "ADDED"]);
  });

  it("reads only one declaration a line, ending in its number", () => {
    const src = ["const A_1 = 1_000;", "export const B: number = .5;", "const C = 3 * A_1;", "const d = 4;", "const E = 0x10;", "  const F = -2; // x", "const G = 1e-3"].join("\n");
    expect(constantsIn(src).map((c) => [c.name, c.decl])).toEqual([["A_1", "const A_1 = 1_000;"], ["B", "const B: number = .5;"], ["F", "const F = -2;"], ["G", "const G = 1e-3"]]);
    expect(["a/src/x.ts", "a/src/x.tsx", "a/test/x.ts", "a/x.test.ts", "e2e/x.spec.ts", "a/x.d.ts", "a/x.js"].map(isCandidateSource)).toEqual([true, true, false, false, false, false, false]);
    expect([...parseHunks("@@ -1 +1 @@\n@@ -5,0 +6,2 @@\n@@ -9,2 +11,0 @@\n")]).toEqual([1, 6, 7]);
  });
});

describe("the two values", () => {
  it("halves and triples an integer, a fraction and a negative; an integer stays one", () => {
    expect(mutatedValues("3")).toEqual({ "×0,5": "2", "×3": "9" });
    expect(mutatedValues("4")).toEqual({ "×0,5": "2", "×3": "12" });
    expect(mutatedValues("-3")).toEqual({ "×0,5": "-2", "×3": "-9" });
    expect(mutatedValues("1_000")).toEqual({ "×0,5": "500", "×3": "3000" });
    expect(mutatedValues("3.5")).toEqual({ "×0,5": "1.75", "×3": "10.5" });
    expect(mutatedValues("0.1")).toEqual({ "×0,5": "0.05", "×3": "0.3" });
    expect(mutatedValues("-0.25")).toEqual({ "×0,5": "-0.125", "×3": "-0.75" });
    expect(mutatedValues("1e-3")).toEqual({ "×0,5": "0.0005", "×3": "0.003" });
  });

  it("moves ±1 to 0 when its half rounds back to it, and 0 to -1 and 1", () => {
    expect(mutatedValues("1")).toEqual({ "×0,5": "0", "×3": "3" });
    expect(mutatedValues("-1")).toEqual({ "×0,5": "0", "×3": "-3" });
    expect(mutatedValues("2")).toEqual({ "×0,5": "1", "×3": "6" });
    expect(mutatedValues("0")).toEqual({ "×0,5": "-1", "×3": "1" });
    expect(mutatedValues("x")).toBeNull();
  });

  it("makes two mutations a constant, with the file's name when the name is taken", () => {
    const [c] = candidatesOf([{ path: "src/a.ts", source: "export const LIMIT = 3;\n", changed: new Set([1]) }]);
    const ms = autoMutations([c!], ["t/a.test.ts"], ["LIMIT ×3"]);
    expect(ms.map((m) => [m.name, m.text, m.replacement, m.expected, m.auto])).toEqual([
      ["LIMIT ×0,5", "const LIMIT = 3;", "const LIMIT = 2;", "pada", { constant: "LIMIT", side: "×0,5" }],
      ["LIMIT ×3 (src/a.ts)", "const LIMIT = 3;", "const LIMIT = 9;", "pada", { constant: "LIMIT", side: "×3" }],
    ]);
  });
});

describe("the cut at --max", () => {
  const xs = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
  it("runs every candidate up to the default 20 and cuts the 21st", () => {
    expect(limited(xs(20), AUTO_MAX_DEFAULT).skipped).toEqual([]);
    expect(limited(xs(21), AUTO_MAX_DEFAULT)).toEqual({ run: xs(20), skipped: [20] });
    expect(parseMutateArgs(["--auto-progi"]).auto?.max).toBe(20);
  });

  it("takes --max 1 and refuses 0, and the auto options only with --auto-progi", () => {
    expect(parseMutateArgs(["--auto-progi", "--max", "1", "--testy", "t/a.test.ts", "--lista"]).auto).toEqual({ base: "origin/main", tests: ["t/a.test.ts"], list: true, max: 1 });
    expect(() => parseMutateArgs(["--auto-progi", "--max", "0"])).toThrow("--max");
    expect(() => parseMutateArgs(["m.json", "--lista"])).toThrow("tylko z --auto-progi");
    expect(() => parseMutateArgs([])).toThrow("jeden plik mutacji");
    expect(parseMutateArgs(["m.json", "--auto-progi", "--base", "main~1"])).toMatchObject({ spec: "m.json", auto: { base: "main~1", tests: [], list: false } });
    expect(() => parseDowodArgs(["t.ts", "--files", "a.ts", "--auto-progi"])).toThrow("opcje pnpm mutate");
  });
});

const report = (fail: boolean): VitestReport => ({
  success: !fail,
  numTotalTests: 1,
  testResults: [{ name: "/c/t/a.test.ts", status: fail ? "failed" : "passed", message: null, assertionResults: [{ fullName: "a", status: fail ? "failed" : "passed", failureMessages: fail ? ["AssertionError: x"] : [] }] }],
});

describe("a threshold held from one side", () => {
  it("marks the automatic rows and names the side no test holds", async () => {
    const src = join(scratch, "fake");
    write(src, { "src/a.ts": "export const LIMIT = 4;\nexport const ok = (n: number) => n < LIMIT;\n" });
    let n = 0;
    // The test checks only ok(3): LIMIT 2 fails it, LIMIT 12 does not.
    const ports: Ports = {
      open: (tag) => {
        const dir = join(scratch, `${tag}-${n++}`);
        cpSync(src, dir, { recursive: true });
        return { dir };
      },
      reset: (c) => cpSync(src, c.dir, { recursive: true }),
      close: (c) => rmSync(c.dir, { recursive: true, force: true }),
      relatedTests: () => ["t/a.test.ts"],
      runTests: async (c) => outcomeOf(report(!(3 < Number(/LIMIT = (\d+)/.exec(readFileSync(join(c.dir, "src/a.ts"), "utf8"))![1]))), (p) => p.slice(3)),
      restore: () => undefined,
    };
    const [c] = candidatesOf([{ path: "src/a.ts", source: readFileSync(join(src, "src/a.ts"), "utf8"), changed: new Set([2]) }]);
    const r = await runMutations({ description: "", mutations: autoMutations([c!], []) }, ports, { baseline: true });
    expect(r.rows.map((x) => [x.name, x.outcome.result, agrees(x)])).toEqual([["LIMIT ×0,5", "pada", true], ["LIMIT ×3", "przechodzi", false]]);
    expect(mutationTable(r.rows)[3]).toBe("| 2 | LIMIT ×3 (auto) | src/a.ts | przechodzi | pada | NIE | 0 |");
    expect(thresholdLines(r.rows)).toEqual(["próg LIMIT (src/a.ts) bez testu z jednej strony: ×3"]);
    expect(thresholdLines([...r.rows, { ...r.rows[1]!, auto: { constant: "LIMIT", side: "×0,5" } }])).toEqual(["próg LIMIT (src/a.ts) bez testu z obu stron: ×3 i ×0,5"]);
  });
});
