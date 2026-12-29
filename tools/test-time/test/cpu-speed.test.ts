import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SPEED_ROUNDS, blocking, cpuSpeeds, gateSummary, gateTests, mainMedians, medianTimes, type ShardTimes, type TestTimes } from "../src/gate.ts";
import { gateRuns, type TimesFile } from "../src/times.ts";

/**
 * Main's medians at its median runner (G-1847): each test file runs in the same shard run after
 * run, so the median of main's runs for a test was the median of the runners its shard drew.
 */

const t = (ms: number, limitMs = 20_000) => ({ ms, limitMs });
const merged = (run: readonly ShardTimes[]): TestTimes => Object.assign({}, ...run.map((s) => s.tests ?? {})) as TestTimes;

interface Fixture {
  readonly runs: readonly { readonly run: number; readonly shards: readonly { readonly cpu: string; readonly tests: Readonly<Record<string, number>> }[] }[];
}
/** Seven runs of main of 20.12, newest first: 50662647514 (9593b37b), 50659758835 (71f37600), then their references. */
const fixture = JSON.parse(readFileSync(new URL("./fixtures/g1847-main-runs.json", import.meta.url), "utf8")) as Fixture;
const runs: ShardTimes[][] = fixture.runs.map((r) => r.shards.map((s) => ({ cpu: s.cpu, tests: Object.fromEntries(Object.entries(s.tests).map(([id, ms]) => [id, t(ms)])) })));
const EPYC_7763 = "AMD EPYC 7763 64-Core Processor";
const POLICE = "police-patrol";

/** Main's run `i` against the five runs before it, as `compare.ts` gates it: by shards with their CPUs, or merged. */
const gateOf = (i: number, base: "shards" | "merged") => {
  const head = runs[i]!;
  const ref = runs.slice(i + 1, i + 6);
  return gateTests(merged(head), base === "shards" ? ref : ref.map(merged), [], head.map((s) => s.tests ?? {}));
};
/** police-patrol's share of its limit at main's pace: shard 5, on an EPYC 7763 in both runs. */
const policeShare = (i: number, g: ReturnType<typeof gateOf>): number => runs[i]![4]!.tests![POLICE]!.ms / g.scales[4]! / 20_000;

describe("main's times at its median runner (G-1847)", () => {
  it("gives police-patrol on an EPYC 7763 the same verdict at 15.7 and 15.8 s, with room under 75% (20.12)", () => {
    expect(runs[0]![4]!.cpu).toBe(EPYC_7763);
    expect(runs[1]![4]!.cpu).toBe(EPYC_7763);
    const [after, before] = [gateOf(0, "shards"), gateOf(1, "shards")];
    for (const g of [after, before]) expect(blocking(g).map((b) => b.test)).not.toContain(POLICE);
    // The 7763 runs about 1.2-1.3 times main's median runner, in both runs.
    expect(after.scales[4]).toBeGreaterThan(1.15);
    expect(before.scales[4]).toBeGreaterThan(1.15);
    expect(Math.abs(after.scales[4]! - before.scales[4]!)).toBeLessThan(0.05);
    expect(policeShare(0, after)).toBeLessThan(0.7);
    expect(policeShare(1, before)).toBeLessThan(0.7);
  });

  it("merged, as before G-1847, the same runs give shard 5 the pace of its own 7763s: 1.04 red, 1.10 green", () => {
    const [after, before] = [gateOf(0, "merged"), gateOf(1, "merged")];
    expect(after.scales[4]).toBeCloseTo(1.04, 2);
    expect(before.scales[4]).toBeCloseTo(1.1, 2);
    expect(blocking(after).map((b) => b.test)).toContain(POLICE);
    expect(blocking(before).map((b) => b.test)).not.toContain(POLICE);
    expect(after.speeds.size).toBe(1);
  });

  it("gates the reporter's files with main's runs by their shards and CPUs (compare.ts)", () => {
    const files: TimesFile[][] = runs.map((run) => run.map((s) => ({ files: {}, tests: s.tests ?? {}, cpu: s.cpu! })));
    const g = gateRuns(files[0]!, files.slice(1, 6), []);
    expect(g.scales).toEqual(gateOf(0, "shards").scales);
    expect(blocking(g).map((b) => b.test)).not.toContain(POLICE);
    // A run of main from before ADR-0083 (no tests' times) is left out.
    expect(gateRuns(files[0]!, [...files.slice(1, 6), [{ files: {}, cpu: EPYC_7763 }]], []).runs).toBe(5);
  });

  it("measures main's runners of 20.12 by CPU model, the median shard at 1", () => {
    const speeds = cpuSpeeds(runs.slice(1, 6));
    expect(speeds.get(EPYC_7763)).toBeGreaterThan(1.2);
    expect(speeds.get("AMD EPYC 9V74 80-Core Processor")).toBe(1);
    expect(speeds.get("AMD EPYC 9V45 96-Core Processor")).toBeLessThan(0.85);
    expect(gateSummary(gateOf(0, "shards"))).toContain(`its runners against it: `);
  });

  it(`settles in ${SPEED_ROUNDS} rounds: one more moves no speed by more than 0.002`, () => {
    for (const base of [runs.slice(1, 6), runs.slice(2, 7)]) {
      const [now, more] = [cpuSpeeds(base), cpuSpeeds(base, SPEED_ROUNDS + 1)];
      for (const [cpu, v] of more) expect(Math.abs(v - now.get(cpu)!), cpu).toBeLessThan(0.002);
    }
  });

  describe("a shard that drew a slow runner in most of main's runs", () => {
    // Shard a ran on the slow model S in 3 of 5 runs, shard b in 1: S is 1.5 times F, the median shard is F.
    const ids = (sh: string): string[] => Array.from({ length: 40 }, (_, i) => `tools/${sh}.test.ts > t ${i}`);
    const shard = (list: readonly string[], cpu: string, k: number, extra: TestTimes = {}): ShardTimes => ({ cpu, tests: { ...Object.fromEntries(list.map((id) => [id, t(3000 * k)])), ...extra } });
    const [a, b] = [ids("a"), ids("b")];
    const KNOWN = a[0]!;
    const cpus = [["S", "F"], ["S", "F"], ["S", "S"], ["F", "F"], ["F", "F"]] as const;
    const base = cpus.map(([ca, cb]) => [shard(a, ca, ca === "S" ? 1.5 : 1), shard(b, cb, cb === "S" ? 1.5 : 1)]);

    it("takes its tests' medians at main's median runner, not at the slow one it mostly drew", () => {
      expect(medianTimes(base.map(merged)).get(KNOWN)!.ms).toBe(4500);
      expect(mainMedians(base).get(KNOWN)!.ms / 3000).toBeCloseTo(1, 3);
      const speeds = cpuSpeeds(base);
      expect(speeds.get("S")).toBeCloseTo(1.5, 3);
      expect(speeds.get("F")).toBe(1);
    });

    it("gives that shard on the slow runner its pace again: a test of 15.1 s there is 10.1 s at main's pace", () => {
      const head = shard(a, "S", 1.5, { [KNOWN]: t(15_100) }).tests!;
      const g = gateTests(head, base, [], [head]);
      expect(g.scales[0]).toBeCloseTo(1.5, 3);
      expect(blocking(g)).toEqual([]);
      // Merged, main's medians are the slow runner's: pace 1, 75.5% of 20 s.
      expect(gateTests(head, base.map(merged), [], [head]).scales).toEqual([1]);
      expect(blocking(gateTests(head, base.map(merged), [], [head])).map((x) => x.test)).toEqual([KNOWN]);
    });

    it("keeps the plain medians for runs without CPUs", () => {
      const plain = base.map((run) => run.map((s) => ({ tests: s.tests ?? {} })));
      expect(mainMedians(plain)).toEqual(medianTimes(base.map(merged)));
      expect(mainMedians(base.map(merged))).toEqual(medianTimes(base.map(merged)));
      expect(cpuSpeeds(plain)).toEqual(new Map([["", 1]]));
    });
  });

  describe("a model's speed from the tests that set a shard's pace: of 1 s or more on main, in 3 runs or more", () => {
    // One shard a run, S in the first: the tests of 1 s in 3 runs are 1.5 times slower on S; those just
    // under 1 s, and those in 2 runs only, are not, and outnumber them.
    const LONG = Array.from({ length: 12 }, (_, i) => `x.test.ts > long ${i}`);
    const SHORT = Array.from({ length: 20 }, (_, i) => `x.test.ts > short ${i}`);
    const RARE = Array.from({ length: 20 }, (_, i) => `x.test.ts > rare ${i}`);
    const run = (i: number): ShardTimes[] => {
      const slow = i === 0;
      const tests: Record<string, { ms: number; limitMs: number }> = {};
      if (i < 3) for (const id of LONG) tests[id] = t(slow ? 1500 : 1000);
      if (i < 3) for (const id of SHORT) tests[id] = t(999);
      if (i < 2) for (const id of RARE) tests[id] = t(1000);
      return [{ cpu: slow ? "S" : "F", tests }];
    };
    const base = [0, 1, 2, 3, 4].map(run);

    it("sets S at 1.5 by the long tests alone", () => {
      expect(cpuSpeeds(base).get("S")).toBe(1.5);
      expect(cpuSpeeds(base).get("F")).toBe(1);
    });
  });

  // 29.12, CI run 52541295755: the engine's tests lost their coverage and half their time, and hid that the runner was slow.
  describe("the tests with coverage and those without, each at a pace of its own (G-2248)", () => {
    const SIM = Array.from({ length: 40 }, (_, i) => `packages/sim/test/x.test.ts > t ${i}`);
    const ENGINE = Array.from({ length: 60 }, (_, i) => `packages/engine/test/x.test.ts > t ${i}`);
    const CHASE = "packages/sim/test/police-chase.test.ts > three cars";
    const ARMS = "packages/engine/test/arm-clip.test.ts > the cast";
    const shard = (cpu: string, sim: number, engine: number, extra: Record<string, number> = {}): TimesFile => ({
      files: {},
      cpu,
      tests: Object.fromEntries([...SIM.map((id) => [id, 3000 * sim] as const), ...ENGINE.map((id) => [id, 3000 * engine] as const), ...Object.entries(extra)].map(([id, ms]) => [id, t(ms)])),
    });
    const main = Array.from({ length: 5 }, () => [shard("F", 1, 1, { [CHASE]: 10_800, [ARMS]: 14_000 })]);

    it("lets a known test of 15.1 s through on a runner 1.4 times slower, though the engine's tests ran in half their time", () => {
      const g = gateRuns([shard("S", 1.4, 0.5, { [CHASE]: 15_100 })], main, []);
      expect(g.scales).toEqual([1.4, 1]);
      expect(blocking(g)).toEqual([]);
    });

    it("does not lend the one kind's pace to the other: an engine test of 15.1 s there fails", () => {
      const g = gateRuns([shard("S", 1.4, 0.5, { [ARMS]: 15_100 })], main, []);
      expect(blocking(g).map((b) => b.test)).toEqual([ARMS]);
    });

    it("a shard of one kind alone has one pace", () => {
      const engine = { files: {}, tests: Object.fromEntries(ENGINE.map((id) => [id, t(3600)])) };
      expect(gateRuns([engine], main, []).scales).toEqual([1.2]);
    });

    it("takes a runner's speed from the tests with coverage, whatever the others did on main", () => {
      const speeds = cpuSpeeds([[shard("S", 1.4, 0.5)], ...main.slice(1)].map((run) => run.map((sh) => ({ tests: sh.tests ?? {}, cpu: sh.cpu! }))));
      expect(speeds.get("S")).toBeCloseTo(1.4, 3);
      expect(speeds.get("F")).toBe(1);
    });
  });
});
