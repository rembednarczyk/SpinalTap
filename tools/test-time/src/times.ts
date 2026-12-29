/**
 * Time gate of the unit tests (ADR-0046, user decision 12.11): a test file of a pull request that
 * runs more than 50% and more than 2 s longer than the same file on main gets a warning. Not a red
 * test: the times come from shared CI runners. Each shard's files are compared with main scaled by
 * that shard's pace (`filePace`, G-1782). Pure functions, no clock: the times come in. The gate of
 * single tests, which fails the run (ADR-0083), is `gate.ts`.
 */
import { byCoverage, type Exception, type Gate, gateTests, median, PACE_MIN_MS, type TestTimes } from "./gate.ts";

/** Time of one test file, ms: the whole (import and tests) and the import part of it. */
export interface FileTime {
  readonly ms: number;
  readonly importMs: number;
}

/**
 * What one shard writes (`reporter.ts`): test file path relative to the root, its time; every
 * test's time and limit (none before ADR-0083); the runner's CPU model (none before G-1782).
 */
export interface TimesFile {
  readonly files: Readonly<Record<string, FileTime>>;
  readonly tests?: TestTimes;
  readonly cpu?: string;
}

export type Times = Readonly<Record<string, FileTime>>;

/**
 * Slower by more than half. Together with the absolute floor: a 0.2 s file at 0.4 s is +100% and
 * means nothing, so the relative limit alone would warn on noise.
 */
export const RELATIVE_LIMIT = 0.5;

/**
 * And by more than 2 s. Small files take 0.1-1 s and jump by a second from one run to the next on
 * a shared runner; a file that imports the city tables (`content/lublin/*.generated.ts`) pays
 * about 5 s for the import when its worker has not loaded them yet (docs/plany/czas-testow.md).
 * A real slowdown worth a look (a new full city `generate`, a loop played longer) costs seconds.
 */
export const ABSOLUTE_LIMIT_MS = 2000;

export const SLOWEST_COUNT = 10;

/**
 * A shard's pace against main comes from at least this many of its files that took `PACE_MIN_MS`
 * or more on main; with fewer (a pull request's few related files) its files compare unscaled.
 */
export const PACE_MIN_FILES = 10;

/**
 * The pace of one shard's runner against main (G-1782): the median of head/main over its files,
 * never below 1, as the growth of single tests (`gate.ts`, decision of 16.11). The runners' CPUs
 * differ up to 1.72 times (an AMD EPYC 7763 against a 9V45, 20.12): unscaled, #1923, a change of
 * engine alone, had 156 files of sim and tools "slower than main" by +50..+124% on two 7763s. A
 * factor per CPU model from a table goes stale with each new model and misses a busy host; the
 * shard's own files measure the machine of that run. One file slower than the rest of its shard
 * still stands out of the median.
 */
export const filePace = (base: Times, shard: Times): number => {
  const ratios = Object.entries(shard).flatMap(([f, t]) => {
    const b = base[f];
    return b && b.ms >= PACE_MIN_MS ? [t.ms / b.ms] : [];
  });
  return ratios.length >= PACE_MIN_FILES ? Math.max(1, median(ratios)) : 1;
};

/** A shard's runner and its pace against main (`filePace`). */
export interface ShardPace {
  readonly cpu: string | undefined;
  readonly pace: number;
}

export interface Slower {
  readonly file: string;
  readonly base: FileTime;
  readonly head: FileTime;
  /** The pace of the shard that ran it (`filePace`); main's time times this is what it is compared with. */
  readonly pace: number;
}

export interface Comparison {
  /** Files over both limits, the largest absolute slowdown first. */
  readonly slower: readonly Slower[];
  /** The slowest files of the pull request, with the main time when there is one. */
  readonly slowest: readonly { readonly file: string; readonly head: FileTime; readonly base: FileTime | undefined }[];
  readonly headTotalMs: number;
  /**
   * Sum on main over the files that ran here, undefined without a reference run: a pull request
   * runs only the tests related to its files (ADR-0046), so main's whole sum is no comparison.
   */
  readonly baseTotalMs: number | undefined;
  /** Files of main that did not run here (a pull request's partial run, or removed files). */
  readonly notRun: number;
  /** Files with no time on main (new, renamed, or no reference at all): never a warning. */
  readonly newFiles: number;
  /** Each shard's runner and pace, in the order of the shards given. */
  readonly shards: readonly ShardPace[];
}

/** Times of the shards in one set; a file in two shards (never, by Vitest's split) keeps the last. */
export const mergeTimes = (shards: readonly TimesFile[]): Times => Object.assign({}, ...shards.map((s) => s.files)) as Times;

/** The tests' times of the shards in one set; empty for a run from before ADR-0083. */
export const mergeTests = (shards: readonly TimesFile[]): TestTimes => Object.assign({}, ...shards.map((s) => s.tests ?? {})) as TestTimes;

/**
 * The gate of single tests over the shards as the reporter wrote them (`compare.ts`): each shard of
 * the pull request at its own pace, against the runs of main by their shards with their CPUs
 * (G-1847); runs from before ADR-0083, without tests' times, left out.
 */
export const gateRuns = (head: readonly TimesFile[], main: readonly (readonly TimesFile[])[], exceptions: readonly Exception[]): Gate =>
  gateTests(
    mergeTests(head),
    main.filter((run) => Object.keys(mergeTests(run)).length > 0),
    exceptions,
    head.flatMap((f) => byCoverage(mergeTests([f]))),
  );

const sum = (t: Times): number => Object.values(t).reduce((s, f) => s + f.ms, 0);

/** Slower than main at the runner's `pace`: both limits hold over main's time times the pace. */
export const isSlower = (base: FileTime, head: FileTime, pace = 1): boolean =>
  head.ms - base.ms * pace > ABSOLUTE_LIMIT_MS && head.ms > base.ms * pace * (1 + RELATIVE_LIMIT);

/**
 * Compare the pull request (`head`) with main (`base`, undefined when no reference run was found).
 * With the head's `shards`, each file against main at the pace of the shard that ran it; without
 * them, at the pace of the whole head.
 */
export const compareTimes = (base: Times | undefined, head: Times, shards: readonly TimesFile[] = []): Comparison => {
  const files = Object.keys(head).sort();
  const sets = shards.length > 0 ? shards : [{ files: head }];
  const paces = sets.map((sh): ShardPace => ({ cpu: sh.cpu, pace: base ? filePace(base, sh.files) : 1 }));
  const paceOf = new Map<string, number>();
  sets.forEach((sh, i) => {
    for (const f of Object.keys(sh.files)) if (!paceOf.has(f)) paceOf.set(f, paces[i]!.pace);
  });
  const slower = files
    .flatMap((file): Slower[] => {
      const b = base?.[file];
      const pace = paceOf.get(file) ?? 1;
      return b && isSlower(b, head[file]!, pace) ? [{ file, base: b, head: head[file]!, pace }] : [];
    })
    .sort((x, y) => y.head.ms - y.base.ms * y.pace - (x.head.ms - x.base.ms * x.pace) || x.file.localeCompare(y.file));
  const slowest = [...files]
    .sort((x, y) => head[y]!.ms - head[x]!.ms || x.localeCompare(y))
    .slice(0, SLOWEST_COUNT)
    .map((file) => ({ file, head: head[file]!, base: base?.[file] }));
  return {
    slower,
    slowest,
    headTotalMs: sum(head),
    baseTotalMs: base ? sum(Object.fromEntries(files.flatMap((f) => (base[f] ? [[f, base[f]]] : [])))) : undefined,
    notRun: base ? Object.keys(base).filter((f) => !head[f]).length : 0,
    newFiles: files.filter((f) => !base?.[f]).length,
    shards: paces,
  };
};

const s = (ms: number): string => (ms / 1000).toFixed(1);
const pct = (base: number, head: number): string => (base > 0 ? `${head >= base ? "+" : ""}${Math.round(((head - base) / base) * 100)}%` : "new");

/** The change against main at its shard's pace, when that is over 1. */
const atPace = (x: Slower): string => (x.pace > 1 ? `, ${pct(x.base.ms * x.pace, x.head.ms)} at its shard's pace ${x.pace.toFixed(2)}` : "");

/** One `::warning` line per slower file, for the GitHub log and the pull request annotations. */
export const warnings = (c: Comparison): string[] =>
  c.slower.map(
    (x) =>
      `::warning file=${x.file},title=Slower test file::${x.file}: ${s(x.base.ms)} s on main -> ${s(x.head.ms)} s (${pct(x.base.ms, x.head.ms)}${atPace(x)}; import ${s(x.base.importMs)} -> ${s(x.head.importMs)} s). Warning only, ADR-0046.`,
  );

/** Markdown for `$GITHUB_STEP_SUMMARY`. `reference` names the main run compared with. */
export const summary = (c: Comparison, reference: string | undefined): string => {
  const lines = ["## Unit test time", ""];
  const total = c.baseTotalMs === undefined ? `${s(c.headTotalMs)} s` : `${s(c.headTotalMs)} s (main ${s(c.baseTotalMs)} s, ${pct(c.baseTotalMs, c.headTotalMs)})`;
  const ran = c.notRun > 0 ? ` (${c.notRun} file${c.notRun === 1 ? "" : "s"} of main did not run: a partial run compares the files that ran)` : "";
  lines.push(`Sum over test files: ${total}${ran}. Reference: ${reference ?? "none found, nothing compared"}.`);
  lines.push(`Limit: more than ${RELATIVE_LIMIT * 100}% and more than ${s(ABSOLUTE_LIMIT_MS)} s slower than main times the pace of the shard's runner. New files: ${c.newFiles}.`);
  const paces = c.shards.map((p, i) => `${i + 1}: ${p.pace.toFixed(2)}${p.cpu ? ` (${p.cpu})` : ""}`).join(", ");
  lines.push(`Shards' paces against main (median of now/main over files of ${s(PACE_MIN_MS)} s or more, at least ${PACE_MIN_FILES}, never below 1): ${paces}.`, "");
  if (c.slower.length > 0) {
    lines.push(`### Slower than main (${c.slower.length})`, "", "| File | main [s] | now [s] | change | pace | import main / now [s] |", "|---|---:|---:|---:|---:|---:|");
    for (const x of c.slower) lines.push(`| ${x.file} | ${s(x.base.ms)} | ${s(x.head.ms)} | ${pct(x.base.ms, x.head.ms)} | ${x.pace.toFixed(2)} | ${s(x.base.importMs)} / ${s(x.head.importMs)} |`);
    lines.push("");
  } else if (reference) lines.push("No test file over the limit.", "");
  lines.push(`### Slowest ${c.slowest.length}`, "", "| File | now [s] | import [s] | main [s] |", "|---|---:|---:|---:|");
  for (const x of c.slowest) lines.push(`| ${x.file} | ${s(x.head.ms)} | ${s(x.head.importMs)} | ${x.base ? s(x.base.ms) : "-"} |`);
  return `${lines.join("\n")}\n`;
};
