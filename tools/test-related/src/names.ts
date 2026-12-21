/**
 * The modules behind a barrel (G-1854): a file that imports `{ SAVE_SCHEMA_VERSION }` from
 * `@seki/core` reads `core/src/save/save-snapshot.ts`, which the package's index only passes on
 * (`export * from "./save"`). The graph of `graph.ts` stops at the index as a hub, so a test of the app
 * that imports a constant of the simulation through `@seki/sim` was out of reach of a change to it
 * (m1-loop and `CONTRACT_SITE_SPAWNS`, item-level-session and `MIGRATIONS`). Pattern: resolving a
 * named import through re-exports to its declaration, as a bundler does before tree shaking.
 */
import { posix } from "node:path";
import { importsOf, resolveImport } from "./graph.ts";

/** What a module exports: its own names, the names it passes on from another module, and its `export *`. */
interface Exports {
  readonly own: ReadonlySet<string>;
  readonly passed: ReadonlyMap<string, { readonly spec: string; readonly name: string }>;
  readonly stars: readonly string[];
}

const DECLARED = /^export\s+(?:declare\s+)?(?:default\s+)?(?:async\s+)?(?:abstract\s+)?(?:const\s+enum|const|let|var|function\*?|class|enum|interface|type|namespace)\s+([\w$]+)/gm;
const LIST = /^export\s+(type\s+)?\{([^}]*)\}\s*(?:from\s*["']([^"']+)["'])?/gm;
const STAR = /^export\s+\*\s+from\s*["']([^"']+)["']/gm;

/** `a`, `b as c`, `type D`: the names of a brace list as `[name in the module, name outside]`, types left out. */
const listed = (list: string): [string, string][] =>
  list
    .replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s !== "" && !s.startsWith("type "))
    .map((s) => {
      const [inner, outer] = s.split(/\s+as\s+/);
      return [inner!.trim(), (outer ?? inner!).trim()];
    });

export const exportsOf = (text: string): Exports => {
  const own = new Set<string>();
  const passed = new Map<string, { spec: string; name: string }>();
  for (const m of text.matchAll(DECLARED)) own.add(m[1]!);
  if (/^export\s+default\s/m.test(text)) own.add("default");
  for (const m of text.matchAll(LIST)) {
    if (m[1]) continue;
    for (const [inner, outer] of listed(m[2]!)) {
      if (m[3]) passed.set(outer, { spec: m[3], name: inner });
      else own.add(outer);
    }
  }
  return { own, passed, stars: [...text.matchAll(STAR)].map((m) => m[1]!) };
};

/** An import with a clause: `import { a, b as c } from "x"`, `import d, { e } from "x"`, `import type { F } from "x"`, `import * as n from "x"`. */
const IMPORT = /^import\s+(type\s+)?([^"';]*?)\s*from\s*["']([^"']+)["']/gm;

/** An import's values by name (a default one as `default`); null for a namespace (`* as n`), which takes them all. */
export interface NamedImport {
  readonly spec: string;
  readonly names: readonly string[] | null;
}

export const namedImportsOf = (text: string): NamedImport[] =>
  [...text.matchAll(IMPORT)].map((m) => {
    const clause = m[2]!;
    if (m[1]) return { spec: m[3]!, names: [] };
    if (clause.includes("*")) return { spec: m[3]!, names: null };
    const brace = clause.indexOf("{");
    const head = (brace < 0 ? clause : clause.slice(0, brace)).replace(",", "").trim();
    const list = brace < 0 ? [] : listed(clause.slice(brace + 1, clause.lastIndexOf("}"))).map(([inner]) => inner);
    return { spec: m[3]!, names: [...(head ? ["default"] : []), ...list] };
  });

export interface NamedGraph {
  /** For each declaring module, the files that import a value of it through a barrel. */
  readonly named: Map<string, Set<string>>;
  /**
   * For each barrel, the files whose imports of it are all passed on (every value declared elsewhere)
   * or of types alone: a change to the barrel reaches them only as far as it changes what it passes on.
   */
  readonly passing: Map<string, Set<string>>;
}

const add = (map: Map<string, Set<string>>, key: string, value: string): void => {
  let set = map.get(key);
  if (!set) map.set(key, (set = new Set()));
  set.add(value);
};

/**
 * The edges behind the barrels: `importer → declaring module` for every value a file imports from a
 * module that only passes it on. A name not found (a destructured export, a name built at run time)
 * adds no edge; the edge to the barrel (`importers`) stays as it was.
 */
export const namedImporters = (sources: ReadonlyMap<string, string>): NamedGraph => {
  const files = new Set(sources.keys());
  // A package's name and a folder's path come back in thousands of files.
  const resolved = new Map<string, string | null>();
  const resolve = (from: string, spec: string): string | null => {
    const key = spec.startsWith(".") ? `${posix.dirname(from)}/\0${spec}` : spec;
    let to = resolved.get(key);
    if (to === undefined) resolved.set(key, (to = resolveImport(from, spec, files)));
    return to;
  };
  // Each module's table of names to the modules that declare them, built once; a module met again
  // within its own table (a cycle of `export *`) gives nothing there.
  const tables = new Map<string, Map<string, string>>();
  const tableOf = (file: string): ReadonlyMap<string, string> => {
    const known = tables.get(file);
    if (known) return known;
    const table = new Map<string, string>();
    tables.set(file, table);
    const e = exportsOf(sources.get(file) ?? "");
    for (const name of e.own) table.set(name, file);
    for (const [name, via] of e.passed) {
      const next = resolve(file, via.spec);
      const at = next ? tableOf(next).get(via.name) : undefined;
      if (at) table.set(name, at);
    }
    for (const spec of e.stars) {
      const star = resolve(file, spec);
      for (const [name, at] of star ? tableOf(star) : []) if (name !== "default" && !table.has(name)) table.set(name, at);
    }
    return table;
  };
  const named = new Map<string, Set<string>>();
  const passing = new Map<string, Set<string>>();
  for (const [file, text] of sources) {
    // A module is passed through when every import of it (`importsOf`: a side effect, a re-export, a
    // dynamic one too) is one of types or of values declared elsewhere.
    const left = new Map<string, number>();
    for (const spec of importsOf(text)) {
      const to = resolve(file, spec);
      if (to) left.set(to, (left.get(to) ?? 0) + 1);
    }
    for (const { spec, names } of namedImportsOf(text)) {
      const to = resolve(file, spec);
      if (!to) continue;
      let all = names !== null;
      for (const name of names ?? []) {
        const at = tableOf(to).get(name);
        if (at && at !== to && at !== file) add(named, at, file);
        else all = false;
      }
      if (all) left.set(to, (left.get(to) ?? 0) - 1);
    }
    for (const [to, n] of left) if (n === 0) add(passing, to, file);
  }
  return { named, passing };
};
