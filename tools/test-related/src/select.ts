/**
 * The choice of `pnpm test:related` as a function, for the tools that run tests of a file of their
 * own (`pnpm mutate` on a mutation without `testy`, ADR-0122 P21): the test files near `changed` in
 * the checkout `root` (its tracked `packages` and `tools` sources), nearest first, at most `max` and
 * the golden tests the change reaches.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { assetReaders, farTests, goldenTests, importers, isAsset, isGolden, isTest, relatedTests, standInsOf } from "./graph.ts";

export interface SelectOptions {
  readonly depth: number;
  readonly hub: number;
  readonly max: number;
}

export const SELECT_DEFAULTS: SelectOptions = { depth: 3, hub: 20, max: 40 };

export interface Selection {
  /** The changed files that are sources of the checkout (a map tile as the modules that read it; an asset is not one). */
  readonly code: readonly string[];
  /** The changed assets (`isAsset`), which stand for the files that name them. */
  readonly assets: readonly string[];
  /** Every test file near them, nearest first. */
  readonly tests: readonly string[];
  /** The first `max` of `tests` that are not golden and every golden one: what is run. */
  readonly chosen: readonly string[];
  /** The hubs the walk did not pass through. */
  readonly hubs: readonly string[];
}

export const selectRelated = (root: string, changed: readonly string[], o: SelectOptions = SELECT_DEFAULTS): Selection => {
  const files = execFileSync("git", ["ls-files", "packages", "tools"], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 }).split("\n");
  const sources = new Map<string, string>();
  for (const f of files) {
    if (!/\.tsx?$/.test(f) || f.includes("node_modules")) continue;
    sources.set(f, readFileSync(join(root, f), "utf8"));
  }
  const rev = importers(sources, new Set(files.filter((f) => !sources.has(f))));
  // A changed map tile stands for the modules that read it (ADR-0114 E1a); a file a source imports
  // by its own extension (`./names.json`, G-1559) is in the graph as a source is.
  const code = [...new Set(changed.flatMap(standInsOf))].filter((f) => sources.has(f) || rev.has(f));
  // A changed asset stands for the files that name it (G-1556); a change to the code alone has none.
  const assets = [...new Set(changed.filter(isAsset))];
  const readers = assetReaders(sources, assets);
  const start = [...new Set([...code, ...readers])];
  if (start.length === 0) return { code, assets, tests: [], chosen: [], hubs: [] };
  const near = relatedTests(rev, start, o.depth, o.hub);
  // A test that reads a changed file is as near as one that imports it, not a changed test itself: the
  // readers of a register or a config do not push the code's own tests past the limit (G-1566).
  for (const t of readers) if (near.tests.get(t) === 0 && !code.includes(t)) near.tests.set(t, 1);
  // A commit before the list (a copy of an old one for `pnpm mutate`) has no far dependents.
  const farPath = join(root, "tools/test-related/data/far.json");
  const far = existsSync(farPath) ? (JSON.parse(readFileSync(farPath, "utf8")) as Record<string, unknown>) : {};
  // The known far dependents rank with the direct importers: they are what the walk cannot see.
  // So do the golden tests the change reaches past a hub (G-1532).
  const golden = new Set(goldenTests(rev, start, new Set([...sources].filter(([f, text]) => isGolden(f, text)).map(([f]) => f))));
  for (const t of [...farTests(far, start), ...golden]) if (sources.has(t)) near.tests.set(t, Math.min(near.tests.get(t) ?? 1, 1));
  const tests = [...near.tests].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([t]) => t).filter(isTest);
  // The limit caps only the rest: a hub like the core's index has more tests of rank 1 than it (G-1533).
  let rest = 0;
  return { code, assets, tests, chosen: tests.filter((t) => golden.has(t) || rest++ < o.max), hubs: near.hubs };
};
