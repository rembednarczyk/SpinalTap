/**
 * The tests of the baked tables (G-1862): `pnpm map:bake` writes tables over the whole map
 * (`barrier-cuts.generated.ts`, `city-map-game.generated.ts`) by running tests under
 * `CITY_MAP_BAKE=write`, and the same tests check the committed tables (`is the table …`). They read
 * the map's tiles through fixtures and reach the modules that read them only past hubs, so a change
 * to a tile's furniture alone (ADR-0094 E5, #1984) left `baked-terrain.test.ts` to CI. The list of
 * those tests is the script itself, and a test's inputs are what its imports reach at any depth: a
 * new table or a new tile layer needs no second list here.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { assetReaders, isAsset, standInsOf } from "./graph.ts";

/** The root's script that writes the tables again; `test:related` names it when it runs their tests. */
export const BAKE_SCRIPT = "map:bake";

/** The test files `script` runs, also through the scripts it calls (`pnpm -s map:bake:terrain`). */
export const bakeTests = (scripts: Readonly<Record<string, string>>, script = BAKE_SCRIPT): string[] => {
  const tests = new Set<string>();
  const seen = new Set<string>();
  const visit = (name: string): void => {
    const command = scripts[name];
    if (seen.has(name) || command === undefined) return;
    seen.add(name);
    for (const m of command.matchAll(/[^\s"']+\.test\.tsx?(?![\w.])/g)) tests.add(m[0]);
    for (const m of command.matchAll(/\bpnpm\s+(?:(?:-s|--silent)\s+)?(?:run\s+)?([\w:.-]+)/g)) visit(m[1]!);
  };
  visit(script);
  return [...tests].sort();
};

/** The scripts of the root's package.json at `root`; none without one (a throwaway checkout). */
export const rootScripts = (root: string): Record<string, string> => {
  const path = join(root, "package.json");
  if (!existsSync(path)) return {};
  return ((JSON.parse(readFileSync(path, "utf8")) as { scripts?: Record<string, string> }).scripts ?? {}) as Record<string, string>;
};

/** Whether a changed file can be the data of a table: a tile, a table generated before, or an asset. */
const isData = (file: string): boolean => standInsOf(file)[0] !== file || /\.generated\.tsx?$/.test(file) || isAsset(file);

/**
 * The tests of `tests` (the bake's) a change of the map's data reaches, and the changed files that do
 * it. Data of a test, among the files its imports reach at any depth (through hubs too): a tile whose
 * reading module is one of them, a generated table that is one (a table of an earlier step, or the
 * test's own one edited by hand), and an asset one of the test's helpers names (a test's fixture
 * opens the tiles' index). A change of code goes by the walk: it is no data.
 */
export const bakedTests = (
  rev: ReadonlyMap<string, ReadonlySet<string>>,
  sources: ReadonlyMap<string, string>,
  tests: readonly string[],
  changed: readonly string[],
): { tests: string[]; inputs: string[] } => {
  const data = [...new Set(changed.filter(isData))];
  if (data.length === 0) return { tests: [], inputs: [] };
  const imports = new Map<string, string[]>();
  for (const [to, by] of rev) for (const f of by) imports.set(f, [...(imports.get(f) ?? []), to]);
  const chosen: string[] = [];
  const inputs = new Set<string>();
  for (const test of tests.filter((t) => sources.has(t))) {
    const reach = new Set([test]);
    for (let front = [test]; front.length > 0; ) front = front.flatMap((f) => (imports.get(f) ?? []).filter((i) => !reach.has(i) && reach.add(i)));
    const helpers = new Map([...reach].filter((f) => sources.has(f)).map((f) => [f, sources.get(f)!] as const));
    const own = data.filter((f) => standInsOf(f).some((s) => s !== f && reach.has(s)) || (/\.generated\.tsx?$/.test(f) && reach.has(f)) || (isAsset(f) && assetReaders(helpers, [f]).length > 0));
    if (own.length === 0) continue;
    chosen.push(test);
    for (const f of own) inputs.add(f);
  }
  return { tests: chosen, inputs: [...inputs].sort() };
};
