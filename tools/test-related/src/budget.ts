/**
 * The choice of `pnpm test:related` by time (G-2206): of the tests near a change the nearest and, as near,
 * the quickest first, up to `seconds` of their recorded times (`pnpm test-time:refresh`). The limit of 40
 * files before it cut the direct importers by the alphabet: of 23 red tests of CI it missed (20–29.12), 13
 * imported a changed file themselves, and nine of those take under 5 s. Pattern: test prioritization by cost
 * under a time budget (greedy knapsack), as Bazel's test sizes and shards do by time, not by count.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isTest } from "./graph.ts";

const TIMES_FILE = "tools/test-time/data/file-times.json";

/** Seconds of a test file: recorded, or the median of the recorded for a new one. Null without the file (an old copy, a throwaway checkout). */
export const secondsOf = (root: string): ((test: string) => number) | null => {
  const path = join(root, TIMES_FILE);
  if (!existsSync(path)) return null;
  const { files } = JSON.parse(readFileSync(path, "utf8")) as { files: Record<string, number> };
  const sorted = Object.values(files).sort((a, b) => a - b);
  const usual = sorted[sorted.length >> 1] ?? 0;
  return (test) => (files[test] ?? usual) / 1000;
};

/** The tests of `ranked` that fit in `seconds`, by rank and then the quickest; one too long for what is left makes room for a quicker one farther. */
export const withinSeconds = (ranked: ReadonlyMap<string, number>, time: (test: string) => number, seconds: number): string[] => {
  let left = seconds;
  return [...ranked]
    .sort(([a, x], [b, y]) => x - y || time(a) - time(b) || a.localeCompare(b))
    .filter(([t]) => time(t) <= left && ((left -= time(t)), true))
    .map(([t]) => t);
};

/** The steps from the changed files to each test file that reaches one, through hubs too: what `vitest related` runs in CI. */
export const reachedTests = (rev: ReadonlyMap<string, ReadonlySet<string>>, changed: readonly string[]): Map<string, number> => {
  const steps = new Map(changed.map((f) => [f, 0]));
  for (const [f, d] of steps) for (const by of rev.get(f) ?? []) if (!steps.has(by)) steps.set(by, d + 1);
  return new Map([...steps].filter(([f]) => isTest(f)));
};
