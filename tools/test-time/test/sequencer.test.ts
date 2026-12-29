import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BaseSequencer, type TestSpecification, type Vitest } from "vitest/node";
import TimeSequencer from "../src/sequencer.ts";
import { splitByHash } from "../src/split.ts";

/**
 * The sequencer of the unit shards (ADR-0109) on a fake Vitest: what `--shard=i/n` hands it and
 * what it reads (root, shard, logger). No Vitest run: the pool calls `shard()`, then `sort()`.
 */

const ROOT = "/repo";
const dirs: string[] = [];
let saved: string | undefined;
let savedFresh: string | undefined;
let logged: string[] = [];

beforeEach(() => {
  saved = process.env.TEST_TIME_SPLIT;
  // CI hands every shard the newest times: these tests are of the split without them.
  savedFresh = process.env.TEST_TIME_FRESH;
  delete process.env.TEST_TIME_FRESH;
  logged = [];
});
afterEach(() => {
  if (saved === undefined) delete process.env.TEST_TIME_SPLIT;
  else process.env.TEST_TIME_SPLIT = saved;
  if (savedFresh !== undefined) process.env.TEST_TIME_FRESH = savedFresh;
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const ctx = (index: number, count: number): Vitest =>
  ({ config: { root: ROOT, shard: { index, count } }, logger: { log: (line: string) => logged.push(line) } }) as unknown as Vitest;

/** What Vitest's `sort()` reads on top: its cache, here with a time of each file, the later the longer. */
const sorting = (): Vitest =>
  ({
    ...ctx(1, 1),
    cache: { getTestSpecificationResult: (s: TestSpecification) => ({ failed: false, duration: PATHS.findIndex((p) => s.moduleId.endsWith(p)) + 1 }) },
  }) as unknown as Vitest;

const spec = (path: string, project = path.includes("/ui/") ? "isolated" : "shared"): TestSpecification =>
  ({ moduleId: `${ROOT}/${path}`, project: { name: project, config: { sequence: { groupOrder: 0 }, isolate: project === "isolated" } } }) as unknown as TestSpecification;

const PATHS = Array.from({ length: 30 }, (_, i) => `packages/${i % 4 === 0 ? "ui" : "sim"}/test/f${String(i).padStart(2, "0")}.test.ts`);
const TIMES: Record<string, number> = Object.fromEntries(PATHS.map((p, i) => [p, i === 3 ? 90_000 : i === 17 ? 60_000 : ((i * 7919) % 31) * 500]));

const timesFile = (files: Record<string, number>): string => {
  const dir = mkdtempSync(join(tmpdir(), "time-sequencer-"));
  dirs.push(dir);
  const file = join(dir, "file-times.json");
  writeFileSync(file, JSON.stringify({ runs: [{ id: 1, sha: "abc1234" }], files }));
  return file;
};

const paths = (specs: readonly TestSpecification[]): string[] => specs.map((s) => s.moduleId.slice(ROOT.length + 1));
const load = (ps: readonly string[]): number => ps.reduce((s, p) => s + (TIMES[p] ?? 0), 0);

describe("TimeSequencer", () => {
  it("gives each shard its part of one split: every file once, the shards even", async () => {
    process.env.TEST_TIME_SPLIT = timesFile(TIMES);
    const specs = PATHS.map((p) => spec(p));
    const parts = await Promise.all([1, 2, 3].map((i) => new TimeSequencer(ctx(i, 3)).shard([...specs])));
    expect(parts.flatMap(paths).sort()).toEqual([...PATHS].sort());
    const loads = parts.map((p) => load(paths(p)));
    expect(Math.max(...loads) - Math.min(...loads)).toBeLessThanOrEqual(Math.max(...Object.values(TIMES)));
    // The two heaviest files in different shards.
    const home = (p: string) => parts.findIndex((part) => paths(part).includes(p));
    expect(home(PATHS[3]!)).not.toBe(home(PATHS[17]!));
    expect(logged[0]).toMatch(/^Shard 1\/3 by recorded times/);
  });

  it("splits the same however the files come in", async () => {
    process.env.TEST_TIME_SPLIT = timesFile(TIMES);
    const a = await new TimeSequencer(ctx(2, 3)).shard(PATHS.map((p) => spec(p)));
    const b = await new TimeSequencer(ctx(2, 3)).shard([...PATHS].reverse().map((p) => spec(p)));
    expect(paths(b).sort()).toEqual(paths(a).sort());
  });

  it("places new files (no time) by the hash, still each once, and moves no other file", async () => {
    process.env.TEST_TIME_SPLIT = timesFile(TIMES);
    const all = [...PATHS, "packages/sim/test/new-a.test.ts", "tools/x/test/new-b.test.ts"];
    const parts = await Promise.all([1, 2, 3].map((i) => new TimeSequencer(ctx(i, 3)).shard(all.map((p) => spec(p)))));
    expect(parts.flatMap(paths).sort()).toEqual([...all].sort());
    expect(logged[0]).toMatch(/2 file\(s\) without a time/);
    const before = await Promise.all([1, 2, 3].map((i) => new TimeSequencer(ctx(i, 3)).shard(PATHS.map((p) => spec(p)))));
    expect(parts.map((part) => paths(part).filter((p) => PATHS.includes(p)))).toEqual(before.map(paths));
  });

  it("keeps the place of a removed file (a time, not on the disk), so the others stay in their shards", async () => {
    process.env.TEST_TIME_SPLIT = timesFile(TIMES);
    const before = await Promise.all([1, 2, 3].map((i) => new TimeSequencer(ctx(i, 3)).shard(PATHS.map((p) => spec(p)))));
    logged = [];
    const rest = PATHS.filter((p) => p !== PATHS[17]);
    const after = await Promise.all([1, 2, 3].map((i) => new TimeSequencer(ctx(i, 3)).shard(rest.map((p) => spec(p)))));
    expect(after.map(paths)).toEqual(before.map((part) => paths(part).filter((p) => p !== PATHS[17])));
    expect(logged[0]).toMatch(/1 removed file\(s\) kept their place/);
  });

  it("without a times file, or with TEST_TIME_SPLIT=off, splits as Vitest does", async () => {
    for (const choice of [join(tmpdir(), "no-such-dir-time-sequencer", "none.json"), "off"]) {
      process.env.TEST_TIME_SPLIT = choice;
      for (const i of [1, 2, 3]) {
        const specs = PATHS.map((p) => spec(p));
        const mine = await new TimeSequencer(ctx(i, 3)).shard([...specs]);
        const vitest = await new BaseSequencer(ctx(i, 3)).shard([...specs]);
        expect(paths(mine)).toEqual(paths(vitest));
      }
      expect(logged.at(-1)).toMatch(/^Shards by Vitest's hash of the path/);
    }
  });

  it("starts the shard's longest file first of its project, the others in Vitest's order", async () => {
    process.env.TEST_TIME_SPLIT = timesFile(TIMES);
    const specs = [...PATHS, "packages/sim/test/new-a.test.ts"].map((p) => spec(p));
    const vitest = paths(await new BaseSequencer(sorting()).sort([...specs]));
    const mine = paths(await new TimeSequencer(sorting()).sort([...specs]));
    const longest = PATHS[3]!;
    const shared = (ps: readonly string[]): string[] => ps.filter((p) => !p.includes("/ui/"));
    expect(shared(vitest)[0]).not.toBe(longest);
    expect(shared(mine)[0]).toBe(longest);
    expect(mine.filter((p) => p !== longest)).toEqual(vitest.filter((p) => p !== longest));
    // The projects keep their blocks: the longest does not run among another project's files.
    const blocks = (ps: readonly string[]): number => ps.filter((p, i) => i > 0 && p.includes("/ui/") !== ps[i - 1]!.includes("/ui/")).length;
    expect(blocks(mine)).toBe(blocks(vitest));
  });

  it("without times sorts as Vitest does", async () => {
    process.env.TEST_TIME_SPLIT = "off";
    const specs = PATHS.map((p) => spec(p));
    expect(paths(await new TimeSequencer(sorting()).sort([...specs]))).toEqual(paths(await new BaseSequencer(sorting()).sort([...specs])));
  });

  it("the measurement's hash split is Vitest's own", async () => {
    const shardOf = splitByHash(PATHS, 3);
    for (const i of [1, 2, 3]) {
      const vitest = await new BaseSequencer(ctx(i, 3)).shard(PATHS.map((p) => spec(p)));
      expect(paths(vitest).sort()).toEqual(PATHS.filter((_, k) => shardOf[k] === i - 1).sort());
    }
  });
});
