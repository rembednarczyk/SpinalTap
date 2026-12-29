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

/** Median of the known times: the estimate of a file with no time (new or renamed) in the shard's sum. 0 without any time. */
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
  /** Estimated ms of each shard: the items' times, the ones with no time at the estimate. */
  readonly loads: readonly number[];
  /** Items with no recorded time, placed by the hash of their key. */
  readonly unknown: number;
  /** Removed files (a time, no file) that kept their place in the LPT. */
  readonly gone: number;
  readonly estimateMs: number;
}

/** Ties by key, so the order of the items given does not matter. */
const byKey = (a: { readonly key: string }, b: { readonly key: string }): number => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

/**
 * Shard of a file with no time: rendezvous (highest random weight) hashing, Thaler and Ravishankar
 * 1996: the shard whose hash with the key is highest. It depends on the key and the count alone, so
 * a new file moves no other one, and a fifth shard would take only about a fifth of these files.
 */
export const hashShard = (key: string, count: number): number => {
  let best = 0;
  let top = -1;
  for (let s = 0; s < count; s++) {
    const h = Number.parseInt(createHash("sha1").update(`${s}\0${key}`).digest("hex").slice(0, 13), 16);
    if (h > top) [best, top] = [s, h];
  }
  return best;
};

/**
 * LPT over the items with a recorded time: sorted by time, longest first, ties by key; each to the
 * shard with the least load, then the fewest files (files of 0 ms still spread), then the lowest
 * shard. The order of `items` does not change the split.
 *
 * Only the recorded times decide where a timed file goes (B3c6a, #1577: two new files at the median
 * moved 488-605 of 1345 files and their first tests paid a cold worker):
 * - a file with no time (new or renamed) goes by `hashShard`, after the LPT and outside it
 *   (Knapsack Pro's regular mode leaves such files to the end, too);
 * - `gone` names removed files (a time, no file): each keeps its place in the LPT and is left out
 *   of the shards, so the files after it stay where they were (one removal moved 116-874 files).
 *   A path of `gone` that is an item or has no time changes nothing.
 */
export const splitByTime = (
  items: readonly SplitItem[],
  times: Readonly<Record<string, number>>,
  count: number,
  gone: readonly string[] = [],
): Split => {
  if (!Number.isInteger(count) || count < 1) throw new Error(`shard count must be a positive integer, got ${count}`);
  const estimate = estimateMs(times);
  const present = new Set(items.map((item) => item.path));
  const ghosts = [...new Set(gone)].filter((path) => path in times && !present.has(path)).map((path) => ({ i: -1, key: path, ms: times[path]! }));
  const timed = items.flatMap((item, i) => (item.path in times ? [{ i, key: item.key, ms: times[item.path]! }] : []));
  const order = [...timed, ...ghosts].sort((a, b) => b.ms - a.ms || byKey(a, b));
  const lpt = new Array<number>(count).fill(0);
  const sizes = new Array<number>(count).fill(0);
  const loads = new Array<number>(count).fill(0);
  const shardOf = new Array<number>(items.length).fill(0);
  for (const t of order) {
    let best = 0;
    for (let s = 1; s < count; s++) if (lpt[s]! < lpt[best]! || (lpt[s] === lpt[best] && sizes[s]! < sizes[best]!)) best = s;
    lpt[best]! += t.ms;
    sizes[best]!++;
    if (t.i < 0) continue;
    loads[best]! += t.ms;
    shardOf[t.i] = best;
  }
  let unknown = 0;
  items.forEach((item, i) => {
    if (item.path in times) return;
    shardOf[i] = hashShard(item.key, count);
    loads[shardOf[i]]! += estimate;
    unknown++;
  });
  return { shardOf, loads, unknown, gone: ghosts.length, estimateMs: estimate };
};

/** The longest recorded time of a test file (ms): on the slowest runners, 1.6 times as long, over six minutes of a shard's 20 (G-2248). */
export const FILE_MAX_MS = 240_000;

/** Files let over `FILE_MAX_MS`. The list only gets shorter: speed the file up or cut it in two. */
export const LONG_FILES: readonly string[] = [];

/** What is wrong with the recorded times: a file over the limit that is not let through, and one let through that no longer needs it. */
export const longFiles = (times: Readonly<Record<string, number>>, allowed: readonly string[] = LONG_FILES): string[] => [
  ...Object.entries(times).flatMap(([path, ms]) => (ms > FILE_MAX_MS && !allowed.includes(path) ? [`${path}: ${Math.round(ms / 1000)} s`] : [])),
  ...allowed.filter((path) => !((times[path] ?? 0) > FILE_MAX_MS)).map((path) => `${path}: no longer over, take it off the list`),
];

/** Vitest's workers in a shard: the runner's four cores but one. */
export const WORKERS = 3;

/**
 * How long files run in this order on `workers` (each takes the next when it is done): the wall time of
 * a shard. A third of the sum only when no long file is left alone at the end (G-2248: 5-12% over it).
 */
export const wallOf = (ms: readonly number[], workers = WORKERS): number => {
  const busy = new Array<number>(workers).fill(0);
  for (const t of ms) busy[busy.indexOf(Math.min(...busy))]! += t;
  return Math.max(...busy);
};

/** The heaviest shard may stand over the lightest by this share of the mean before files move. */
export const EVEN_SHARE = 0.05;

/**
 * The split corrected by newer times (decision of the user 28.12) with as few moves as it takes: while
 * the heaviest shard is over the lightest by more than `EVEN_SHARE` of the mean, the file of the
 * heaviest whose time is nearest half the gap goes to the lightest. A new LPT over the newer times
 * would move most files at every run of main, and a moved file's first test pays a cold worker (B3c6a,
 * #1577), which the time gate reads as a slower test. Bounded-move rebalancing (Aggarwal, Motwani and
 * Zhu, 2003). Each move takes less than the gap, so the shards only come closer and it ends.
 */
export const evenOut = (shardOf: readonly number[], items: readonly { readonly key: string; readonly ms: number }[], count: number): { shardOf: number[]; loads: number[]; moved: number[] } => {
  const out = [...shardOf];
  const loads = new Array<number>(count).fill(0);
  items.forEach((item, i) => (loads[out[i]!]! += item.ms));
  const slack = (EVEN_SHARE * loads.reduce((s, l) => s + l, 0)) / count;
  const moved = new Set<number>();
  for (;;) {
    const [from, to] = [loads.indexOf(Math.max(...loads)), loads.indexOf(Math.min(...loads))];
    const gap = loads[from]! - loads[to]!;
    if (gap <= slack) break;
    let best = -1;
    const off = (i: number): number => Math.abs(items[i]!.ms - gap / 2);
    for (let i = 0; i < items.length; i++) {
      if (out[i] !== from || items[i]!.ms <= 0 || items[i]!.ms >= gap) continue;
      if (best < 0 || off(i) < off(best) || (off(i) === off(best) && items[i]!.key < items[best]!.key)) best = i;
    }
    if (best < 0) break;
    out[best] = to;
    loads[from]! -= items[best]!.ms;
    loads[to]! += items[best]!.ms;
    moved.add(best);
  }
  return { shardOf: out, loads, moved: [...moved].filter((i) => out[i] !== shardOf[i]) };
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
