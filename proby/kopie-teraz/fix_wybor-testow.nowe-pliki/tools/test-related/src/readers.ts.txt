/**
 * The tests a change reaches by a directory they list or the tree they scan, not by an import or a name
 * in their text (G-1888): `data/readers.json`. The list in `tools/ci-scope` (`READ_BY`, `CROSS_CUTTING`)
 * is CI's, by whole packages.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface Readers {
  /** `reads`: a regular expression over the paths of the changed files. */
  readonly readers: readonly { readonly reads: string; readonly tests: readonly string[] }[];
  /** The tests that hold the whole city to a committed list: they run whenever the walk reaches them. */
  readonly guards: readonly string[];
}

/** The list of the checkout `root`; empty for a commit before it. */
export const readersOf = (root: string): Readers => {
  const path = join(root, "tools/test-related/data/readers.json");
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Readers) : { readers: [], guards: [] };
};

/** The tests of the list that read a place of the change and are in the checkout `root`. */
export const readingTests = (root: string, { readers }: Readers, changed: readonly string[]): string[] => {
  const tests = readers.filter((r) => changed.some((f) => new RegExp(r.reads).test(f))).flatMap((r) => r.tests);
  return [...new Set(tests)].filter((t) => existsSync(join(root, t))).sort();
};
