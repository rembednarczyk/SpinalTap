import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { VitestReport } from "../../test-rerun/src/classify.ts";
import { joinParts } from "../src/ci.ts";
import { agrees, mutationTable, outcomeOf, proofOf, type Outcome } from "../src/outcome.ts";
import { runMutations, type Ports } from "../src/runs.ts";
import type { Spec } from "../src/spec.ts";

/**
 * G-2221: a run whose tests have no result is no pass. Two tests that fail at once under `--bail=1`
 * ask Vitest to stop twice, the second time by force, and the workers die with the failures unsent:
 * the report then has every test `pending`, no failure and `success: true` (the control of #2180,
 * `credits.ts`: `numPassedTests: 0`, `numTotalTests: 8`), and the mutation read as unseen.
 */

const report = (...states: string[]): VitestReport => ({
  success: !states.includes("failed"),
  numTotalTests: states.length,
  testResults: [{ name: "t/a.test.ts", status: states.includes("failed") ? "failed" : "passed", message: "", assertionResults: states.map((status, i) => ({ fullName: `t${i}`, status, failureMessages: status === "failed" ? ["AssertionError: x"] : [] })) }],
});
const of = (r: VitestReport, code = 0): Outcome => outcomeOf(r, undefined, "", code);

describe("a run without the tests' results", () => {
  it("is „brak-testów” when none ran, with how many there were", () => {
    expect(of(report("pending", "pending"), 1)).toMatchObject({ result: "brak-testów", unfinished: 2, note: "wykonane testy: 0 z 2, przerwane bez wyniku: 2" });
    expect(of(report("skipped", "todo"))).toMatchObject({ result: "brak-testów", unfinished: 0, note: "wykonane testy: 0 z 2" });
  });

  it("is an error when it was cut after some results", () => {
    expect(of(report("passed", "pending"), 1)).toMatchObject({ result: "błąd", unfinished: 1, note: "wykonane testy: 1 z 2, przerwane bez wyniku: 1" });
  });

  it("is a pass with skipped tests beside the passed ones, and a failure with a failed one", () => {
    expect(of(report("passed", "skipped", "todo"))).toMatchObject({ result: "przechodzi", note: "" });
    expect(of(report("failed", "pending"), 1)).toMatchObject({ result: "pada", unfinished: 1 });
  });

  it("is an error when Vitest's exit code says more than its report", () => {
    expect(of(report("passed"), 1)).toMatchObject({ result: "błąd", note: "Vitest skończył kodem 1, choć raport nie ma porażki (zob. log)" });
  });

  it("agrees with no expectation, proves nothing, and comes back from GitHub's machines as it is", () => {
    const none = of(report("pending"), 1);
    const row = (expected: "pada" | "przechodzi") => ({ name: "m", file: "f.ts", expected, outcome: none, baselineFails: [], seconds: 1, tests: ["t"] });
    expect([agrees(row("pada")), agrees(row("przechodzi"))]).toEqual([false, false]);
    expect(mutationTable([row("pada")])).toEqual(expect.arrayContaining(["| 1 | m | f.ts | brak-testów | pada | NIE | 1 |", "   wykonane testy: 0 z 1, przerwane bez wyniku: 1"]));
    const pass = of(report("passed"));
    expect(proofOf(pass, none)).toEqual({ ok: false, verdict: "brak dowodu: bez zmiany wynik „brak-testów” (wykonane testy: 0 z 1, przerwane bez wyniku: 1)" });
    expect(proofOf(none, of(report("failed"), 1)).verdict).toBe("brak dowodu: z HEAD test brak-testów, a ma przechodzić");
    const spec: Spec = { description: "", mutations: [{ name: "m", file: "f.ts", text: "a", replacement: "b", tests: ["t"], expected: "pada" }] };
    expect(joinParts(spec, [{ rows: [row("pada")], stopped: null }]).rows.map((r) => [r.outcome.result, agrees(r)])).toEqual([["brak-testów", false]]);
  });
});

const scratch = mkdtempSync(join(tmpdir(), "dowod-cut-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe("a mutation whose first run was cut", () => {
  const run = async (first: Outcome, whole: Outcome): Promise<{ result: string; runs: string[] }> => {
    const runs: string[] = [];
    mkdirSync(join(scratch, "src"), { recursive: true });
    const ports: Ports = {
      open: () => ({ dir: scratch }),
      reset: () => writeFileSync(join(scratch, "src/a.ts"), "a"),
      close: () => undefined,
      relatedTests: () => [],
      restore: () => undefined,
      async runTests(_c, _t, tag, bail) {
        runs.push(`${tag}${bail ? " bail" : ""}`);
        return bail ? first : whole;
      },
    };
    const spec: Spec = { description: "", mutations: [{ name: "m", file: "src/a.ts", text: "a", replacement: "b", tests: ["t"], expected: "pada" }] };
    const r = await runMutations(spec, ports, { baseline: false });
    return { result: r.rows[0]!.outcome.result, runs };
  };
  const FAIL = of(report("failed"), 1);

  it("runs all its tests without the early end, and takes that result", async () => {
    expect(await run(of(report("pending", "pending"), 1), FAIL)).toEqual({ result: "pada", runs: ["m01 bail", "m01"] });
    expect(await run(of(report("passed", "pending"), 1), FAIL)).toEqual({ result: "pada", runs: ["m01 bail", "m01"] });
    expect(await run(of(report("pending"), 1), of(report("pending"), 1))).toEqual({ result: "brak-testów", runs: ["m01 bail", "m01"] });
  });

  it("does not run them again after a failure, a pass, or tests that are all skipped", async () => {
    expect(await run(of(report("failed", "pending"), 1), FAIL)).toEqual({ result: "pada", runs: ["m01 bail"] });
    expect(await run(of(report("passed")), FAIL)).toEqual({ result: "przechodzi", runs: ["m01 bail"] });
    expect(await run(of(report("skipped")), FAIL)).toEqual({ result: "brak-testów", runs: ["m01 bail"] });
  });
});
