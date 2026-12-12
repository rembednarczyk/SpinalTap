/**
 * The probe of `pnpm bench:memo` (ADR-0122 P7): a Vitest file that `memo.ts` copies into
 * `packages/sim/test/` of each measured tree and runs there, so the sim's tables load as in its
 * own tests (map tiles, city cache). The cases and the clock arithmetic come from the tool's own
 * tree (`BENCH_MEMO_TOOL`), the sim from the measured one (`BENCH_MEMO_SIM`); one JSON to
 * `BENCH_MEMO_OUT`. Not a test of this package: `src/`, outside every Vitest include.
 */
import { writeFileSync } from "node:fs";
import { it } from "vitest";
import type * as Cases from "./memo-cases.ts";
import type * as Stats from "./memo-stats.ts";

const env = (name: string): string => {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set: run the probe through pnpm bench:memo`);
  return v;
};

it("bench:memo probe", async () => {
  const tool = env("BENCH_MEMO_TOOL");
  const sim = env("BENCH_MEMO_SIM");
  const calls = Number(env("BENCH_MEMO_CALLS"));
  const runs = Number(env("BENCH_MEMO_RUNS"));
  const { MEMO_CASES, memoModules, getterOf } = (await import(`${tool}/memo-cases.ts`)) as typeof Cases;
  const { nsPerCall } = (await import(`${tool}/memo-stats.ts`)) as typeof Stats;
  const modules: Record<string, Record<string, unknown> | undefined> = {};
  for (const path of memoModules()) modules[path] = (await import(`${sim}/${path}`).catch(() => undefined)) as Record<string, unknown> | undefined;
  const get = getterOf(modules);
  const round: Record<string, number | null> = {};
  const each: Record<string, readonly number[]> = {};
  const missing: Record<string, string> = {};
  let sink = 0;
  for (const c of MEMO_CASES) {
    let f: (k: number) => number;
    try {
      f = c.make(get);
    } catch (e) {
      round[c.name] = null;
      missing[c.name] = e instanceof Error ? e.message : String(e);
      continue;
    }
    const r = nsPerCall(process.hrtime.bigint, (k) => {
      sink += f(k);
    }, calls, runs);
    round[c.name] = r.median;
    each[c.name] = r.runs;
  }
  writeFileSync(env("BENCH_MEMO_OUT"), `${JSON.stringify({ round, runs: each, missing, calls, sink: Number.isFinite(sink) })}\n`);
}, 3_600_000);
