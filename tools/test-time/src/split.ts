import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

/**
 * Split of the unit test files into shards by their recorded times (ADR-0109, decision of the user
 * 28.11): the timing-based test splitting of CircleCI and Knapsack Pro, packed with LPT (longest
 * processing time first, Graham 1969): the files from the longest down, each into the shard with
 * the least time so far. Vitest's own `--shard` cuts the files sorted by a hash of the path into
 * slices of equal count, so the heaviest files can share a shard (33.0, 28.8 and 22.2 min of file
 * time on main 28.11). LPT keeps the heaviest shard within 4/3 of the best split.
 *
 * Pure functions: the times come in, so every shard of a run, given the same files and the same
 * times, computes the same split, and each file lands in exactly one shard.
 */

/** The committed times (`refresh.ts` writes them): file path relative to the root, median ms over the runs of main. */
export interface SplitTimes {
  /** Where the times come from: the green runs of main, newest first. */
  readonly runs: readonly { readonly id: number; readonly sha: string }[];
  readonly files: Readonly<Record<string, number>>;
}

export const SPLIT_TIMES_PATH = "tools/test-time/data/file-times.json";

/** Median of the known times: the estimate of a file with no time (new or renamed). 0 without any time. */
export const estimateMs = (times: Readonly<Record<string, number>>): number => {
  const v = Object.values(times).sort((a, b) => a - b);
  if (v.length === 0) return 0;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 === 1 ? v[mid]! : Math.round((v[mid - 1]! + v[mid]!) / 2);
};

/** One file to place: `key` is unique and orders ties (path, or project and path), `path` looks up the time. */
export interface SplitItem {
  readonly key: string;
  readonly path: string;
}

export interface Split {
  /** Shard of each item, 0-based, in the order of the items given. */
  readonly shardOf: readonly number[];
  /** Estimated ms of each shard. */
  readonly loads: readonly number[];
  /** Items with no recorded time, placed with the estimate. */
  readonly unknown: number;
  readonly estimateMs: number;
}

/**
 * LPT: items sorted by time, longest first, ties by key; each goes to the shard with the least load,
 * then the fewest files (files of 0 ms still spread), then the lowest shard. The order of `items`
 * does not change the split.
 */
export const splitByTime = (items: readonly SplitItem[], times: Readonly<Record<string, number>>, count: number): Split => {
  if (!Number.isInteger(count) || count < 1) throw new Error(`shard count must be a positive integer, got ${count}`);
  const estimate = estimateMs(times);
  const timed = items.map((item, i) => ({ i, key: item.key, ms: times[item.path] ?? estimate, known: item.path in times }));
  const order = [...timed].sort((a, b) => b.ms - a.ms || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  const loads = new Array<number>(count).fill(0);
  const sizes = new Array<number>(count).fill(0);
  const shardOf = new Array<number>(items.length).fill(0);
  for (const t of order) {
    let best = 0;
    for (let s = 1; s < count; s++) if (loads[s]! < loads[best]! || (loads[s] === loads[best] && sizes[s]! < sizes[best]!)) best = s;
    loads[best]! += t.ms;
    sizes[best]!++;
    shardOf[t.i] = best;
  }
  return { shardOf, loads, unknown: timed.filter((t) => !t.known).length, estimateMs: estimate };
};

/**
 * Vitest's own split (`BaseSequencer.shard`, Vitest 5): the files sorted by the SHA-1 of their path
 * from the root (with the leading slash), cut into `count` slices whose sizes differ by at most one.
 * Here to measure the split before and after (`refresh.ts`); the sequencer calls Vitest's own.
 */
export const splitByHash = (paths: readonly string[], count: number): number[] => {
  const sorted = paths
    .map((path, i) => ({ i, hash: createHash("sha1").update(`/${path}`).digest("hex") }))
    .sort((a, b) => (a.hash < b.hash ? -1 : a.hash > b.hash ? 1 : 0));
  const base = Math.floor(paths.length / count);
  const rest = paths.length % count;
  const shardOf = new Array<number>(paths.length).fill(0);
  let at = 0;
  for (let s = 0; s < count; s++) {
    const size = base + (s < rest ? 1 : 0);
    for (let k = 0; k < size; k++) shardOf[sorted[at++]!.i] = s;
  }
  return shardOf;
};

const isTimes = (v: unknown): v is SplitTimes => {
  if (typeof v !== "object" || v === null) return false;
  const files = (v as { files?: unknown }).files;
  if (typeof files !== "object" || files === null) return false;
  return Object.values(files).every((ms) => typeof ms === "number" && Number.isFinite(ms) && ms >= 0);
};

/**
 * The committed times, or why there are none: a missing, unreadable or empty file means Vitest's
 * own split, never a red job (a split by stale times is only less even, never wrong).
 */
export const readSplitTimes = (file: string): { readonly times: SplitTimes } | { readonly reason: string } => {
  if (!existsSync(file)) return { reason: `no ${file}` };
  try {
    const data: unknown = JSON.parse(readFileSync(file, "utf8"));
    if (!isTimes(data)) return { reason: `${file} is not a times file` };
    if (Object.keys(data.files).length === 0) return { reason: `${file} has no times` };
    return { times: data };
  } catch (e) {
    return { reason: `${file}: ${e instanceof Error ? e.message : String(e)}` };
  }
};
