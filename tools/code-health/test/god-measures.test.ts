import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sourceDirs } from "../src/classes";
import { DATA_INTERFACES, MEASURES, type MeasureName, type Sizes, compareBaseline, measureDirs, measureFile, nextBaseline, overLimits } from "../src/measures";

/**
 * The ratchet of what the count of methods does not see (ADR-0031, the hunt of 22.12): fields of a class and of an
 * interface, lines a module runs at its top level and modules a file imports. The ones over a limit when it came in
 * are in `god-measures-baseline.json`. A value over its baseline is red (split it), one under it too, until the same
 * commit lowers the baseline: `GOD_BASELINE=update pnpm exec vitest run tools/code-health/test/god` (README).
 */

const ROOT = join(__dirname, "..", "..", "..");
const BASELINE = "tools/code-health/test/god-measures-baseline.json";

const lines = (n: number, line: (i: number) => string): string => Array.from({ length: n }, (_, i) => line(i)).join("\n");
const sizes = (part: Partial<Sizes>): Sizes => ({ classFields: {}, interfaceFields: {}, moduleLines: {}, imports: {}, ...part });
const over = (text: string, path = "a.ts"): Sizes => overLimits([measureFile(path, text)]);

/** A file with `n` of each measure, in every form the measure counts. */
const SAMPLES: Readonly<Record<MeasureName, readonly ((n: number) => string)[]>> = {
  classFields: [
    (n) => `class A { ${lines(n - 2, (i) => `private x${i} = ${i};`)} constructor(private readonly a: X, public b: X, plain: X) {} m() {} f = () => 1; get g() { return 1; } }`,
    (n) => `export const A = class A { ${lines(n, (i) => `static #x${i}?: X;`)} };`,
  ],
  interfaceFields: [
    (n) => `interface A extends B { ${lines(n - 1, (i) => `readonly x${i}?: X;`)} m(): void }`,
    (n) => `interface A { ${lines(n - 1, (i) => `x${i}: X;`)} } interface A { y: { deep: X; deeper: X } }`,
    (n) => `type A = B & { ${lines(n - 1, (i) => `x${i}: X;`)} } & ({ y: X });`,
  ],
  moduleLines: [
    (n) => lines(n, (i) => `run(${i});`),
    (n) => `const session = new Session({\n${lines(n - 2, (i) => `x${i}: ${i},`)}\n});`,
    (n) => `if (a) {\n${lines(n - 3, (i) => `\n// a comment\nx${i}++;`)}\n}\nexport const b = (c ? d() : e) as F;`,
  ],
  imports: [
    (n) => `${lines(n, (i) => `import { x${i} } from "./m${i}";`)}\nimport type { Y } from "./m0";`,
    (n) => `${lines(n - 3, (i) => `import type { X${i} } from "./m${i}";`)}\nimport "./side"; type T = import("./type").T; const f = () => import("./later");`,
  ],
};
const KEY: Readonly<Record<MeasureName, string>> = { classFields: "a.ts#A", interfaceFields: "a.ts#A", moduleLines: "a.ts", imports: "a.ts" };
const LIMIT: Readonly<Record<MeasureName, number>> = { classFields: 20, interfaceFields: 25, moduleLines: 120, imports: 40 };

describe("god measures (ADR-0031)", () => {
  it.each(MEASURES)("%s: at the limit is fine, one more is found and red without a baseline", (m) => {
    for (const sample of SAMPLES[m]) {
      expect(over(sample(LIMIT[m])), sample(LIMIT[m])).toEqual(sizes({}));
      const found = over(sample(LIMIT[m] + 1));
      expect(found, sample(LIMIT[m] + 1)).toEqual(sizes({ [m]: { [KEY[m]]: LIMIT[m] + 1 } }));
      expect(compareBaseline(found, sizes({}))).toEqual([expect.stringMatching(new RegExp(`^${KEY[m]}: ${m} ${LIMIT[m] + 1}, limit ${LIMIT[m]}, baseline none; it grew`))]);
    }
  });

  it("does not take declarations, data and re-exports for running code or for imports", () => {
    const text = [
      lines(50, (i) => `export * from "./m${i}";`),
      `const table = [\n${lines(130, (i) => `row(${i}),`)}\n] as const;`,
      `export const byName = {\n${lines(130, (i) => `x${i}: make(${i}),`)}\n} satisfies T;`,
      `const text = \`\n${lines(130, () => "${line()}")}\n\`;`,
      `export const f = () => {\n${lines(130, (i) => `run(${i});`)}\n};`,
      `function g() {\n${lines(130, (i) => `run(${i});`)}\n}`,
      `const C = class {\n${lines(19, (i) => `x${i} = make();\n\n`)}${lines(130, () => "static { run(); }")}\n};`,
      lines(130, (i) => `let n${i} = -${i};`),
      "let state: X;\nexport default table;",
    ].join("\n");
    expect(over(text)).toEqual(sizes({}));
    expect(measureFile("a.ts", text).moduleLines).toEqual({ "a.ts": 0 });
    expect(measureFile("a.ts", text).imports).toEqual({ "a.ts": 0 });
  });

  it("leaves the tables of data out, each in its own measure only", () => {
    const [table = ""] = DATA_INTERFACES;
    const [path = "", name = ""] = table.split("#");
    const fields = lines(26, (i) => `x${i}: X;`);
    expect(over(`interface ${name} { ${fields} } interface Other { ${fields} }`, path)).toEqual(sizes({ interfaceFields: { [`${path}#Other`]: 26 } }));
    const run = lines(121, (i) => `const x${i} = yard(${i});`);
    for (const p of ["packages/sim/src/content/a/index.ts", "tools/osm-import/src/corrections.ts", "tools/osm-import/src/corrections-ck.ts"]) expect(over(run, p), p).toEqual(sizes({}));
    for (const p of ["packages/sim/src/world/content/a.ts", "tools/osm-import/src/correct.ts"]) expect(over(run, p), p).toEqual(sizes({ moduleLines: { [p]: 121 } }));
  });

  it("is red when a value grows over its baseline, and when it falls without the baseline", () => {
    const base = sizes({ imports: { "a.ts": 50 } });
    expect(compareBaseline(base, base)).toEqual([]);
    expect(compareBaseline(sizes({ imports: { "a.ts": 51 } }), base)).toEqual([expect.stringMatching(/^a\.ts: imports 51, limit 40, baseline 50; it grew/)]);
    expect(compareBaseline(sizes({ imports: { "a.ts": 49 } }), base)).toEqual([expect.stringMatching(/^a\.ts: imports 49, baseline 50; it fell.*GOD_BASELINE=update/)]);
    expect(compareBaseline(sizes({}), base)).toEqual([expect.stringMatching(/^a\.ts: imports within 40, baseline 50; it fell/)]);
  });

  it("an update lowers and drops values of main's baseline, and never raises or adds one", () => {
    const main = sizes({ imports: { "same.ts": 50, "lower.ts": 50, "gone.ts": 50, "higher.ts": 50 } });
    const found = sizes({ imports: { "same.ts": 50, "lower.ts": 45, "higher.ts": 55, "new.ts": 41 } });
    const next = nextBaseline(found, main);
    expect(next).toEqual(sizes({ imports: { "same.ts": 50, "lower.ts": 45, "higher.ts": 50 } }));
    expect(compareBaseline(found, next).map((l) => l.split(":")[0])).toEqual(["higher.ts", "new.ts"]);
    expect(nextBaseline(found, null)).toBe(found);
  });
});

/** The baseline of `origin/main`, not of this tree: here it may hold the marks of a conflict. `null` when main has none. */
const mainBaseline = (): Sizes | null => {
  try {
    return JSON.parse(execFileSync("git", ["show", `origin/main:${BASELINE}`], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })) as Sizes;
  } catch {
    return null;
  }
};

describe("god measures of the source", () => {
  const dirs = sourceDirs(ROOT);
  const file = join(ROOT, BASELINE);
  if (process.env.GOD_BASELINE === "update") writeFileSync(file, `${JSON.stringify(nextBaseline(measureDirs(ROOT, dirs), mainBaseline()), null, 2)}\n`);
  const baseline = JSON.parse(readFileSync(file, "utf8")) as Sizes;
  const heldUnder = (dir: string): Sizes => sizes(Object.fromEntries(MEASURES.map((m) => [m, Object.fromEntries(Object.entries(baseline[m]).filter(([key]) => key.startsWith(`${dir}/`)))])));

  // A test a directory: the 12 MB of the source in one test took 12 s of its 20 on a loaded machine (22.12).
  it.each(dirs)("%s is within the limits or as in the baseline, which only falls", (dir) => {
    const problems = compareBaseline(measureDirs(ROOT, [dir]), heldUnder(dir));
    expect(problems, problems.join("\n")).toEqual([]);
  });

  it("the baseline names nothing outside these directories", () => {
    const keys = MEASURES.flatMap((m) => Object.keys(baseline[m]));
    expect(keys.filter((key) => !dirs.some((dir) => key.startsWith(`${dir}/`)))).toEqual([]);
  });
});
