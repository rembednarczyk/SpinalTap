/**
 * The tests near a change (decision of 30.11, `docs/decyzje.md` „Szybsze iteracje”): the test files
 * that import a changed file within `depth` steps of the import graph, never through a hub (a module
 * that more than `hub` files import: the content index, the renderer's facade), plus the known far
 * dependents of `data/far.json` and the golden tests behind any hub (`isGolden`). Pattern:
 * reverse-dependency test selection (as `jest --findRelatedTests`, `vitest related`, Bazel's
 * `rdeps`), cut at hubs; `vitest related` follows the whole graph and through the facades chose 114
 * files (9 min) for one renderer file.
 */
import { posix } from "node:path";

/** A source file's imports as written: relative paths and `@seki/<package>`. */
const IMPORT = /(?:import|export)\s[^"']*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)|^\s*import\s*["']([^"']+)["']/gm;

export const importsOf = (text: string): string[] => {
  const out: string[] = [];
  for (const m of text.matchAll(IMPORT)) {
    const spec = m[1] ?? m[2] ?? m[3];
    if (spec) out.push(spec);
  }
  return out;
};

const EXTENSIONS = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

/**
 * The repo path an import of `from` resolves to among the sources `files`, or else, named with its own
 * extension, among the other tracked files `onDisk` (G-1559: `./names.json`, `./look.css`,
 * `../changelog.mjs`), or null (a package outside the repo).
 */
export const resolveImport = (from: string, spec: string, files: ReadonlySet<string>, onDisk: ReadonlySet<string> = new Set()): string | null => {
  const base = spec.startsWith("@seki/") ? `packages/${spec.slice("@seki/".length)}/src/index` : spec.startsWith(".") ? posix.join(posix.dirname(from), spec) : null;
  if (base === null) return null;
  for (const ext of EXTENSIONS) {
    const p = (base + ext).replace(/\.js$/, ".ts");
    if (files.has(p)) return p;
  }
  return onDisk.has(base) ? base : null;
};

/** For each file, the files that import it; `onDisk` are the tracked files that are not sources. */
export const importers = (sources: ReadonlyMap<string, string>, onDisk: ReadonlySet<string> = new Set()): Map<string, Set<string>> => {
  const files = new Set(sources.keys());
  const rev = new Map<string, Set<string>>();
  for (const [file, text] of sources) {
    for (const spec of importsOf(text)) {
      const to = resolveImport(file, spec, files, onDisk);
      if (!to || to === file) continue;
      let set = rev.get(to);
      if (!set) rev.set(to, (set = new Set()));
      set.add(file);
    }
  }
  return rev;
};

export const isTest = (file: string): boolean => /\.test\.tsx?$/.test(file);

export interface Related {
  /** Test files with the number of steps from the nearest changed file (0: the change is a test). */
  readonly tests: Map<string, number>;
  /** The hubs the walk did not pass through. */
  readonly hubs: string[];
}

/**
 * The test files within `depth` import steps of the changed files. A hub (imported by more than
 * `hub` files) is not walked through: its importers are most of the repo. A test that imports a
 * changed file itself is kept even when that file is a hub. A test that takes from a file only what
 * the file passes on (`passing`, a barrel's importers, G-1854) is half a step farther: it reaches
 * the modules behind the barrel by their own edges.
 */
export const relatedTests = (
  rev: ReadonlyMap<string, ReadonlySet<string>>,
  changed: readonly string[],
  depth = 3,
  hub = 20,
  passing: ReadonlyMap<string, ReadonlySet<string>> = new Map(),
): Related => {
  const tests = new Map<string, number>();
  const hubs = new Set<string>();
  const seen = new Set<string>(changed);
  let front = [...changed];
  for (const c of changed) if (isTest(c)) tests.set(c, 0);
  for (let d = 1; d <= depth && front.length > 0; d++) {
    const next: string[] = [];
    for (const f of front) {
      const by = rev.get(f) ?? new Set<string>();
      // The changed files' own importing tests at any size; past them a hub stops the walk.
      if (d > 1 && by.size > hub) {
        hubs.add(f);
        continue;
      }
      for (const imp of by) {
        if (isTest(imp)) {
          const at = passing.get(f)?.has(imp) ? d + 0.5 : d;
          if (at < (tests.get(imp) ?? Infinity)) tests.set(imp, at);
          continue;
        }
        if (seen.has(imp)) continue;
        seen.add(imp);
        if ((rev.get(imp)?.size ?? 0) > hub) hubs.add(imp);
        else next.push(imp);
      }
    }
    front = next;
  }
  return { tests, hubs: [...hubs].sort() };
};

type Users = (file: string) => readonly string[];

/**
 * Whether `file` is a part of `whole` (G-2037): every way up from it by `usersOf` (its importers other
 * than tests) leads through `whole`, none past a hub or to a source nothing imports. Pattern: a
 * dominator of the import graph, as a bundler finds what a chunk alone needs.
 */
export const isPartOf = (file: string, whole: string, usersOf: Users, isHub: (file: string) => boolean): boolean => {
  if (file === whole) return false;
  const seen = new Set([file]);
  let reached = false;
  for (const f of seen) {
    const users = usersOf(f);
    if (users.length === 0 || isHub(f)) return false;
    for (const u of users) {
      if (u === whole) reached = true;
      else seen.add(u);
    }
  }
  return reached;
};

/** The one source `file` belongs to: its only user, or the user whose parts all the others are; undefined for a library. */
export const ownerOf = (file: string, usersOf: Users, isHub: (file: string) => boolean): string | undefined => {
  const users = usersOf(file);
  return users.find((u) => users.every((v) => v === u || isPartOf(v, u, usersOf, isHub)));
};

/** A golden value: 8 hex digits quoted, alone or after a count (`"6 408ae390"`), as `pnpm hashes:check` reads it. */
const GOLDEN = /["'`](?:-?\d+(?:\.\d+)? )?[0-9a-f]{8}["'`]/;
/** One kept beside the test, in a file: the traces of `police-unit-golden.test.ts` (G-2088). */
const STORED = /\.toMatch(?:File)?Snapshot\(/;

/**
 * A package's test that pins a golden hash (G-1532): the hash sums up all the test runs, so it hangs
 * on every module behind the index it imports, which the walk stops at as a hub. The tools' tests
 * pin no state of the game.
 */
export const isGolden = (file: string, text: string): boolean => file.startsWith("packages/") && isTest(file) && (GOLDEN.test(text) || STORED.test(text));

const escaped = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * A package's test that reads frozen data (G-1854): a file of its own test folder that is not code
 * (`fixtures/saves-before-tile-ids/city.json`), named in a string by its path or its folder's. The
 * data was written by the code at one state and does not follow it, like a golden hash: a save
 * fixture carries the schema's version, and the tests that import the version are more than the
 * limit (61 of `SAVE_SCHEMA_VERSION`, measurement 21.12), so the walk finds it but the limit cut it.
 */
export const isFrozen = (file: string, text: string, tracked: readonly string[]): boolean => {
  if (!file.startsWith("packages/") || !isTest(file)) return false;
  const home = `${posix.dirname(file)}/`;
  return tracked.some((d) => {
    if (!d.startsWith(home) || /\.(?:[cm]?[jt]sx?)$/.test(d)) return false;
    const rel = d.slice(home.length);
    const dir = posix.dirname(rel);
    const named = new RegExp(`["'\`](?:\\./)?(?:${escaped(rel)}["'\`]${dir === "." ? "" : `|${escaped(dir)}["'\`/]`})`);
    return named.test(text);
  });
};

/** The tests of `golden` that import a changed file at any depth, through hubs too. */
export const goldenTests = (rev: ReadonlyMap<string, ReadonlySet<string>>, changed: readonly string[], golden: ReadonlySet<string>): string[] => {
  const seen = new Set<string>(changed);
  let front = [...changed];
  while (front.length > 0) {
    const next: string[] = [];
    for (const f of front) {
      for (const imp of rev.get(f) ?? []) {
        if (seen.has(imp)) continue;
        seen.add(imp);
        next.push(imp);
      }
    }
    front = next;
  }
  return [...golden].filter((t) => seen.has(t)).sort();
};

/** The far dependents of `far` for the changed files (keys are repo paths). */
export const farTests = (far: Readonly<Record<string, unknown>>, changed: readonly string[]): string[] =>
  changed.flatMap((c) => {
    const list = far[c];
    return Array.isArray(list) ? list.filter((t): t is string => typeof t === "string") : [];
  });

/**
 * The map tiles (ADR-0114 E1a) import nothing and nothing imports them: a changed tile counts as
 * the modules that read it, the simulation's (`tables.ts`, `prop-table.ts`, and `map-table.ts`
 * for the city map's layer, ADR-0115 B3) and the tools' (`tile-tables.ts`); the traffic's baked
 * net (the `traffic` layer and the table of routes, ADR-0115 B3c5b), which the game does not read
 * yet, as the import's module of it (`traffic-layer.ts`). Any other file stands for itself.
 */
export const standInsOf = (file: string): string[] => {
  if (!file.startsWith("packages/app/public/map/") || !file.endsWith(".json")) return [file];
  if (file.endsWith(".traffic.json") || file.endsWith("/traffic-routes.json")) return ["tools/osm-import/src/traffic-layer.ts"];
  const sim = file.endsWith(".props.json")
    ? "packages/sim/src/content/lublin/prop-table.ts"
    : file.endsWith(".map.json")
      ? "packages/sim/src/content/lublin/map-table.ts"
      : "packages/sim/src/content/lublin/tables.ts";
  return [sim, "tools/osm-import/src/tile-tables.ts"];
};

/** Where assets of any kind lie and the extensions of assets wherever they lie: a test opens one by its name alone. */
const ASSET_HOME = /^(?:packages\/[^/]+\/public\/|data\/)|\.(?:glb|gltf|bin|png|jpe?g|webp|ktx2|hdr|ogg|mp3|wav|ink)$/;

/**
 * An asset (G-1556): a file the tests read from the disk, not a source. It imports nothing and nothing
 * imports it, so the walk cannot reach the tests that open it; `assetReaders` finds them by its name.
 * Any file but a `.ts` or `.tsx` is one, a data file of a tool or a register too (G-1566:
 * `tools/assets/sources.json`, `docs/glitches.md`). A map tile is not one: it stands for the modules
 * that read it (`standInsOf`), as before.
 */
export const isAsset = (file: string): boolean => !/\.tsx?$/.test(file) && standInsOf(file)[0] === file;

const PATH_CHAR = /[\w.@/-]/;
const QUOTE = new Set(['"', "'", "`"]);
/** A line of a comment: what it names in backticks is a note for the reader, not a read (G-1566). */
const COMMENT_LINE = /^\s*(?:\/\/|\/?\*)/;

/**
 * Whether `text` names `asset` in a string: its file name closing the string, after a path that is a
 * tail of the asset's folder (`"../../app/public/city/city-props.glb"`, `` `${root}/tools/x/a.json` ``).
 * The name alone (`"city-props.glb"`, `` `${dir}/car.glb` ``) counts only when `bare`. A name built at
 * run time is not seen, nor one in a comment.
 */
export const namesAsset = (text: string, asset: string, bare = true): boolean => {
  const name = posix.basename(asset);
  const folder = `/${posix.dirname(asset)}/`;
  for (let at = text.indexOf(name); at >= 0; at = text.indexOf(name, at + 1)) {
    if (!QUOTE.has(text[at + name.length] ?? "") || COMMENT_LINE.test(text.slice(text.lastIndexOf("\n", at) + 1, at))) continue;
    let from = at;
    while (from > 0 && PATH_CHAR.test(text[from - 1] ?? "")) from--;
    const before = text[from - 1] ?? "";
    const path = text.slice(from, at).replace(/^\/|^(?:\.\.?\/)+/, "");
    if ((before === "}" || QUOTE.has(before)) && (path === "" ? bare : folder.endsWith(`/${path}`))) return true;
  }
  return false;
};

/** The package or tool a file lies in (`tools/assets/`), or null. */
const homeOf = (file: string): string | null => /^(?:packages|tools)\/[^/]+\//.exec(file)?.[0] ?? null;

/**
 * Whether `reader` may name `asset` by its name alone: an asset of a public folder, of `data/` or of a
 * binary kind, a file of the root (the root's package.json joined to its path), or a file of the
 * reader's own package or tool. Elsewhere a bare name like sources.json or README.md is mostly another
 * file (G-1566).
 */
const bareFor = (reader: string, asset: string): boolean => {
  const home = homeOf(asset);
  return ASSET_HOME.test(asset) || !asset.includes("/") || (home !== null && reader.startsWith(home));
};

/**
 * The files that read the changed `assets` (G-1556): the tests and the tools that name one, and the
 * test helpers that do (the walk goes on from them). The packages' runtime sources name assets as
 * URLs for the browser, which no test fetches, so they stand for nothing.
 */
export const assetReaders = (sources: ReadonlyMap<string, string>, assets: readonly string[]): string[] =>
  assets.length === 0 ? [] : [...sources].filter(([f, text]) => !/^packages\/[^/]+\/src\//.test(f) && assets.some((a) => namesAsset(text, a, bareFor(f, a)))).map(([f]) => f);
