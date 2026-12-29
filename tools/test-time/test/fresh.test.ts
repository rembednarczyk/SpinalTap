import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TestSpecification, Vitest } from "vitest/node";
import { type Known, estimateFile, neighbours } from "../src/estimate.ts";
import { FRESH_MAIN_RUNS, FRESH_OWN_RUNS, firstWithTimes, freshTimes, outputOf, packFresh, unpackFresh } from "../src/fresh.ts";
import TimeSequencer from "../src/sequencer.ts";
import { EVEN_SHARE, evenOut, readSplitTimes, SPLIT_TIMES_PATH } from "../src/split.ts";
import type { TimesFile } from "../src/times.ts";

/** The newest times in the shards' split (decision of the user 28.12): where they come from, what they move, and every file still once. */

const dirs: string[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const run = (files: Record<string, number>): TimesFile => ({ files: Object.fromEntries(Object.entries(files).map(([f, ms]) => [f, { ms, importMs: 0 }])) });

describe("the newest times", () => {
  it("are main's medians; the change's own run counts for its new, changed and slowed files alone", () => {
    const main = [run({ a: 10_000, b: 10_000, c: 10_000, d: 10_000 }), run({ a: 12_000, b: 12_000, c: 12_000, d: 12_000 }), run({ a: 14_000, b: 14_000, c: 14_000, d: 14_000 })].map((r) => [r]);
    const own = [[run({ a: 11_000, b: 11_000, c: 40_000, fresh: 492_000 })]];
    expect(freshTimes(main, own, new Set(["b"]))).toEqual({ a: 12_000, b: 11_000, c: 40_000, d: 12_000, fresh: 492_000 });
  });

  it("take the own time of the newest run that has the file", () => {
    expect(freshTimes([[run({ a: 1 })]], [[run({ x: 5000 })], [run({ x: 9000, y: 7000 })]], new Set())).toEqual({ a: 1, x: 5000, y: 7000 });
  });

  it("bring a slow runner's times to main's pace", () => {
    const usual = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`f${i}`, 10_000]));
    const slow = Object.fromEntries(Object.keys(usual).map((f) => [f, 20_000]));
    expect(freshTimes([[run(usual)]], [[run({ ...slow, fresh: 100_000 })]], new Set()).fresh).toBe(50_000);
    const other = Object.fromEntries(Object.keys(usual).map((f) => [`g${f}`, 10_000]));
    // The one of main's two runs that met a slow machine does not raise the median.
    expect(freshTimes([[run({ ...usual, ...other })], [run({ ...slow, ...other })], [run(usual), run(other)]], [], new Set()).f0).toBe(10_000);
  });

  it("pass packed as one value; a broken, an empty or no value is no time", () => {
    const f = { runs: [1, 2], files: { "a.test.ts": 12 } };
    expect(unpackFresh(packFresh(f))).toEqual(f);
    for (const bad of [undefined, "", "zepsute", packFresh(f).slice(0, 20), packFresh({ runs: [], files: {} }), packFresh({ runs: [], files: { a: -1 } })]) expect(unpackFresh(bad)).toBeNull();
  });

  it("go out only with a run of main and when they fit one value", () => {
    // Names that do not pack: some 60 characters a file.
    const many = (n: number) => ({ runs: [1], files: Object.fromEntries(Array.from({ length: n }, (_, i) => [createHash("sha256").update(String(i)).digest("base64"), i])) });
    const [small, large] = [many(1200), many(2600)];
    expect([packFresh(small).length > 55_000, packFresh(large).length < 250_000]).toEqual([true, true]);
    expect(outputOf(1, small)).toBe(packFresh(small));
    expect([outputOf(1, large), outputOf(0, small), outputOf(1, { runs: [1], files: {} })]).toEqual([null, null, null]);
  });

  it("look past the runs without times and stop at the count", async () => {
    const asked: number[] = [];
    const runs = (...ids: number[]) => ids.map((id) => ({ id }));
    const fetch = async ({ id }: { readonly id: number }): Promise<TimesFile[]> => {
      asked.push(id);
      return id % 2 === 0 ? [run({ a: id })] : [];
    };
    expect((await firstWithTimes(runs(1, 2, 3, 4, 5, 7, 8, 9, 10, 12), 3, fetch)).map((r) => r.id)).toEqual([2, 4, 8]);
    expect(asked).not.toContain(13);
    asked.length = 0;
    for (const count of [FRESH_MAIN_RUNS, FRESH_OWN_RUNS]) expect((await firstWithTimes(runs(2, 4, 6, 8, 10, 12, 14), count, fetch)).map((r) => r.id)).toEqual([2, 4, 6]);
    expect(asked).not.toContain(14);
  });
});

describe("the estimate of a file nobody has timed", () => {
  const known: Known[] = [
    { path: "packages/engine/test/arm-room.test.ts", ms: 100_000, bytes: 1000 },
    { path: "packages/engine/test/arm-rest.test.ts", ms: 60_000, bytes: 1000 },
    { path: "packages/engine/test/arm-poses.test.ts", ms: 80_000, bytes: 1000 },
    { path: "packages/engine/test/sky.test.ts", ms: 10, bytes: 1000 },
    { path: "packages/ui/test/arm-clip.test.ts", ms: 1, bytes: 1000 },
  ];
  it("is its size at the pace of its neighbours by name, else of its package", () => {
    expect(neighbours("packages/engine/test/arm-clip.test.ts", known).map((k) => k.ms)).toEqual([100_000, 60_000, 80_000]);
    expect(estimateFile("packages/engine/test/arm-clip.test.ts", 500, known)).toBe(40_000);
    // Two of a name are too few: the package's.
    expect(neighbours("packages/engine/test/arm-clip.test.ts", known.slice(1))).toHaveLength(3);
    expect(neighbours("packages/engine/test/arm-clip.test.ts", known.slice(1)).at(-1)!.ms).toBe(10);
    expect(neighbours("packages/engine/test/zoo.test.ts", known)).toHaveLength(4);
    // A timed file is no neighbour of its own: two are left of the name, so the package's three.
    expect(neighbours("packages/engine/test/arm-room.test.ts", known).map((k) => k.ms)).toEqual([60_000, 80_000, 10]);
    expect(estimateFile("packages/sim/test/zoo.test.ts", 500, known)).toBe(0);
  });

  it("is nearer the truth than the median on the committed times", () => {
    const read = readSplitTimes(SPLIT_TIMES_PATH);
    if (!("times" in read)) throw new Error(read.reason);
    const all = Object.entries(read.times.files).flatMap(([path, ms]): Known[] => {
      const bytes = statSync(path, { throwIfNoEntry: false })?.size;
      return bytes ? [{ path, ms, bytes }] : [];
    });
    const sorted = all.map((k) => k.ms).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)]!;
    const some = all.filter((_, i) => i % 7 === 0);
    const errorOf = (guess: (k: Known) => number): number => some.reduce((s, k) => s + Math.abs(guess(k) - k.ms), 0);
    expect(errorOf((k) => estimateFile(k.path, k.bytes, all))).toBeLessThan(errorOf(() => median));
  });
});

describe("the correction of the committed split", () => {
  const items = (ms: readonly number[]) => ms.map((m, i) => ({ key: `f${i}`, ms: m }));

  it("leaves shards apart by the slack and moves a file past it", () => {
    // Mean 1000: the slack is 50 ms.
    expect(EVEN_SHARE).toBe(0.05);
    expect(evenOut([0, 0, 1], items([1000, 25, 975]), 2).moved).toEqual([]);
    expect(evenOut([0, 0, 1], items([999, 27, 974]), 2)).toEqual({ shardOf: [0, 1, 1], loads: [999, 1001], moved: [1] });
  });

  it("sends the file nearest half the gap, not many small ones, and stops when a move would not help", () => {
    const r = evenOut([0, 0, 0, 0, 1], items([400, 90, 10, 300, 180]), 2);
    expect(r).toEqual({ shardOf: [0, 0, 0, 1, 1], loads: [500, 480], moved: [3] });
    expect(evenOut([0, 1], items([900, 100]), 2)).toEqual({ shardOf: [0, 1], loads: [900, 100], moved: [] });
  });
});

describe("the shards of one run", () => {
  const PATHS = Array.from({ length: 90 }, (_, i) => `packages/p${i % 4}/test/f${String(i).padStart(2, "0")}.test.ts`);
  const committed = Object.fromEntries(PATHS.slice(0, 80).map((p, i) => [p, ((i * 7919) % 97) * 300 + 100]));

  const shardsWith = async (fresh: string | undefined, paths: readonly string[], onDisk: Readonly<Record<string, number>> = {}): Promise<{ parts: string[][]; log: string }> => {
    const root = mkdtempSync(join(tmpdir(), "fresh-split-"));
    dirs.push(root);
    for (const [path, bytes] of Object.entries(onDisk)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), " ".repeat(bytes));
    }
    writeFileSync(join(root, "times.json"), JSON.stringify({ runs: [], files: committed }));
    vi.stubEnv("TEST_TIME_SPLIT", join(root, "times.json"));
    vi.stubEnv("TEST_TIME_FRESH", fresh ?? "");
    let log = "";
    const parts = await Promise.all(
      Array.from({ length: 7 }, async (_, s) => {
        const ctx = { config: { root, shard: { index: s + 1, count: 7 } }, logger: { log: (l: string) => (log = l) } } as unknown as Vitest;
        // Each shard lists the files in an order of its own.
        const own = [...paths.slice(s * 5), ...paths.slice(0, s * 5)];
        const mine = await new TimeSequencer(ctx).shard(own.map((p) => ({ moduleId: join(root, p), project: { name: "shared" } }) as unknown as TestSpecification));
        return mine.map((m) => m.moduleId.slice(root.length + 1));
      }),
    );
    return { parts, log };
  };

  it("hold every file exactly once with times missing, of removed files and of new ones", async () => {
    const files: Record<string, number> = { "packages/p0/test/removed.test.ts": 90_000 };
    PATHS.forEach((p, i) => (i % 3 === 0 ? undefined : (files[p] = i === 85 ? 492_000 : ((i * 104_729) % 89) * 500)));
    const paths = PATHS.filter((_, i) => i !== 7 && i !== 40);
    const { parts, log } = await shardsWith(packFresh({ runs: [5, 4], files }), paths);
    expect(parts.flat().sort()).toEqual([...paths].sort());
    expect(log).toMatch(/[1-9]\d* moved by the newest times \(runs 5, 4\)/);
    // The new file of 492 s, more than a shard's share, is not kept beside a full shard's others.
    const heavy = parts.find((p) => p.includes(PATHS[85]!))!;
    expect(heavy.reduce((s, p) => s + (files[p] ?? committed[p] ?? 0), 0)).toBeLessThan(500_000);
  });

  it("make room for a file nobody has timed by its size and its neighbours", async () => {
    const timed = ["packages/x/test/arm-a.test.ts", "packages/x/test/arm-b.test.ts", "packages/x/test/arm-c.test.ts"];
    const added = "packages/x/test/arm-new.test.ts";
    const files = { ...committed, ...Object.fromEntries(timed.map((p) => [p, 1000])) };
    const onDisk = { ...Object.fromEntries(timed.map((p) => [p, 10])), [added]: 5000 };
    const { parts, log } = await shardsWith(packFresh({ runs: [1], files }), [...PATHS.slice(0, 80), ...timed, added], onDisk);
    // 5000 bytes at 100 ms a byte: 500 s, more than a shard's share of the rest, so it is left alone.
    expect(parts.find((p) => p.includes(added))).toEqual([added]);
    expect(log).toContain("500.0");
  });

  it("stay as committed without the newest times, or with a value no shard can read", async () => {
    const plain = await shardsWith(undefined, PATHS);
    expect(plain.log).toContain("no newest times");
    expect((await shardsWith("zepsute", PATHS)).parts.map((p) => [...p].sort())).toEqual(plain.parts.map((p) => [...p].sort()));
    expect(plain.parts.flat().sort()).toEqual([...PATHS].sort());
  });

  it("get their times from one output of the job before them, and a cancelled shard leaves its own (ci.yml)", () => {
    const ci = readFileSync(".github/workflows/ci.yml", "utf8");
    expect(ci).toContain("times: ${{ steps.times.outputs.times }}");
    expect(ci).toContain("TEST_TIME_FRESH: ${{ needs.changes.outputs.times }}");
    expect(ci).toMatch(/if: failure\(\) \|\| cancelled\(\)\n\s+with:\n\s+name: split-times-/);
  });
});
