import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { msOf, withinMs } from "../src/budget.ts";
import { GATE_DEFAULTS, SELECT_DEFAULTS, selectRelated } from "../src/select.ts";
import { root, withCheckout } from "./checkout.ts";

const t = (name: string): string => `packages/p/test/${name}.test.ts`;
const TIMES = "tools/test-time/data/file-times.json";
const READERS = "tools/test-related/data/readers.json";
/** The recorded times of the tests of `p`, in seconds. */
const times = (of: Record<string, number>): string => JSON.stringify({ files: Object.fromEntries(Object.entries(of).map(([n, s]) => [t(n), s * 1000])) });

describe("the choice by time (test:related, G-2206)", () => {
  it("takes the nearest and of the equally near the quickest, and lets a long one make room", () => {
    const ms: Record<string, number> = { far: 1, long: 90, mid: 30, quick: 10 };
    const pick = (budget: number): string[] => withinMs(new Map([["far", 2], ["long", 1], ["mid", 1], ["quick", 1]]), (n) => ms[n]!, budget);
    expect(pick(131)).toEqual(["quick", "mid", "long", "far"]);
    expect(pick(130)).toEqual(["quick", "mid", "long"]);
    expect(pick(129)).toEqual(["quick", "mid", "far"]);
    expect(pick(10)).toEqual(["quick"]);
    expect(pick(9)).toEqual(["far"]);
    expect(withinMs(new Map([["b", 1], ["a", 1]]), () => 1, 1)).toEqual(["a"]);
  });

  it("gives a test without a recorded time the usual one, and none without the file", () => {
    withCheckout({ [TIMES]: times({ a: 1, c: 30, b: 2 }) }, (dir) => {
      const time = msOf(dir)!;
      expect([time(t("a")), time(t("c")), time(t("new"))]).toEqual([1000, 30_000, 2000]);
    });
    withCheckout({ "packages/p/src/a.ts": "" }, (dir) => expect(msOf(dir)).toBeNull());
  });

  const importing = `import "../src/a";`;
  /** `index.ts` is a hub of more than two importers, which the walk stops at. */
  const files: Record<string, string> = {
    "packages/p/src/a.ts": "",
    "packages/p/src/index.ts": `import "./a";`,
    "packages/p/src/other.ts": "",
    [t("aaa-slow")]: importing,
    [t("zzz-quick")]: importing,
    [t("changed")]: "",
    [t("guard")]: importing,
    [t("golden")]: `import "../src";\nexpect(h).toBe("9fb8c152");`,
    [t("past-quick")]: `import "../src";`,
    [t("past-slower")]: `import "../src";`,
    [t("reads-dir")]: "",
    [TIMES]: times({ "aaa-slow": 8, "zzz-quick": 2, changed: 500, guard: 500, golden: 500, "past-quick": 0.3, "past-slower": 0.31, "reads-dir": 500 }),
    [READERS]: JSON.stringify({ readers: [{ reads: "^packages/p/src/", tests: [t("reads-dir"), t("gone")] }], guards: [t("guard")] }),
  };
  const gate = { depth: 3, hub: 2, max: 40, seconds: 10 };

  it("runs the changed, golden and guarding tests and those reading the directory over the budget, and the quick ones past a hub", () => {
    withCheckout(files, (dir) => {
      const all = [t("changed"), t("aaa-slow"), t("golden"), t("guard"), t("zzz-quick"), t("past-quick"), t("reads-dir")];
      const change = ["packages/p/src/a.ts", t("changed")];
      expect(selectRelated(dir, change, gate)).toMatchObject({ chosen: all, reading: [t("reads-dir")] });
      // Under the time of both only the quick one is left of the rest, though its name is the last.
      expect(selectRelated(dir, change, { ...gate, seconds: 9.9 }).chosen).toEqual(all.filter((f) => f !== t("aaa-slow")));
      // A guard the walk does not reach stays, and so does a test of a directory the change is not in.
      const other = selectRelated(dir, [t("changed")], gate);
      expect([other.chosen, other.reading]).toEqual([[t("changed")], []]);
      // A file with no test near it still has the readers of its directory.
      expect(selectRelated(dir, ["packages/p/src/look.txt"], gate)).toMatchObject({ tests: [t("reads-dir")], chosen: [t("reads-dir")], reading: [t("reads-dir")] });
      // By count (`pnpm mutate`, `--max`) nothing of it.
      expect(selectRelated(dir, change, { depth: 3, hub: 2, max: 1 }).chosen).toEqual([t("changed"), t("golden")]);
      expect(selectRelated(dir, ["packages/p/src/look.txt"], { depth: 3, hub: 2, max: 40 }).chosen).toEqual([]);
    });
  });

  it("takes the quick tests past the hubs up to 30 s together, the quickest first", () => {
    const quick = Array.from({ length: 120 }, (_, i) => `q${100 + i}`);
    const many = { "packages/p/src/a.ts": "", "packages/p/src/index.ts": `import "./a";`, [t("near")]: importing, ...Object.fromEntries(quick.map((q) => [t(q), `import "../src";`])), [TIMES]: times({ near: 0.25, ...Object.fromEntries(quick.map((q, i) => [q, i < 60 ? 0.3 : 0.25])) }) };
    withCheckout(many, (dir) => {
      const { chosen } = selectRelated(dir, ["packages/p/src/a.ts"], gate);
      // Sixty of 0.25 s are 15 s, then fifty of 0.3 s; the near one runs anyway and takes none of the 30 s.
      expect(chosen).toHaveLength(111);
      expect(chosen).toContain(t("q219"));
      expect(chosen).not.toContain(t("q155"));
    });
  });

  it("counts files where there are no recorded times, as before", () => {
    const { [TIMES]: _, ...without } = files;
    withCheckout(without, (dir) => expect(selectRelated(dir, ["packages/p/src/a.ts"], { ...gate, max: 1 }).chosen).toEqual([t("aaa-slow"), t("golden")]));
    withCheckout(without, (dir) => expect(selectRelated(dir, ["packages/p/src/look.txt"], gate).chosen).toEqual([t("reads-dir")]));
  });
});

describe("the misses of 20-29.12 in this checkout (test:related, G-2206, G-1888)", () => {
  // #2173: 24 changed files, 511 tests near them; facade2077 was the 97th by its name and held the limit of 2 500 triangles.
  it("runs the limit of the fronts' mesh for the front of Neon Koi", () => {
    const front = ["npr/toon-material-factory", "renderer/babylon-renderer", "renderer/mapcity/facade-frame", "renderer/mapcity/facade2077/plan-near", "renderer/mapcity/facade2077/story-parts", "renderer/mapcity/neon-sources", "renderer/prop-views", "renderer/props"].map((f) => `packages/engine/src/${f}.ts`);
    expect(selectRelated(root, front, GATE_DEFAULTS).chosen).toEqual(expect.arrayContaining(["packages/engine/test/facade2077.test.ts", "tools/glitch-scan/test/glitch-scan.test.ts"]));
  });

  // #2043 added a tool without a self-test, #2052 moved a line a map of `docs/mapa` cites.
  it("runs the tests that list the Python tools and scan the tree", () => {
    expect(selectRelated(root, ["tools/crowd_trial.py"], GATE_DEFAULTS).chosen).toContain("tools/mesh-tools/test/python-selftests.test.ts");
    const { chosen, reading } = selectRelated(root, ["packages/sim/src/systems/vehicle-system.ts"], GATE_DEFAULTS);
    expect(reading).toEqual(expect.arrayContaining(["tools/mapa/test/mapa.test.ts", "tools/test-related/test/select.test.ts", "tools/i18n-scan/test/i18n-scan.test.ts"]));
    expect(chosen).toEqual(expect.arrayContaining([...reading]));
    // The tests that watch for its events, a step farther than its importers, stay (G-1721).
    expect(chosen).toEqual(expect.arrayContaining(["packages/sim/test/police-ram.test.ts", "packages/sim/test/police-siren.test.ts", "packages/sim/test/vehicle-wall-crash.test.ts"]));
  });

  it("chooses by time in the gate and by count with --max", () => {
    const list = (file: string, ...args: string[]): string => execFileSync("node", [join(root, "tools/test-related/src/related.ts"), file, "--list", ...args], { cwd: root, encoding: "utf8" });
    const [tool, hub] = [list("tools/crowd_trial.py"), list("packages/sim/src/index.ts")];
    expect(tool).toContain("python-selftests.test.ts");
    expect([tool, hub].map((text) => text.includes("  not walked through (hubs): "))).toEqual([false, true]);
    expect(list("tools/crowd_trial.py", "--max", "0")).not.toContain("python-selftests.test.ts");
    expect(hub).toContain("run (the nearest and quickest up to 250 s,");
    expect([GATE_DEFAULTS.max, SELECT_DEFAULTS.seconds]).toEqual([40, undefined]);
  });

  it("runs nothing when it chose nothing, not every test", () => {
    withCheckout({ "packages/p/src/a.ts": "", "packages/p/test/a.test.ts": `import "../src/a";` }, (dir) => {
      // Vitest is not there: starting it would end in an error.
      const text = execFileSync("node", [join(root, "tools/test-related/src/related.ts"), "packages/p/src/a.ts", "--max", "0"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      expect(text).toContain("1 test file(s), 0 run (");
    });
  });

  it("gives a reader that waits the whole list", async () => {
    const child = spawn("node", [join(root, "tools/test-related/src/related.ts"), "packages/core/src/index.ts", "--list"], { cwd: root });
    // Read nothing until the child is done with its list: it ended (Z), or 3 s passed.
    const ended = (): boolean => readFileSync(`/proc/${child.pid}/stat`, "utf8").includes(") Z ");
    for (let i = 0; i < 60 && !ended(); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    let text = "";
    child.stdout.on("data", (d: Buffer) => (text += d.toString()));
    await new Promise((done) => child.on("close", done));
    const [head, ...rest] = text.trimEnd().split("\n");
    const run = Number(/(\d+) run \(/.exec(head!)![1]);
    expect(run).toBeGreaterThan(400);
    expect(rest.filter((l) => l.endsWith(".test.ts") || l.endsWith(".test.tsx"))).toHaveLength(run);
  });
});
