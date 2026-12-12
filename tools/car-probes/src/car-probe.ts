/**
 * The probe of `pnpm car:probe` (`car-probe-cli.ts`), run by Vitest inside one checkout (`root`, its own
 * `node_modules` and modules): its share of the families' cases (every `shards`-th from `shard`, so each of the
 * workers gets the same mix), each run with the checkout's car modules, the rows written as JSON to `out`.
 * Deterministic: the cases are fixed, the time is the steps' count, nothing random.
 */
import { writeFileSync } from "node:fs";
import { FAMILIES } from "./families/index.ts";
import type { Row } from "./family.ts";
import { loadSim } from "./sim-modules.ts";

export interface ProbeOptions {
  readonly root: string;
  readonly families: readonly string[];
  readonly quick: boolean;
  readonly shard: number;
  readonly shards: number;
  readonly out: string;
}

/** The rows of each family, of the cases of this shard. */
export type ShardRows = Record<string, Row[]>;

export const runCarProbe = async (o: ProbeOptions): Promise<ShardRows> => {
  const m = await loadSim(o.root);
  const out: ShardRows = {};
  for (const name of o.families) {
    const f = FAMILIES[name]!;
    const cases = f.cases(o.quick);
    const rows: Row[] = [];
    for (let i = o.shard; i < cases.length; i += o.shards) rows.push(await f.run(m, cases[i]!));
    out[name] = rows;
  }
  writeFileSync(o.out, JSON.stringify(out));
  return out;
};

/** The shards' rows put together in each family's order of cases. */
export const mergeShards = (shards: readonly ShardRows[], families: readonly string[], quick: boolean): Record<string, Row[]> => {
  const out: Record<string, Row[]> = {};
  for (const name of families) {
    const order = new Map(FAMILIES[name]!.cases(quick).map((c, i) => [c.key, i]));
    out[name] = shards.flatMap((s) => s[name] ?? []).sort((a, b) => order.get(a.key)! - order.get(b.key)!);
  }
  return out;
};
