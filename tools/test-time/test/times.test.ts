import { describe, expect, it } from "vitest";
import { compareTimes, filePace, isSlower, mergeTimes, summary, warnings, type Times, type TimesFile } from "../src/times.ts";

/** Time gate of the unit tests (ADR-0046): fixed times in, warnings out, no clock. */

const t = (ms: number, importMs = 0) => ({ ms, importMs });

describe("unit test time gate (ADR-0046)", () => {
  it("warns only above both limits: more than 50% and more than 2 s", () => {
    expect(isSlower(t(4000), t(6000))).toBe(false); // +2.0 s, +50%: at the limits, not over
    expect(isSlower(t(4000), t(6100))).toBe(true); // +2.1 s, +52%
    expect(isSlower(t(300), t(900))).toBe(false); // +200%, but 0.6 s: noise of a small file
    expect(isSlower(t(20_000), t(25_000))).toBe(false); // +5 s, but +25%
    expect(isSlower(t(20_000), t(31_000))).toBe(true); // +11 s, +55%
    expect(isSlower(t(6000), t(1000))).toBe(false); // faster
  });

  it("lists the slower files, the largest slowdown first, and gives no warning to new files", () => {
    const base: Times = { "a.test.ts": t(1000), "b.test.ts": t(4000, 3000), "c.test.ts": t(10_000), "gone.test.ts": t(9000) };
    const head: Times = { "a.test.ts": t(3500), "b.test.ts": t(9000, 8000), "c.test.ts": t(10_500), "new.test.ts": t(60_000) };
    const c = compareTimes(base, head);
    expect(c.slower.map((x) => x.file)).toEqual(["b.test.ts", "a.test.ts"]);
    expect(c.newFiles).toBe(1);
    expect(c.headTotalMs).toBe(83_000);
    expect(c.baseTotalMs).toBe(15_000); // main over the files that ran here, without gone.test.ts
    expect(c.notRun).toBe(1);
    expect(warnings(c)).toEqual([
      "::warning file=b.test.ts,title=Slower test file::b.test.ts: 4.0 s on main -> 9.0 s (+125%; import 3.0 -> 8.0 s). Warning only, ADR-0046.",
      "::warning file=a.test.ts,title=Slower test file::a.test.ts: 1.0 s on main -> 3.5 s (+250%; import 0.0 -> 0.0 s). Warning only, ADR-0046.",
    ]);
  });

  it("without a reference run lists the times and warns about nothing", () => {
    const c = compareTimes(undefined, { "a.test.ts": t(90_000) });
    expect(c.slower).toEqual([]);
    expect(c.baseTotalMs).toBeUndefined();
    expect(c.newFiles).toBe(1);
    expect(warnings(c)).toEqual([]);
    const md = summary(c, undefined);
    expect(md).toContain("Reference: none found, nothing compared.");
    expect(md).toContain("| a.test.ts | 90.0 | 0.0 | - |");
    expect(md).not.toContain("Slower than main");
  });

  it("keeps the 10 slowest files and the sum in the summary", () => {
    const head: Times = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`f${String(i).padStart(2, "0")}.test.ts`, t((i + 1) * 1000)]));
    const c = compareTimes(head, head);
    expect(c.slowest.map((x) => x.file)).toEqual(["f11", "f10", "f09", "f08", "f07", "f06", "f05", "f04", "f03", "f02"].map((f) => `${f}.test.ts`));
    const md = summary(c, "main run 42");
    expect(md).toContain("Sum over test files: 78.0 s (main 78.0 s, +0%). Reference: main run 42.");
    expect(md).toContain("No test file over the limit.");
  });

  it("compares a partial run (a pull request's related tests) with main over the files that ran", () => {
    const base: Times = { "a.test.ts": t(2000), "b.test.ts": t(3000), "c.test.ts": t(500_000) };
    const c = compareTimes(base, { "a.test.ts": t(2100) });
    expect(c.baseTotalMs).toBe(2000);
    expect(c.notRun).toBe(2);
    expect(summary(c, "main run 42")).toContain("Sum over test files: 2.1 s (main 2.0 s, +5%) (2 files of main did not run: a partial run compares the files that ran).");
  });

  it("merges the shards into one set", () => {
    expect(mergeTimes([{ files: { "a.test.ts": t(1) } }, { files: { "b.test.ts": t(2) } }])).toEqual({ "a.test.ts": t(1), "b.test.ts": t(2) });
  });

  // G-1782: #1923, a change of engine alone, ran two shards on AMD EPYC 7763s, about 1.72 times as
  // slow as main's runners, and 156 files of sim and tools were "slower than main" by +50..+124%.
  describe("each shard against main at the pace of its runner (G-1782)", () => {
    const names = Array.from({ length: 20 }, (_, i) => `s${String(i).padStart(2, "0")}.test.ts`);
    const base: Times = { ...Object.fromEntries(names.map((f) => [f, t(4000)])), "slow.test.ts": t(4000), "mid.test.ts": t(2000), "small.test.ts": t(500) };
    /** A shard of the 20 files on a runner `pace` times as slow as main's, with `extra` files as they ran there. */
    const shard = (pace: number, extra: Times, cpu?: string): TimesFile => ({
      files: { ...Object.fromEntries(names.map((f) => [f, t(4000 * pace)])), ...extra },
      ...(cpu ? { cpu } : {}),
    });
    const run = (...shards: TimesFile[]) => compareTimes(base, mergeTimes(shards), shards);

    it("warns of no file of a shard whose whole runner is slower", () => {
      const c = run(shard(1.72, {}, "AMD EPYC 7763 64-Core Processor"));
      expect(c.slower).toEqual([]);
      expect(c.shards).toEqual([{ cpu: "AMD EPYC 7763 64-Core Processor", pace: 1.72 }]);
      expect(summary(c, "main run 42")).toContain("1: 1.72 (AMD EPYC 7763 64-Core Processor)");
    });

    it("warns of one file over 50% and 2 s slower than main at its shard's pace, not of one just under", () => {
      // main 4.0 s at pace 1.72: 6.88 s; the limit is 1.5 times that, 10.32 s.
      const over = run(shard(1.72, { "slow.test.ts": t(10_400) }));
      expect(over.slower.map((x) => [x.file, x.pace])).toEqual([["slow.test.ts", 1.72]]);
      expect(warnings(over)[0]).toContain("4.0 s on main -> 10.4 s (+160%, +51% at its shard's pace 1.72;");
      expect(run(shard(1.72, { "slow.test.ts": t(10_200) })).slower).toEqual([]);
      // main 2.0 s at pace 1.72: 3.44 s; 5.2 s is +51% of it, but only 1.76 s more.
      expect(run(shard(1.72, { "mid.test.ts": t(5200) })).slower).toEqual([]);
      expect(run(shard(1.72, { "mid.test.ts": t(5500) })).slower.map((x) => x.file)).toEqual(["mid.test.ts"]);
      // At main's own pace the limits are those of main's times.
      expect(run(shard(1, { "slow.test.ts": t(6100) })).slower.map((x) => x.file)).toEqual(["slow.test.ts"]);
      expect(run(shard(1, { "slow.test.ts": t(5900) })).slower).toEqual([]);
    });

    it("scales each file by its own shard: a slow runner beside a normal one hides nothing on the normal one", () => {
      const c = run(shard(1.72, {}), { files: { ...Object.fromEntries(names.map((f) => [`n-${f}`, t(4000)])), "slow.test.ts": t(6100) } });
      expect(c.shards.map((p) => p.pace)).toEqual([1.72, 1]);
      expect(c.slower.map((x) => x.file)).toEqual(["slow.test.ts"]);
    });

    it("keeps main's pace on a faster runner and on a shard of too few files to measure it", () => {
      expect(filePace(base, shard(0.6, {}).files)).toBe(1);
      const few: Times = Object.fromEntries(names.slice(0, 9).map((f) => [f, t(8000)]));
      expect(filePace(base, few)).toBe(1);
      // Files under 1 s on main do not count towards the pace: their time is the noise of a runner.
      expect(filePace(base, { ...few, "small.test.ts": t(1000) })).toBe(1);
      expect(filePace(base, { ...few, [names[9]!]: t(8000) })).toBe(2);
    });
  });
});
