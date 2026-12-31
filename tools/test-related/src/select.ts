/**
 * The choice of `pnpm test:related` as a function: the test files near `changed` in the checkout `root`
 * (its tracked `packages` and `tools` sources), nearest first. The gate takes them by time, with the
 * tests that read a directory (`GATE_DEFAULTS`, G-2206, G-1888); the tools that run tests of a file of
 * their own (`pnpm mutate` on a mutation without `testy`, ADR-0122 P21) at most `max` and the golden
 * tests the change reaches.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { bakeTests, bakedTests, rootScripts } from "./bake.ts";
import { msOf, withinMs } from "./budget.ts";
import { EVENTS_FILE, changedEvents, emittedEvents, eventDependents } from "./events.ts";
import { namedImporters } from "./names.ts";
import { assetReaders, farTests, goldenTests, importers, isAsset, isFrozen, isGolden, isPartOf, isTest, ownerOf, relatedTests, standInsOf } from "./graph.ts";
import { readersOf, readingTests } from "./readers.ts";

export interface SelectOptions {
  readonly depth: number;
  readonly hub: number;
  readonly max: number;
  /** The seconds of recorded time the rest takes instead of `max` files; also turns on the tests of `readers.json` and the quick ones past the hubs. */
  readonly seconds?: number;
  /** The change's own tests alone (`OWN_DEFAULTS`): the changed ones, and up to `seconds` of those that import or read a changed file themselves. */
  readonly own?: boolean;
  /** The branch the change is against: a changed `DomainEvents` entry is one that differs from its merge base. */
  readonly base?: string;
}

export const SELECT_DEFAULTS: SelectOptions = { depth: 3, hub: 20, max: 40 };
/** The gate's choice: with 250 s it takes as long as the 40 nearest files did on the last five branches of 29.12 (+2 % of recorded time). */
export const GATE_DEFAULTS: SelectOptions = { ...SELECT_DEFAULTS, seconds: 250 };
/** What an author runs before handing a change over, CI the rest on the pull request (decision of the user 31.12). */
export const OWN_DEFAULTS: SelectOptions = { ...SELECT_DEFAULTS, depth: 1, seconds: 60, own: true };
/** A test past the hubs runs when it takes at most `each` ms, the quickest first, up to `all` ms together: a save's frozen fixture takes 0.1 s. */
export const QUICK = { each: 300, all: 30_000 };

/** `file` at the merge base of `base` and HEAD: null when it is not there, undefined when there is no base. */
const atBase = (root: string, base: string, file: string): string | null | undefined => {
  const git = (...a: string[]): string => execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 });
  let sha: string;
  try {
    sha = git("merge-base", base, "HEAD").trim();
  } catch {
    return undefined;
  }
  try {
    return git("show", `${sha}:${file}`);
  } catch {
    return null;
  }
};

/**
 * The events a change touches (G-1721): those the changed sources emit, and those whose definition
 * in `DomainEvents` differs from the base (none when the base is unknown); `byOwners`, those the
 * `owners` of a changed module emit and the change does not (G-1744).
 */
const eventsOf = (root: string, sources: ReadonlyMap<string, string>, code: readonly string[], base: string, owners: readonly string[]): { own: string[]; byOwners: string[] } => {
  const definitions = sources.get(EVENTS_FILE);
  if (definitions === undefined) return { own: [], byOwners: [] };
  const known = new Set(changedEvents(null, definitions));
  const emitted = (files: readonly string[]): string[] => files.filter((f) => f !== EVENTS_FILE).flatMap((f) => emittedEvents(sources.get(f) ?? "", known));
  const events = new Set(emitted(code));
  if (code.includes(EVENTS_FILE)) {
    const before = atBase(root, base, EVENTS_FILE);
    if (before !== undefined) for (const e of changedEvents(before, definitions)) events.add(e);
  }
  return { own: [...events].sort(), byOwners: [...new Set(emitted(owners))].filter((e) => !events.has(e)).sort() };
};

export interface Selection {
  /** The changed files that are sources of the checkout (a map tile as the modules that read it; an asset is not one). */
  readonly code: readonly string[];
  /** The changed assets (`isAsset`), which stand for the files that name them. */
  readonly assets: readonly string[];
  /** Every test file near them, nearest first. */
  readonly tests: readonly string[];
  /** What is run: every golden, frozen and baked test of `tests` and the first `max` of the rest, or the gate's choice by time. */
  readonly chosen: readonly string[];
  /** The hubs the walk did not pass through. */
  readonly hubs: readonly string[];
  /** The tests of the baked tables (`pnpm map:bake`) the change's map data reaches, all of them in `chosen` (G-1862). */
  readonly baked: readonly string[];
  /** The tests of `chosen` that read a directory of the change (`readers.json`); none in a choice by count. */
  readonly reading: readonly string[];
}

/**
 * The gate's choice (`seconds`): the changed tests, those that always run (`must`), those that read a changed directory,
 * the guards the walk reached, the rest by time (`withinMs`), and the quick ones that reach the change past the hubs.
 */
const byTime = (root: string, changed: readonly string[], near: ReadonlyMap<string, number>, reached: readonly string[], must: ReadonlySet<string>, seconds: number) => {
  const time = msOf(root);
  if (time === null) return null;
  const readers = readersOf(root);
  const reading = readingTests(root, readers, changed);
  const sure = new Set([...must, ...reading, ...readers.guards.filter((t) => near.has(t)), ...[...near].filter(([, d]) => d === 0).map(([t]) => t)]);
  const rest = withinMs(new Map([...near].filter(([t]) => !sure.has(t))), time, seconds * 1000);
  const taken = new Set([...sure, ...rest]);
  // The quickest first whatever the steps: past a hub a step says little.
  const quick = withinMs(new Map(reached.filter((t) => !taken.has(t) && time(t) <= QUICK.each).map((t) => [t, 0])), time, QUICK.all);
  return { reading, chosen: new Set([...taken, ...quick]) };
};

/** The choice of `OWN_DEFAULTS` of the tests by their steps from the change: no golden test past a hub, no far dependent and no guard. */
const ownTests = (root: string, steps: ReadonlyMap<string, number>, seconds: number): { tests: string[]; chosen: string[] } => {
  const near = [...steps].filter(([f, d]) => d <= 1 && isTest(f)).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
  const time = msOf(root);
  const direct = new Map(near.filter(([, d]) => d > 0));
  const rest = new Set(time === null ? direct.keys() : withinMs(direct, time, seconds * 1000));
  return { tests: near.map(([t]) => t), chosen: near.filter(([t, d]) => d === 0 || rest.has(t)).map(([t]) => t) };
};

export const selectRelated = (root: string, changed: readonly string[], o: SelectOptions = SELECT_DEFAULTS): Selection => {
  // The index names a tracked file the change removed from the working tree too (G-1733): it is gone.
  const files = execFileSync("git", ["ls-files", "packages", "tools"], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 })
    .split("\n")
    .filter((f) => f !== "" && existsSync(join(root, f)));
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
  if (start.length === 0) {
    const reading = o.seconds === undefined || o.own ? [] : readingTests(root, readersOf(root), changed);
    return { code, assets, tests: reading, chosen: reading, hubs: [], baked: [], reading };
  }
  // Before the edges by name: a table's data is what its test's own imports reach.
  const baked = new Set(bakedTests(rev, sources, bakeTests(rootScripts(root)), changed).tests);
  // A changed module reaches the files that take its names through a package's index (G-1854: m1-loop,
  // CONTRACT_SITE_SPAWNS from @seki/sim). The modules farther keep the size their imports give them:
  // with every module's importers by name 13 of 77 sampled changes lost tests behind new hubs.
  const { named: byName, passing } = namedImporters(sources);
  for (const f of start) rev.set(f, new Set([...(rev.get(f) ?? []), ...(byName.get(f) ?? [])]));
  const near = relatedTests(rev, start, o.depth, o.hub, passing);
  // A test that reads a changed file is as near as one that imports it, not a changed test itself: the
  // readers of a register or a config do not push the code's own tests past the limit (G-1566).
  for (const t of readers) if (near.tests.get(t) === 0 && !code.includes(t)) near.tests.set(t, 1);
  if (o.own) return { code, assets, ...ownTests(root, near.tests, o.seconds ?? OWN_DEFAULTS.seconds!), hubs: [...near.hubs].sort(), baked: [], reading: [] };
  // A changed event stands for the tests that watch for it and the sources that listen to it (G-1721),
  // a step behind the direct importers: the bus lies between. A listener or a helper that is a hub stands for none.
  // A module one source alone imports is a part of it, split off at the limit of lines (traffic-siren.ts
  // of traffic-drive.ts, G-1744): it emits nothing itself, what it changes shows in the events of that
  // source. A module more sources share is a library, whose events stand for none (+0.2 tests a change,
  // not +1.1 as for any importer's events).
  const isHub = (f: string): boolean => (rev.get(f)?.size ?? 0) > o.hub;
  const usersOf = (f: string): string[] => [...(rev.get(f) ?? [])].filter((u) => !isTest(u));
  // So is one that the parts of that source import besides it (traffic-yield.ts of traffic-system.ts, G-2037): it alone leads to them all.
  // A part of a part (traffic-aside.ts of traffic-wrecks.ts, ADR-0133 P2b2) is one of the first source up that emits,
  // or that emits by its parts, as a system split into its steps does (traffic-system.ts by traffic-drive.ts).
  const known = new Set(changedEvents(null, sources.get(EVENTS_FILE) ?? ""));
  const emits = (f: string): boolean => emittedEvents(sources.get(f) ?? "", known).length > 0;
  /** The parts of `f` that emit when it does not itself; an index is a list of modules, which are no parts of it. */
  const voicesOf = (f: string): string[] =>
    emits(f) || /\/index\.tsx?$/.test(f) || isHub(f) ? [] : [...sources.keys()].filter((p) => rev.get(p)?.has(f) && isPartOf(p, f, usersOf, isHub) && emits(p));
  const ownersOf = (f: string): string[] => {
    const up = emits(f) ? [] : voicesOf(f);
    if (up.length > 0) return up;
    for (let owner = ownerOf(f, usersOf, isHub); owner !== undefined; owner = ownerOf(owner, usersOf, isHub)) {
      if (isHub(owner) || start.includes(owner) || up.includes(owner)) break;
      const voices = voicesOf(owner);
      up.push(owner, ...voices);
      if (emits(owner) || voices.length > 0) break;
    }
    return up;
  };
  const owners = [...new Set(code.flatMap(ownersOf))].filter((f) => !code.includes(f));
  const events = eventsOf(root, sources, code, o.base ?? "origin/main", owners);
  // The owner's events rank after the walk's tests of the same rank (3): they are a guess.
  const viaBus = [events.own, events.byOwners].map((named, step) => {
    const bus = eventDependents(sources, named, o.hub);
    const heard = [...bus.readers, ...bus.listeners].filter((f) => !start.includes(f) && (isTest(f) || !isHub(f)));
    const walk = relatedTests(rev, heard, Math.max(0, o.depth - 2 - step), o.hub, passing);
    for (const [t, d] of walk.tests) if (!start.includes(t)) near.tests.set(t, Math.min(near.tests.get(t) ?? Infinity, d + 2 + 1.5 * step));
    return [...walk.hubs, ...bus.crowded.map((e) => `${e} (event)`)];
  });
  const hubs = [...new Set([...near.hubs, ...viaBus.flat()])].sort();
  // A commit before the list (a copy of an old one for `pnpm mutate`) has no far dependents.
  const farPath = join(root, "tools/test-related/data/far.json");
  const far = existsSync(farPath) ? (JSON.parse(readFileSync(farPath, "utf8")) as Record<string, unknown>) : {};
  // The known far dependents rank with the direct importers: they are what the walk cannot see.
  // So do the golden tests the change reaches past a hub (G-1532).
  const golden = new Set(goldenTests(rev, start, new Set([...sources].filter(([f, text]) => isGolden(f, text)).map(([f]) => f))));
  for (const t of [...farTests(far, start), ...golden, ...baked]) if (sources.has(t)) near.tests.set(t, Math.min(near.tests.get(t) ?? 1, 1));
  const tests = [...near.tests].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([t]) => t).filter(isTest);
  // A test of frozen data that imports a changed module itself runs past the limit as a golden one
  // does (G-1854); farther, through other modules, it is one of the rest.
  const frozen = new Set(tests.filter((t) => (near.tests.get(t) ?? Infinity) <= 1 && isFrozen(t, sources.get(t) ?? "", files)));
  // The limit caps only the rest: a hub like the core's index has more tests of rank 1 than it (G-1533),
  // and a baked table goes stale by data the walk does not see as near (G-1862).
  const must = new Set(tests.filter((t) => golden.has(t) || frozen.has(t) || baked.has(t)));
  const inReach = goldenTests(rev, start, new Set([...sources.keys()].filter(isTest)));
  const gate = o.seconds === undefined ? null : byTime(root, changed, new Map(tests.map((t) => [t, near.tests.get(t)!])), inReach, must, o.seconds);
  if (gate !== null) {
    const all = [...new Set([...tests, ...[...gate.chosen].sort()])];
    return { code, assets, tests: all, chosen: all.filter((t) => gate.chosen.has(t)), hubs, baked: [...baked].sort(), reading: gate.reading };
  }
  let rest = 0;
  const chosen = tests.filter((t) => must.has(t) || rest++ < o.max);
  return { code, assets, tests, chosen, hubs, baked: [...baked].sort(), reading: [] };
};
