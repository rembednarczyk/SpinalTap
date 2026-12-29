import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ChangedSource } from "../src/auto.ts";
import { LINES_MAX_DEFAULT, parseMutateArgs } from "../src/args.ts";
import { chooseLines, lineMutations, linesPlan, linesPlanLines, lineText, onceAround, PER_LINE, survivorLines } from "../src/logic.ts";
import { outcomeOf, type MutationRow } from "../src/outcome.ts";
import { workOf, type Work } from "../src/plan.ts";
import { runMutations, type Ports } from "../src/runs.ts";
import { applyMutation, keyOf, parseSpec, specJson } from "../src/spec.ts";
import { typedFiles } from "../src/typed.ts";

/** `pnpm mutate --auto-linie` (decision of the user 28.12): the mutations of the changed lines' logic, on a small typed project. */

const root = mkdtempSync(join(tmpdir(), "dowod-linie-"));
const write = (path: string, text: string): void => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
const git = (...args: string[]): string => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd: root, encoding: "utf8" }).trim();

const HEAD = `import { hold } from "./hold";
declare const console: { log(...xs: unknown[]): void };
declare function fade(x: number, on: boolean, name: string): void;
declare function pay(): Promise<void>;
interface Deps { readonly near: number; readonly far?: number; readonly on: boolean; readonly name: string }
export const LIMIT = 3;
`;

const texts = new Map<string, string>();
/** The mutations of the lines after `HEAD`, all of them changed, as `<było> → <jest>`. */
const of = (path: string, max = 100, code = texts.get(path)!): string[] => {
  const first = HEAD.split("\n").length;
  const source: ChangedSource = { path, source: code, changed: new Set(code.split("\n").map((_, i) => i + 1).filter((n) => n >= first)) };
  return chooseLines([source], typedFiles(root, new Map([[path, code]])), max, []).run.map((m) => lineText(m).slice(lineText(m).indexOf(" ") + 1));
};
let n = 0;
const mutate = (code: string): string[] => {
  const path = `packages/a/src/case${n++}.ts`;
  texts.set(path, HEAD + code);
  write(path, HEAD + code);
  return of(path);
};

beforeAll(() => {
  write("packages/a/tsconfig.json", JSON.stringify({ compilerOptions: { strict: true, noUnusedLocals: true, target: "ES2022", lib: ["ES2022"], module: "ESNext", moduleResolution: "Bundler", types: [], noEmit: true }, include: ["src"] }));
  write("packages/a/src/hold.ts", "export const hold = (x: number): boolean => x > 1;\n");
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("the mutators", () => {
  it("take a clause out of a condition at a time, and a single condition both ways", () => {
    expect(mutate("export const f = (d: Deps): number => {\n  if (d.on && d.near < 2) return 1;\n  if (d.on || d.near < 2) return 1;\n  return d.on ? 2 : 3;\n};")).toEqual([
      "d.on → true", "d.near < 2 → true", "d.on → false", "d.near < 2 → false", "d.on → true", "d.on → false",
    ]);
  });

  it("never make a loop endless", () => {
    expect(mutate("export const f = (d: Deps): void => {\n  let i = 0;\n  while (i < d.near)\n    i = i + 1;\n  for (let k = 0; hold(k); k += 1)\n    i = k;\n};")).toEqual(["i < d.near → false", "< → <=", "+ → -", "k → 0"]);
  });

  it("remove a call without a result and leave a logged line, an error's words and texts alone", () => {
    expect(mutate("export const f = async (d: Deps): Promise<void> => {\n  await pay();\n  console.log(d.near + 1, d.on);\n  if (d.near === LIMIT) throw new Error(`za ${d.near + 1}`);\n};\nexport const g = () => pay();")).toEqual([
      "await pay(); → (usunięte)", "d.near === LIMIT → true", "d.near === LIMIT → false", "pay() → undefined",
    ]);
  });

  it("change a number or a boolean handed over, found by its type, also as a field; no text", () => {
    expect(mutate("export const f = (d: Deps): boolean => {\n  const x = fade(\n    d.near,\n    !d.on,\n    d.name,\n  );\n  const y = [fade(0,\n    true, \"a\")];\n  return hold(d.far ?? 1);\n};")).toEqual([
      "d.near → 0", "!d.on → d.on", "0 → 1", "true → false", "hold(d.far ?? 1) → !hold(d.far ?? 1)", "d.far ?? 1 → 0",
    ]);
    expect(mutate("declare function set(o: { size: number; on: boolean; name: string }): number;\nexport const v = (d: Deps): number => set({\n  size: d.near,\n  on: d.on,\n  name: d.name,\n});")).toEqual(["d.near → 0", "d.on → !d.on"]);
  });

  it("move a boundary, turn an equality, a result and arithmetic round; joined texts stay", () => {
    expect(mutate("export const a = (d: Deps) => ({\n  p: d.near >= 2,\n  q: d.near === 2,\n  r: d.near * 2,\n  s: d.name + 1,\n  t: Math.max(0, d.near) - 1,\n});\nexport const b = (d: Deps): boolean => d.near !== 2;")).toEqual([
      ">= → >", "=== → !==", "* → /", "- → +", "d.near !== 2 → !(d.near !== 2)",
    ]);
  });

  it("leave types, imports, constants of a number and unchanged lines alone", () => {
    expect(mutate("export type T = (x: number) => boolean;\nexport const STEP = 4;\nexport const word = \"a < b\"; // a && b")).toEqual([]);
    const code = HEAD + "export const f = (d: Deps): number => (d.on ? 1 : 2);\n";
    write("packages/a/src/still.ts", code);
    expect(chooseLines([{ path: "packages/a/src/still.ts", source: code, changed: new Set([1]) }], typedFiles(root, new Map([["packages/a/src/still.ts", code]])), 40, []).run).toEqual([]);
  });
});

describe("the choice", () => {
  const plan = (code: string, max: number, path = "packages/a/src/choice.ts") => {
    write(path, HEAD + code);
    const source = HEAD + code;
    return chooseLines([{ path, source, changed: new Set(source.split("\n").map((_, i) => i + 1).slice(HEAD.split("\n").length - 1)) }], typedFiles(root, new Map([[path, source]])), max, []);
  };

  it("leaves out and counts what the type check refuses", () => {
    const p = plan("export const f = (d: Deps): number => {\n  if (d.far !== undefined) return LIMIT * d.far;\n  return 0;\n};", 40);
    expect(p.run.map((m) => m.now)).toEqual(["false", "/"]);
    expect(p.refused.map((r) => [r.mutant.now, r.why.slice(0, 7)])).toEqual([["true", "TS18048"]]);
    // Without its guard the code after it is refused; the same code in the branch never run is not.
    const guard = plan("export const f = (d: Deps): number => {\n  if (d.far === undefined) return 0;\n  return -d.far;\n};", 40);
    expect([guard.run.map((m) => m.now), guard.refused.map((r) => r.mutant.now)]).toEqual([["true"], ["false"]]);
  });

  it("takes two a line at most and the wiring first when --max cuts", () => {
    const code = "export const f = (d: Deps): number => {\n  const a = d.near * 2;\n  fade(a, d.on, d.name);\n  return a;\n};";
    expect(PER_LINE).toBe(2);
    const all = plan(code, 40);
    expect([all.run.map((m) => m.kind), all.overLine, all.overMax.length]).toEqual([["działanie", "wywołanie", "argument"], 1, 0]);
    expect([plan(code, 3).overMax.length, plan(code, 2).run.map((m) => m.kind), plan(code, 2).overMax.map((m) => m.kind)]).toEqual([0, ["wywołanie", "argument"], ["działanie"]]);
  });

  it("counts the changed shader lines it does not mutate", () => {
    const p = { ...plan("export const GLSL = `\n  uniform float uFade;\n\n  void main() { gl_FragColor = vec4(uFade); }\n`;\nexport const prose = \"mix it in return\";", 40), baseRef: "b", baseSha: "1".repeat(40), sha: "2".repeat(40) };
    expect(p.shader).toEqual([{ file: "packages/a/src/choice.ts", lines: 4 }]);
    expect(linesPlanLines(p).at(-1)).toContain("zmienione linie shadera (GLSL) bez żadnej mutacji: 4 (packages/a/src/choice.ts: 4)");
  });

  it("finds a text that is once in the file, by the lines around it", () => {
    const s = "a();\nb();\na();\nc();\na();\n";
    expect(s.slice(...onceAround(s, 5, 9))).toBe("b();");
    const [x, y] = onceAround(s, 10, 14);
    expect([s.slice(x, y), s.split(s.slice(x, y)).length - 1]).toEqual(["b();\na();\nc();", 1]);
    expect(onceAround("aaa", 1, 2)).toEqual([0, 3]);
    expect(onceAround("x();\ny();\nx();", 10, 14)).toEqual([5, 14]);
  });

  it("without a tsconfig.json reads the types off the text alone, and says so", () => {
    const [path, source] = ["free/b.ts", "const n = <number>(0 as unknown);\nconst r = [f(\n  -2,\n  true,\n  n,\n  7,\n)];\n"];
    const p = chooseLines([{ path, source, changed: new Set([1, 2, 3, 4, 5, 6]) }], typedFiles(root, new Map([[path, source]])), 40, []);
    expect([p.run.map((m) => `${m.was} → ${m.now}`), p.untyped]).toEqual([["-2 → 0", "true → false", "7 → 0"], [path]]);
  });

  it("cuts a long text to 70 characters in the report", () => {
    const [found] = plan(`export const f = (d: Deps): void => {\n  fade(d.near, d.on, "${"x".repeat(120)}");\n};`, 1).run;
    expect(/fade.*…/.exec(lineText(found!))![0]).toHaveLength(71);
  });

  it("does not repeat a mutation of the caller's file, and names each without a comma", () => {
    const path = "packages/a/src/own.ts";
    const source = HEAD + "export const f = (d: Deps): void => {\n  fade(d.near, d.on, d.name);\n  fade(d.near, d.on, d.name);\n};";
    write(path, source);
    const input = [{ path, source, changed: new Set([8, 9]) }];
    const whole = chooseLines(input, typedFiles(root, new Map([[path, source]])), 40, []);
    const ms = lineMutations(whole, []);
    expect(ms.map((m) => m.name)).toEqual(["own.ts:8 wywołanie", "own.ts:8 argument", "own.ts:9 wywołanie", "own.ts:9 argument"]);
    expect(ms.every((m) => "source" in applyMutation(source, m.text, m.replacement) && m.line?.symbol === "f")).toBe(true);
    const again = chooseLines(input, typedFiles(root, new Map([[path, source]])), 40, [{ ...ms[0]!, expected: "przechodzi" }]);
    expect([again.covered.length, again.run.some((m) => m.line === 8 && m.kind === "wywołanie")]).toEqual([1, false]);
  });
});

describe("the command", () => {
  it("reads the diff, prints every mutation and its tests, and runs nothing (--lista)", () => {
    rmSync(join(root, "packages/a/src"), { recursive: true });
    write("packages/a/src/hold.ts", "export const hold = (x: number): boolean => x > 1;\n");
    write("packages/a/src/gen.generated.ts", "export const g = 1;\n");
    git("init", "-q");
    git("add", ".");
    git("commit", "-qm", "base");
    const base = git("rev-parse", "HEAD");
    write("packages/a/src/hold.ts", "export const hold = (x: number): boolean => x > 1 && x < 5;\n");
    write("packages/a/src/gen.generated.ts", "export const g = [1].some((x) => x > 1);\n");
    write("packages/a/test/hold.test.ts", "import { hold } from \"../src/hold\";\nhold(1);\n");
    git("add", ".");
    git("commit", "-qm", "head");
    const p = linesPlan(root, { base, max: 40 }, git("rev-parse", "HEAD"), []);
    expect([p.files, p.lines, p.run.map(lineText)]).toEqual([1, 1, ["packages/a/src/hold.ts:1 x > 1 → true", "packages/a/src/hold.ts:1 x < 5 → true"]]);
    const r = spawnSync(process.execPath, [resolve("tools/dowod/src/mutate.ts"), "--auto-linie", "--auto-progi", "--lista", "--base", base], { cwd: root, encoding: "utf8" });
    expect([r.status, r.stderr]).toEqual([0, ""]);
    // In this process too: the tests related to `plan.ts` are the ones that import it.
    const args = ["--auto-linie", "--auto-progi", "--base", base];
    const work = workOf(parseMutateArgs(args), root, git("rev-parse", "HEAD")) as Work;
    expect([work.whole.mutations.map((m) => m.tests), work.lines.some((l) => l.startsWith("testy"))]).toEqual([[[], []], false]);
    expect((workOf(parseMutateArgs([...args, "--testy", "t/a.test.ts"]), root, git("rev-parse", "HEAD")) as Work).now.mutations[0]!.tests).toEqual(["t/a.test.ts"]);
    // Without `--testy` the tests of the caller's own file hold the automatic mutations too.
    write("own.json", JSON.stringify({ testy: ["t/b.test.ts"], mutacje: [{ nazwa: "own", plik: "packages/a/src/hold.ts", tekst: "hold", zamiana: "held" }] }));
    const own = workOf(parseMutateArgs([join(root, "own.json"), ...args]), root, git("rev-parse", "HEAD")) as Work;
    expect(own.now.mutations.map((m) => m.tests)).toEqual([["t/b.test.ts"], ["t/b.test.ts"], ["t/b.test.ts"]]);
    expect(r.stdout).toContain("auto-progi:");
    expect(r.stdout).toContain("  warunek: packages/a/src/hold.ts:1 x > 1 → true");
    expect(r.stdout).toContain("- packages/a/src/hold.ts hold: 1, użycia po nazwie: packages/a/test/hold.test.ts; packages/a/test/hold.test.ts");
  });

  it("has its own --max, runs without a file and beside --auto-progi", () => {
    expect([LINES_MAX_DEFAULT, parseMutateArgs(["--auto-linie"]).lines?.max, parseMutateArgs(["--auto-linie"]).auto]).toEqual([40, 40, null]);
    const both = parseMutateArgs(["--auto-linie", "--auto-progi", "--ci", "--po", "a.json"]);
    expect([both.auto?.max, both.lines?.max, both.ci?.machines, both.after]).toEqual([20, 40, 8, ["a.json"]]);
    expect(parseMutateArgs(["--auto-linie", "--max", "7", "--lista"]).lines).toEqual({ base: "origin/main", tests: [], list: true, max: 7 });
  });
});

describe("what the run says", () => {
  const mark = (name: string) => ({ name, file: "src/a.ts", text: name, replacement: "x", tests: [], expected: "pada" as const, line: { text: `src/a.ts:1 ${name} → x`, symbol: "f" } });
  const report = (state: "passed" | "failed", tests = 1) => outcomeOf({ success: state === "passed", numTotalTests: tests, testResults: [{ name: "t/a.test.ts", status: state, message: tests === 0 ? "SyntaxError: x" : null, assertionResults: tests === 0 ? [] : [{ fullName: "a", status: state, failureMessages: state === "failed" ? ["AssertionError: x"] : [] }] }] });
  const row = (name: string, outcome: MutationRow["outcome"], baselineFails: string[] = []): MutationRow => ({ name, file: "src/a.ts", expected: "pada", outcome, baselineFails, seconds: 1, tests: [] });

  it("names a survivor by its line, and counts a file that did not load or no answer apart from a caught one", () => {
    const names = ["żywa", "wykryta", "ładowanie", "błąd", "baza"];
    const rows = [row("żywa", report("passed")), row("wykryta", report("failed")), row("ładowanie", report("failed", 0)), row("błąd", outcomeOf(null)), row("baza", report("failed"), ["t/a.test.ts"]), row("cudza", report("passed"))];
    expect(survivorLines(rows, names.map(mark))).toEqual([
      "src/a.ts:1 żywa → x przeżywa",
      "src/a.ts:1 ładowanie → x nierozstrzygnięta: pada (ładowanie)",
      "src/a.ts:1 błąd → x nierozstrzygnięta: błąd",
      "src/a.ts:1 baza → x nierozstrzygnięta: test pada też bez mutacji",
      "auto-linie: 5 mutacji, wykryte przez test: 1, przeżywa: 1, nierozstrzygnięte: 3",
    ]);
    expect(survivorLines(rows, [])).toEqual([]);
  });

  it("travels to GitHub's machines with its mark, and its declaration's importers bring their tests", async () => {
    const parsed = parseSpec(specJson({ description: "", mutations: [mark("a")] }));
    if (!("spec" in parsed)) throw new Error(parsed.errors.join());
    expect(parsed.spec.mutations[0]).toEqual(mark("a"));
    expect(keyOf(parsed.spec.mutations[0]!)).toBe(keyOf(mark("a")));
    const asked: unknown[] = [];
    write("copy/src/a.ts", "a");
    const ports = { open: () => ({ dir: join(root, "copy") }), reset: () => undefined, close: () => undefined, restore: () => undefined, runTests: async () => report("passed"), relatedTests: (_c, files, constants) => (asked.push([files, constants]), ["t/a.test.ts"]) } satisfies Ports;
    await runMutations(parsed.spec, ports, { baseline: false });
    expect(asked).toEqual([[["src/a.ts"], [{ file: "src/a.ts", name: "f" }]]]);
  });
});
