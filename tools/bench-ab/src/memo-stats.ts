/**
 * `pnpm bench:memo` arithmetic (ADR-0122 P7): ns per call of one hot content memory, and the
 * table HEAD against a ref with a flag where the change is past the noise. Pure, so the test
 * can break the measure on purpose (`test/memo.test.ts`).
 */
import { median, pl } from "./stats.ts";

/** A clock in ns (`process.hrtime.bigint` in the probe, a fake one in the test). */
export type Clock = () => bigint;

/**
 * Median ns per call of `f(k)` over `runs` runs of `calls` calls each, after `calls / 40` calls
 * of warm-up (the JIT and the memories filled before the clock runs). Every run's ns per call too.
 */
export const nsPerCall = (clock: Clock, f: (k: number) => void, calls: number, runs: number): { readonly median: number; readonly runs: readonly number[] } => {
  for (let k = 0; k < Math.ceil(calls / 40); k++) f(k);
  const each: number[] = [];
  for (let r = 0; r < runs; r++) {
    const t0 = clock();
    for (let k = 0; k < calls; k++) f(k);
    each.push(Number(clock() - t0) / calls);
  }
  return { median: median(each), runs: each };
};

/** One probe round in one tree: ns per call by case, `null` where the tree lacks the case's code. */
export type Round = Readonly<Record<string, number | null>>;

export interface MemoRow {
  readonly name: string;
  /** The tree's ns per call: the lowest of its rounds' medians (the load on a shared machine only adds). */
  readonly head: number | null;
  readonly ref: number | null;
  /** HEAD / ref - 1, %. */
  readonly changePct: number | null;
  /** The widest gap between two rounds of the same tree, %: (max - min) / min of its medians. */
  readonly noisePct: number | null;
  /** The bar a change must pass: max(floor, noise), %. */
  readonly thresholdPct: number | null;
  /** `wolniej` / `szybciej` past the bar, `brak` where a tree lacks the case, else null. */
  readonly flag: "wolniej" | "szybciej" | "brak" | null;
}

const lowest = (rounds: readonly Round[], name: string): { readonly min: number; readonly spreadPct: number } | null => {
  const xs = rounds.map((r) => r[name]);
  if (xs.length === 0 || xs.some((x) => x === null || x === undefined)) return null;
  const ns = xs as number[];
  const min = Math.min(...ns);
  return { min, spreadPct: ((Math.max(...ns) - min) / min) * 100 };
};

/**
 * The rows, one per case named in any round, in the order of the first round. The noise of a
 * case comes from the two (or more) rounds of each tree: what the same code gives twice.
 */
export const compareMemo = (head: readonly Round[], ref: readonly Round[], floorPct: number): MemoRow[] => {
  const names = [...new Set([...head, ...ref].flatMap((r) => Object.keys(r)))];
  return names.map((name) => {
    const h = lowest(head, name);
    const r = lowest(ref, name);
    if (!h || !r) return { name, head: h?.min ?? null, ref: r?.min ?? null, changePct: null, noisePct: null, thresholdPct: null, flag: "brak" };
    const changePct = (h.min / r.min - 1) * 100;
    const noisePct = Math.max(h.spreadPct, r.spreadPct);
    const thresholdPct = Math.max(floorPct, noisePct);
    const flag = Math.abs(changePct) <= thresholdPct ? null : changePct > 0 ? "wolniej" : "szybciej";
    return { name, head: h.min, ref: r.min, changePct, noisePct, thresholdPct, flag };
  });
};

const ns = (x: number | null): string => (x === null ? "–" : pl(x, x >= 100 ? 0 : 1));
const pct = (x: number | null, sign = false): string => (x === null ? "–" : `${pl(x, 1, sign)}%`);

/** The text table: case, HEAD ns, ref ns, change, noise, flag; aligned for a monospace font. */
export const memoTable = (rows: readonly MemoRow[], refName: string): string => {
  const head = ["przypadek", "HEAD ns", `${refName} ns`, "zmiana", "szum", "flaga"];
  const body = rows.map((r) => [r.name, ns(r.head), ns(r.ref), pct(r.changePct, true), pct(r.noisePct), r.flag ? `! ${r.flag}` : ""]);
  const widths = head.map((h, i) => Math.max(h.length, ...body.map((b) => b[i]!.length)));
  const line = (cells: readonly string[]) => cells.map((c, i) => (i === 0 ? c.padEnd(widths[i]!) : c.padStart(widths[i]!))).join("  ").trimEnd();
  return [line(head), ...body.map(line)].join("\n");
};
