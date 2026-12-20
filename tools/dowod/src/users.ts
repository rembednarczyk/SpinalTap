/**
 * The tests of an automatic threshold mutation (G-1814): the tests near the file of the constant,
 * and the tests near every file that imports the constant by its name, from that file or through a
 * module that re-exports it (`export * from`, `export { NAME } from`). The walk of `test:related`
 * from the definition alone stops at a hub or at its depth before the tests of a user: RAM_SPEED of
 * `police-ram.ts`, used in `crash-deeds.ts`, whose tests reach it through its events.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { resolveImport } from "../../test-related/src/graph.ts";
import { selectRelated } from "../../test-related/src/select.ts";

/** A constant an automatic mutation moves: its file and its name. */
export interface Constant {
  readonly file: string;
  readonly name: string;
}

// `import|export [type] <clause> from "<spec>"`, the clause `*`, `* as ns`, `{ … }` (over lines too),
// `name` or `name, { … }`: a statement without `;` before a later import is not read as one.
const STATEMENT = /^\s*(import|export)\s+(?:type\s+)?(\*(?:\s+as\s+[\w$]+)?|\{[^}]*\}|[\w$]+(?:\s*,\s*(?:\{[^}]*\}|\*\s+as\s+[\w$]+))?)\s*from\s*["']([^"']+)["']/gm;

const names = (clause: string, name: string): boolean => new RegExp(`(^|[^A-Za-z0-9_$])${name}($|[^A-Za-z0-9_$])`).test(clause);

/**
 * The files of `sources` (path → text) that import `c.name` from `c.file` or from a module that
 * re-exports it, at any step; tests too. A module that only re-exports it is no user, nor the file itself.
 */
export const constantUsers = (sources: ReadonlyMap<string, string>, c: Constant): string[] => {
  const files = new Set(sources.keys());
  const statements = new Map<string, { kind: string; clause: string; from: string | null }[]>();
  for (const [f, text] of sources) {
    statements.set(
      f,
      [...text.matchAll(STATEMENT)].map((m) => ({ kind: m[1]!, clause: m[2]!, from: resolveImport(f, m[3]!, files) })),
    );
  }
  const providers = new Set([c.file]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [f, ss] of statements) {
      if (providers.has(f)) continue;
      if (ss.some((s) => s.kind === "export" && s.from !== null && providers.has(s.from) && (s.clause === "*" || names(s.clause, c.name)))) {
        providers.add(f);
        grew = true;
      }
    }
  }
  // `import * as ns` names the module, not the constant: a user when its text names the constant.
  const uses = (f: string, clause: string): boolean => names(clause, c.name) || (/^\*\s+as\s/.test(clause) && names(sources.get(f) ?? "", c.name));
  return [...statements]
    .filter(([f, ss]) => f !== c.file && ss.some((s) => s.kind === "import" && s.from !== null && providers.has(s.from) && uses(f, s.clause)))
    .map(([f]) => f)
    .sort();
};

/** The tracked `.ts` and `.tsx` sources of `packages` and `tools` in the checkout `root`, as `test:related` reads them. */
export const sourcesOf = (root: string): Map<string, string> => {
  const out = new Map<string, string>();
  for (const f of execFileSync("git", ["ls-files", "packages", "tools"], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 }).split("\n")) {
    if (!/\.tsx?$/.test(f) || f.includes("node_modules") || !existsSync(join(root, f))) continue;
    out.set(f, readFileSync(join(root, f), "utf8"));
  }
  return out;
};

/** The tests near `files` and near the users of `constants`, as `pnpm test:related` chooses them, and those users. */
export const relatedOf = (root: string, files: readonly string[], constants: readonly Constant[] = []): { tests: string[]; users: string[] } => {
  const sources = constants.length > 0 ? sourcesOf(root) : new Map<string, string>();
  const users = [...new Set(constants.flatMap((c) => constantUsers(sources, c)))].filter((u) => !files.includes(u));
  return { tests: [...selectRelated(root, [...files, ...users]).chosen], users };
};
