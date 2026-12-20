import { describe, expect, it } from "vitest";
import type { VitestReport } from "../../test-rerun/src/classify.ts";
import { EMPTY_LOG, LINE_MAX, cleanLines, depcruiseFailures, eslintFailures, failureLines, hashesFailures, rerunFailures, tscFailures, vitestFailures, vitestTextFailures } from "../src/parse.ts";
import { BESIDE, GATES, IN_CI, buildOutOf, commandOf, gateEnv, gateEnvOf, packagesOf, parseArgs, skipReason, WAIT_DEFAULT_S } from "../src/plan.ts";
import { DETAIL_MAX, detailBlocks, exitOf, summaryLines, waitStep, type GateState, type RunState } from "../src/report.ts";

/**
 * `pnpm gates` (decision of 12.12): the failed tests and the first error lines read from each
 * gate's log, the summary held to its table and `DETAIL_MAX` lines, the options and the wait.
 */

const rel = (p: string): string => p.replace(/^\/r\//, "");

const REPORT: VitestReport = {
  success: false,
  numTotalTests: 4,
  testResults: [
    { name: "/r/packages/sim/test/ok.test.ts", status: "passed", assertionResults: [{ fullName: "ok", status: "passed", failureMessages: [] }] },
    {
      name: "/r/packages/sim/test/car.test.ts",
      status: "failed",
      assertionResults: [
        { fullName: "car > tips over", status: "failed", failureMessages: ["AssertionError: expected 3 to be 4 // Object.is equality\n    at car.test.ts:12"] },
        { fullName: "car > slow", status: "failed", failureMessages: ["Error: Test timed out in 20000ms."] },
      ],
    },
  ],
};

describe("the failure lines of a gate", () => {
  it("names the failed tests of a Vitest report, real failures before timeouts", () => {
    expect(vitestFailures(REPORT, rel)).toEqual([
      "FAIL packages/sim/test/car.test.ts > car > tips over: AssertionError: expected 3 to be 4 // Object.is equality",
      "TIMEOUT packages/sim/test/car.test.ts > car > slow: Error: Test timed out in 20000ms.",
    ]);
  });

  it("reads Vitest's text when there is no report, and cuts a long line", () => {
    const log = [
      " ❯ packages/sim/test/car.test.ts (2 tests | 1 failed) 40ms",
      "   × car > tips over 3ms",
      " FAIL  packages/sim/test/car.test.ts > car > tips over",
      "AssertionError: expected 3 to be 4 // Object.is equality",
      `Error: ${"x".repeat(400)}`,
    ];
    const lines = vitestTextFailures(log);
    expect(lines.slice(0, 2)).toEqual(["FAIL packages/sim/test/car.test.ts > car > tips over", "AssertionError: expected 3 to be 4 // Object.is equality"]);
    expect(lines[2]).toHaveLength(LINE_MAX);
    expect(failureLines("vitest", log.join("\n"), null)).toEqual(lines);
    expect(failureLines("vitest", "", REPORT, rel)[0]).toMatch(/^FAIL packages\/sim\/test\/car\.test\.ts > car > tips over/);
  });

  it("takes the errors of tsc, ESLint and dependency-cruiser, one line each", () => {
    const tsc = ["packages/sim typecheck: src/a.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'.", "packages/sim typecheck: Failed", "packages/ui typecheck: Done"];
    expect(tscFailures(tsc)).toEqual([tsc[0]]);
    const eslint = ["/r/packages/sim/src/a.ts", "  10:5   error    'x' is assigned a value but never used  @typescript-eslint/no-unused-vars", "  12:1   warning  Unused directive", "  20:3   error    Parsing error: ';' expected", "", "✖ 3 problems (2 errors, 1 warning)"];
    expect(eslintFailures(eslint, rel)).toEqual([
      "packages/sim/src/a.ts:10:5 'x' is assigned a value but never used (@typescript-eslint/no-unused-vars)",
      "packages/sim/src/a.ts:20:3 Parsing error: ';' expected",
      "✖ 3 problems (2 errors, 1 warning)",
    ]);
    const dep = ["  error no-circular: packages/sim/src/a.ts → packages/sim/src/b.ts", "", "x 1 dependency violations (1 errors, 0 warnings). 900 modules cruised."];
    expect(depcruiseFailures(dep)).toEqual([dep[0]!.trim(), dep[2]]);
  });

  it("keeps test:rerun's summary without the reruns that passed, and hashes:check's report", () => {
    const rerun = [
      "first run: 300 files, 2000 tests, 2 files failed: 1 with assertions or errors, 1 with timeouts only",
      "ASSERTION packages/sim/test/car.test.ts > car > tips over: AssertionError: expected 3 to be 4",
      "rerun packages/app/test/act.test.ts (--maxWorkers=1): passed",
      "result: FAIL (1 files with assertions or errors, 0 still failing alone)",
      "vitest output: /r/reports/vitest.log",
    ];
    expect(rerunFailures(rerun)).toEqual([rerun[0], rerun[1], rerun[3]]);
    expect(hashesFailures(["Vitest started", "hashes:check: 1 asercji pada (a, b)", "- determinism: LICZBY ZMIENIONE"])).toEqual(["hashes:check: 1 asercji pada (a, b)", "- determinism: LICZBY ZMIENIONE"]);
  });

  it("gives the end of the log when the reader finds nothing, without pnpm's banner and colours", () => {
    const log = `$ pnpm build\n> seki-senshi@ build /r\n> vite build\n\n${String.fromCharCode(27)}[31msomething odd${String.fromCharCode(27)}[39m\n ELIFECYCLE  Command failed with exit code 1.\n`;
    expect(cleanLines(log)).toEqual(["something odd"]);
    expect(failureLines("tsc", log, null)).toEqual(["something odd"]);
    expect(failureLines("tsc", "$ pnpm typecheck\n", null)).toEqual([EMPTY_LOG]);
  });
});

describe("the plan of the gates", () => {
  it("runs the gates from the cheapest, the heavy ones through the lock, the reports in the output directory", () => {
    expect(GATES).toEqual(["typecheck", "lint", "depcheck", "code-health", "test:related", "test:rerun", "hashes:check", "build"]);
    const ctx = { out: "/o", pkgs: ["sim", "app"], heavy: ["/lock"] };
    // typecheck and lint: the checks of `pnpm typecheck` and `pnpm lint` with tsc's and ESLint's memory (`checkers.ts`).
    expect(commandOf("typecheck", ctx)).toEqual(["node", "tools/gates/src/checker-cli.ts", "typecheck"]);
    expect(commandOf("lint", ctx)).toEqual(["node", "tools/gates/src/checker-cli.ts", "lint"]);
    expect(commandOf("depcheck", ctx)).toEqual(["pnpm", "depcheck"]);
    // hashes:check takes a slot of the lock itself, only to run its tests: from its memory without the wait.
    expect(commandOf("hashes:check", ctx)).toEqual(["node", "tools/hashes/src/check.ts", "--out", "/o/hashes.json"]);
    expect(commandOf("test:rerun", ctx)).toEqual(["/lock", "node", "tools/test-rerun/src/rerun.ts", "sim", "app", "--log-dir", "/o/test-rerun"]);
    expect(commandOf("build", ctx)).toEqual(["/lock", "pnpm", "build", "--outDir", "/o/dist", "--emptyOutDir"]);
    expect(commandOf("code-health", ctx)).toContain("--outputFile.json=/o/code-health.json");
    expect(commandOf("test:related", ctx)[0]).toBe("node");
  });

  it("starts only the build beside the others: hashes:check keeps its turn after the tests (lesson 17.11)", () => {
    expect(BESIDE).toEqual(["build"]);
    expect(GATES.indexOf("hashes:check")).toBeGreaterThan(GATES.indexOf("test:rerun"));
    expect(GATES.indexOf("hashes:check")).toBeGreaterThan(GATES.indexOf("test:related"));
  });

  it("builds into its output directory, not into packages/app/dist that a parallel e2e serves (G-1535)", () => {
    const ctx = { out: "/o", pkgs: [], heavy: ["/lock"] };
    const build = commandOf("build", ctx);
    expect(build.join(" ")).not.toMatch(/packages\/app\/dist/);
    expect(build[build.indexOf("--outDir") + 1]).toBe(buildOutOf("/o", false));
    expect(buildOutOf("/o", false)).toBe("/o/dist");
    // `--keep-dist`: the build for the author's own e2e, into packages/app/dist and left there.
    expect(commandOf("build", { ...ctx, keepDist: true })).toEqual(["/lock", "pnpm", "build"]);
    expect(buildOutOf("/o", true)).toBeNull();
  });

  it("gives the gates two Vitest workers and no colours, without the silence of `pnpm -s gates`", () => {
    const env = gateEnv({ PATH: "/bin", npm_config_reporter: "silent", npm_config_loglevel: "silent", NPM_CONFIG_LOGLEVEL: "silent" });
    expect(env).toEqual({ PATH: "/bin", VITEST_MAX_WORKERS: "2", NO_COLOR: "1", FORCE_COLOR: "0" });
    expect(gateEnv({ VITEST_MAX_WORKERS: "1" }).VITEST_MAX_WORKERS).toBe("1");
  });

  it("runs code-health without warming the city its tests do not read, unless the caller set it", () => {
    expect(gateEnvOf("code-health", { PATH: "/bin" }).SEKI_CITY_CACHE).toBe("off");
    expect(gateEnvOf("code-health", { SEKI_CITY_CACHE: "stats" }).SEKI_CITY_CACHE).toBe("stats");
    expect(gateEnvOf("test:related", { PATH: "/bin" })).toEqual(gateEnv({ PATH: "/bin" }));
  });

  it("finds the packages of a change, with tests, in their first order", () => {
    const files = ["packages/sim/src/a.ts", "docs/x.md", "tools/gates/src/plan.ts", "packages/sim/test/a.test.ts", "packages/core/src/b.ts", "tools/blender/x.py"];
    expect(packagesOf(files, (d) => d !== "tools/blender")).toEqual(["sim", "gates", "core"]);
  });

  it("reads the options and refuses a wrong one", () => {
    expect(parseArgs([])).toEqual({ pkgs: null, only: null, skip: [], out: null, bg: false, wait: null, timeout: WAIT_DEFAULT_S, keepDist: false, full: false });
    expect(parseArgs(["--pelne"]).full).toBe(true);
    const o = parseArgs(["--pkgs", "sim,app", "--skip", "build,hashes:check", "--out", "/s/g", "--bg"]);
    expect(o).toMatchObject({ pkgs: ["sim", "app"], skip: ["build", "hashes:check"], out: "/s/g", bg: true });
    expect(parseArgs(["--wait", "/s/g", "--timeout", "60"])).toMatchObject({ wait: "/s/g", timeout: 60 });
    // A wait longer than the agent's 5 min prompt cache is cut to 240 s (user decision 17.12).
    expect(parseArgs(["--wait", "/s/g", "--timeout", "900"])).toMatchObject({ timeout: 240 });
    expect(() => parseArgs(["--only", "tests"])).toThrow(/nieznana bramka: tests/);
    expect(() => parseArgs(["--only", "lint", "--skip", "build"])).toThrow(/nie oba/);
    expect(() => parseArgs(["--out"])).toThrow(/potrzebuje wartości/);
    expect(() => parseArgs(["--wait", "/d", "--bg"])).toThrow(/nie oba/);
    expect(() => parseArgs(["--timeout", "0"])).toThrow(/--timeout/);
  });

  it("skips a gate outside --only, in --skip, and test:rerun with no packages", () => {
    expect(skipReason("lint", { only: ["typecheck"], skip: [], full: false }, ["sim"])).toBe("poza --only");
    expect(skipReason("build", { only: null, skip: ["build"], full: false }, ["sim"])).toBe("--skip");
    expect(skipReason("test:rerun", { only: null, skip: [], full: true }, [])).toMatch(/brak pakietów/);
    expect(skipReason("test:rerun", { only: null, skip: [], full: true }, ["sim"])).toBeNull();
    expect(skipReason("test:rerun", { only: null, skip: ["test:rerun"], full: true }, ["sim"])).toBe("--skip");
  });

  it("leaves the full suites of the packages to CI by default: test:rerun only with --pelne or --only (ADR-0122 P20)", () => {
    const running = (argv: string[]): string[] => GATES.filter((g) => skipReason(g, parseArgs(argv), ["sim"]) === null);
    expect(running([])).toEqual(["typecheck", "lint", "depcheck", "code-health", "test:related", "hashes:check", "build"]);
    expect(skipReason("test:rerun", parseArgs([]), ["sim"])).toBe(IN_CI);
    expect(running(["--pelne"])).toContain("test:rerun");
    expect(running(["--only", "test:rerun"])).toEqual(["test:rerun"]);
    expect(running(["--skip", "build"])).not.toContain("test:rerun");
  });
});

const gate = (name: GateState["name"], over: Partial<GateState> = {}): GateState => ({ name, status: "ok", code: 0, seconds: 10, startedAt: 0, log: `/o/${name}.log`, note: null, detail: [], ...over });
const run = (gates: GateState[], over: Partial<RunState> = {}): RunState => ({ pid: 1, startedAt: 0, out: "/o", pkgs: ["sim"], gates, done: true, finishedAt: 95_000, ...over });

describe("the summary", () => {
  it("is one table of gate, code and time, and the failure lines of a failed gate", () => {
    const skip = { status: "skip", code: null, seconds: null } as const;
    const s = run([gate("typecheck"), gate("lint", { status: "fail", code: 1, seconds: 51, detail: ["a.ts:1:1 bad (rule)"] }), gate("test:rerun", { ...skip, note: IN_CI }), gate("build", { ...skip, note: "--skip" })]);
    expect(summaryLines(s, 95_000)).toEqual([
      "gates: PADA (padło 1 z 2, 95 s; pakiety sim; logi /o)",
      "typecheck   0   10 s",
      "lint        1   51 s",
      "test:rerun  -   pominięte (CI), lokalnie --pelne",
      "build       -   pominięta: --skip",
      "--- lint (kod 1): /o/lint.log",
      "  a.ts:1:1 bad (rule)",
    ]);
    expect(exitOf(s)).toBe(1);
    expect(exitOf(run([gate("typecheck")]))).toBe(0);
  });

  it("shows a run that goes on: the gate running with its time, the rest waiting", () => {
    const s = run([gate("typecheck"), gate("lint", { status: "running", code: null, seconds: null, startedAt: 30_000 }), gate("build", { status: "pending", code: null, seconds: null })], { done: false, finishedAt: null });
    expect(summaryLines(s, 42_000)).toEqual(["gates: TRWA (padło 0 z 1, 42 s; pakiety sim; logi /o)", "typecheck  0   10 s", "lint       …   trwa 12 s", "build      …   czeka"]);
  });

  it("holds the failure lines of all gates to DETAIL_MAX, shared fairly, and says how many it left out", () => {
    const many = (n: number): string[] => Array.from({ length: n }, (_, i) => `line ${i}`);
    const blocks = detailBlocks([gate("typecheck", { status: "fail", code: 2, detail: many(100) }), gate("lint", { status: "fail", code: 1, detail: many(4) }), gate("build", { status: "fail", code: 1, detail: many(100) })]);
    const shown = blocks.filter((l) => l.startsWith("  line"));
    expect(shown.length).toBeLessThanOrEqual(DETAIL_MAX);
    expect(shown.length).toBe(10 + 4 + 16);
    expect(blocks).toContain("  … jeszcze 90 linii w logu");
    expect(blocks).toContain("  … jeszcze 84 linii w logu");
  });
});

describe("the wait", () => {
  it("ends when the run is done, its process died, its state never came, or the time ran out", () => {
    const going = run([gate("lint")], { done: false });
    expect(waitStep(run([gate("lint")]), false, 1, 60)).toBe("done");
    expect(waitStep(going, true, 1, 60)).toBe("wait");
    expect(waitStep(going, false, 1, 60)).toBe("dead");
    expect(waitStep(going, true, 60, 60)).toBe("timeout");
    expect(waitStep(null, false, 5, 60)).toBe("wait");
    expect(waitStep(null, false, 30, 60)).toBe("missing");
  });
});
