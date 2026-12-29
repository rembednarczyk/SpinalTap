import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { formatSplitTimes, loads, medianTimes } from "../src/refresh.ts";
import { FILE_MAX_MS, SPLIT_TIMES_PATH, estimateMs, longFiles, readSplitTimes, splitByHash, splitByTime, wallOf } from "../src/split.ts";
import type { Times } from "../src/times.ts";

/** The split of the unit shards by recorded times (ADR-0109): LPT, the same on every shard. */

const items = (paths: readonly string[]) => paths.map((p) => ({ key: p, path: p }));
const shardsOf = (paths: readonly string[], shardOf: readonly number[], count: number): string[][] =>
  Array.from({ length: count }, (_, s) => paths.filter((_, i) => shardOf[i] === s));

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("split by time (LPT)", () => {
  it("packs the longest first into the least loaded shard: an even split of the example", () => {
    const times = { a: 10, b: 9, c: 8, d: 3, e: 2, f: 1 };
    const paths = Object.keys(times);
    const split = splitByTime(items(paths), times, 3);
    expect(split.loads).toEqual([11, 11, 11]);
    expect(shardsOf(paths, split.shardOf, 3)).toEqual([["a", "f"], ["b", "e"], ["c", "d"]]);
  });

  it("spreads the heavy files that a split by count keeps together", () => {
    // Three heavy files and nine light ones: three files a shard by count may put all three heavy in one.
    const times: Record<string, number> = { h1: 200, h2: 150, h3: 120 };
    for (let i = 0; i < 9; i++) times[`l${i}`] = 10;
    const split = splitByTime(items(Object.keys(times)), times, 3);
    const heavy = ["h1", "h2", "h3"].map((h) => split.shardOf[Object.keys(times).indexOf(h)]);
    expect(new Set(heavy).size).toBe(3);
    expect(Math.max(...split.loads) - Math.min(...split.loads)).toBeLessThanOrEqual(200);
  });

  it("is the same split whatever the order of the files, so every shard computes the same", () => {
    const times: Record<string, number> = {};
    const paths = Array.from({ length: 60 }, (_, i) => `packages/p${i % 7}/test/f${i}.test.ts`);
    paths.forEach((p, i) => (times[p] = ((i * 7919) % 97) * 100 + (i % 3 === 0 ? 5000 : 0)));
    const a = splitByTime(items(paths), times, 3);
    const shuffled = [...paths].reverse().sort((x, y) => (x.length % 3) - (y.length % 3));
    const b = splitByTime(items(shuffled), times, 3);
    const byPath = (ps: readonly string[], shardOf: readonly number[]) => Object.fromEntries(ps.map((p, i) => [p, shardOf[i]]));
    expect(byPath(shuffled, b.shardOf)).toEqual(byPath(paths, a.shardOf));
    expect(b.loads).toEqual(a.loads);
  });

  it("puts every file in exactly one shard, for any count", () => {
    const times: Record<string, number> = {};
    const paths = Array.from({ length: 41 }, (_, i) => `f${i}`);
    paths.forEach((p, i) => (times[p] = (i * 37) % 11));
    for (const count of [1, 2, 3, 4, 7, 50]) {
      const split = splitByTime(items(paths), times, count);
      const all = shardsOf(paths, split.shardOf, count).flat();
      expect(all.sort()).toEqual([...paths].sort());
      expect(split.shardOf.every((s) => s >= 0 && s < count)).toBe(true);
    }
  });

  it("places a file without a time at the median of the known ones, deterministically", () => {
    const times = { a: 100, b: 300, c: 500 };
    expect(estimateMs(times)).toBe(300);
    expect(estimateMs({ a: 100, b: 300 })).toBe(200);
    expect(estimateMs({})).toBe(0);
    const paths = ["a", "b", "c", "new1", "new2"];
    const split = splitByTime(items(paths), times, 2);
    expect(split.unknown).toBe(2);
    expect(split.estimateMs).toBe(300);
    expect(split.loads.reduce((s, l) => s + l, 0)).toBe(900 + 2 * 300);
    expect(splitByTime(items([...paths].reverse()), times, 2).loads).toEqual(split.loads);
  });

  it("a new file without a time moves no other file, also beside older files without a time (B3c6a, #1577)", () => {
    // On #1577 two new files at the median moved parked-street-rules and police-call to another shard,
    // where their first tests paid a cold worker: 1.42 of main's time against 1.01-1.02 of the files that stayed.
    const times: Record<string, number> = {};
    const paths = Array.from({ length: 80 }, (_, i) => `packages/p${i % 5}/test/f${String(i).padStart(2, "0")}.test.ts`);
    paths.forEach((p, i) => (i % 9 === 4 ? undefined : (times[p] = ((i * 7919) % 97) * 300 + (i % 11 === 0 ? 60_000 : 0))));
    const before = splitByTime(items(paths), times, 4);
    for (const added of ["packages/a/test/aaa-new.test.ts", "packages/p2/test/f40-new.test.ts", "tools/z/test/zzz-new.test.ts"]) {
      const after = splitByTime(items([...paths, added]), times, 4);
      expect(after.shardOf.slice(0, paths.length), added).toEqual(before.shardOf);
      expect(after.unknown).toBe(before.unknown + 1);
    }
  });

  it("a removed file (time recorded, file gone) keeps its place, so a removal or a rename moves no other file", () => {
    const times: Record<string, number> = {};
    const paths = Array.from({ length: 60 }, (_, i) => `packages/p${i % 4}/test/g${String(i).padStart(2, "0")}.test.ts`);
    paths.forEach((p, i) => (times[p] = ((i * 104_729) % 89) * 400 + (i === 7 ? 90_000 : 0)));
    const before = splitByTime(items(paths), times, 4);
    const at = (shardOf: readonly number[], ps: readonly string[]) => Object.fromEntries(ps.map((p, i) => [p, shardOf[i]]));
    const home = at(before.shardOf, paths);
    for (const gone of [paths[7]!, paths[30]!, paths[59]!]) {
      const rest = paths.filter((p) => p !== gone);
      const stay = Object.fromEntries(rest.map((p) => [p, home[p]]));
      const removed = splitByTime(items(rest), times, 4, [gone]);
      expect(at(removed.shardOf, rest), gone).toEqual(stay);
      expect(removed.gone).toBe(1);
      expect(removed.loads.reduce((s, l) => s + l, 0)).toBe(before.loads.reduce((s, l) => s + l, 0) - times[gone]!);
      const renamed = [...rest, gone.replace(".test.ts", "-renamed.test.ts")];
      const split = splitByTime(items(renamed), times, 4, [gone]);
      expect(at(split.shardOf, rest)).toEqual(stay);
      expect(split.unknown).toBe(1);
    }
    // A path named gone that is in the run after all, or has no time, changes nothing.
    expect(splitByTime(items(paths), times, 4, [paths[3]!, "no/such.test.ts"])).toEqual(before);
  });

  it("spreads files of no time by a hash of the key, about evenly by count and each on its own", () => {
    const paths = Array.from({ length: 400 }, (_, i) => `packages/p${i % 6}/test/n${i}.test.ts`);
    const split = splitByTime(items(paths), {}, 4);
    for (const n of [0, 1, 2, 3].map((s) => split.shardOf.filter((x) => x === s).length)) {
      expect(n).toBeGreaterThan(70);
      expect(n).toBeLessThan(130);
    }
    const alone = paths.map((p) => splitByTime(items([p]), {}, 4).shardOf[0]);
    expect(alone).toEqual(split.shardOf);
  });

  it("refuses a count that is no positive integer", () => {
    expect(() => splitByTime(items(["a"]), { a: 1 }, 0)).toThrow(/positive integer/);
  });
});

describe("the wall time of a shard", () => {
  it("is what its workers take in the files' order, a long file at the end alone after the others", () => {
    const short = [10, 10, 10, 10, 10, 10];
    expect(wallOf([...short, 60])).toBe(80);
    expect(wallOf([60, ...short])).toBe(60);
    expect(wallOf([60, ...short], 1)).toBe(120);
    expect(wallOf([5, 1, 1, 1])).toBe(5);
    expect(wallOf([])).toBe(0);
  });
});

describe("split by Vitest's hash (the split before ADR-0109, for the measurement)", () => {
  it("cuts slices whose sizes differ by at most one", () => {
    const paths = Array.from({ length: 10 }, (_, i) => `f${i}.test.ts`);
    const shardOf = splitByHash(paths, 3);
    expect([0, 1, 2].map((s) => shardOf.filter((x) => x === s).length)).toEqual([4, 3, 3]);
  });
});

describe("the committed times", () => {
  it("are readable and split the test files of the repository evenly, each file once", () => {
    const read = readSplitTimes(SPLIT_TIMES_PATH);
    expect("times" in read, "reason" in read ? read.reason : "").toBe(true);
    if (!("times" in read)) return;
    const paths = ["packages", "tools"].flatMap((top) =>
      readdirSync(top, { recursive: true, encoding: "utf8" })
        .map((f) => `${top}/${f.split("\\").join("/")}`)
        .filter((f) => /^(packages|tools)\/[^/]+\/test\/.*\.test\.tsx?$/.test(f) && !f.includes("node_modules")),
    );
    expect(paths.length).toBeGreaterThan(500);
    const split = splitByTime(items(paths), read.times.files, 3);
    expect(shardsOf(paths, split.shardOf, 3).flat().sort()).toEqual([...paths].sort());
    // LPT: the last file of the heaviest shard went to the then lightest, so the gap is at most the largest file.
    const largest = Math.max(...paths.map((p) => read.times.files[p] ?? split.estimateMs));
    expect(Math.max(...split.loads) - Math.min(...split.loads)).toBeLessThanOrEqual(largest);
  });

  it("have no file over 240 s, but for the list that only gets shorter (G-2248)", () => {
    const read = readSplitTimes(SPLIT_TIMES_PATH);
    expect("times" in read && longFiles(read.times.files)).toEqual([]);
  });

  it("a file over 240 s is told, one at it is not, and one let through only while it is over", () => {
    expect(FILE_MAX_MS).toBe(240_000);
    const times = { a: 240_000, b: 240_001, c: 300_000 };
    expect(longFiles(times, ["c"])).toEqual(["b: 240 s"]);
    expect(longFiles(times, ["a", "b", "c", "gone"])).toEqual(["a: no longer over, take it off the list", "gone: no longer over, take it off the list"]);
  });

  it("missing, broken or empty: no times, with the reason (the sequencer then splits as Vitest does)", () => {
    const dir = mkdtempSync(join(tmpdir(), "split-times-"));
    dirs.push(dir);
    expect(readSplitTimes(join(dir, "none.json"))).toEqual({ reason: expect.stringContaining("no ") });
    writeFileSync(join(dir, "broken.json"), "{");
    expect(readSplitTimes(join(dir, "broken.json"))).toHaveProperty("reason");
    writeFileSync(join(dir, "shape.json"), JSON.stringify({ files: { a: "slow" } }));
    expect(readSplitTimes(join(dir, "shape.json"))).toEqual({ reason: expect.stringContaining("not a times file") });
    writeFileSync(join(dir, "empty.json"), JSON.stringify({ runs: [], files: {} }));
    expect(readSplitTimes(join(dir, "empty.json"))).toEqual({ reason: expect.stringContaining("no times") });
  });
});

describe("refresh of the times", () => {
  const t = (ms: number) => ({ ms, importMs: 0 });

  it("takes the median of every file over the runs that have it", () => {
    const runs: Times[] = [{ a: t(10), b: t(5) }, { a: t(30), b: t(7), c: t(1) }, { a: t(20) }];
    expect(medianTimes(runs)).toEqual({ a: 20, b: 6, c: 1 });
  });

  it("writes one line a file, sorted, and reads back", () => {
    const dir = mkdtempSync(join(tmpdir(), "split-times-"));
    dirs.push(dir);
    const text = formatSplitTimes({ runs: [{ id: 1, sha: "abc1234" }], files: { "b.test.ts": 2, "a.test.ts": 1 } });
    expect(text.split("\n").filter((l) => l.includes(".test.ts"))).toEqual(['  "a.test.ts": 1,', '  "b.test.ts": 2']);
    writeFileSync(join(dir, "t.json"), text);
    expect(readSplitTimes(join(dir, "t.json"))).toEqual({ times: { runs: [{ id: 1, sha: "abc1234" }], files: { "a.test.ts": 1, "b.test.ts": 2 } } });
  });

  it("sums a run's times by shard", () => {
    expect(loads(["a", "b", "c"], [0, 1, 0], { a: t(1), b: t(2), c: t(4) }, 2)).toEqual([5, 2]);
  });
});
