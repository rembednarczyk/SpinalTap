/**
 * `--po <mutate.json…>` (decision of the user 26.12): in a later round only what is new runs. A
 * mutation keeps its earlier row when that row agreed, the mutation is the same, and neither its
 * file nor a test it ran changed since the commit of that row. A change elsewhere (a file the
 * mutated one imports) is not seen: the whole list runs once more before the change is handed over
 * only when such a file carries the behaviour the mutations guard.
 */
import { readFileSync } from "node:fs";
import { git } from "./copies.ts";
import { agrees, type MutationRow } from "./outcome.ts";
import { keyOf, type Mutation, type Spec } from "./spec.ts";

/** An earlier result, as `mutate.json` holds it. */
export interface Earlier {
  readonly sha: string;
  readonly rows: readonly MutationRow[];
}

/** An earlier `mutate.json`, or why it cannot be read. */
export const readEarlier = (path: string): Earlier | string => {
  try {
    const j = JSON.parse(readFileSync(path, "utf8")) as Partial<Earlier>;
    return typeof j.sha === "string" && Array.isArray(j.rows) ? { sha: j.sha, rows: j.rows } : `${path}: brak pól "sha" i "rows"`;
  } catch (e) {
    return `${path}: ${(e as Error).message}`;
  }
};

/** Files changed between two commits. */
export const changedBetween = (root: string, from: string, to: string): string[] =>
  from === to ? [] : git(root, "diff", "--name-only", "--no-renames", from, to).split("\n").filter(Boolean);

const under = (f: string, path: string): boolean => f === path || f.startsWith(path.endsWith("/") ? path : `${path}/`);

/** The earlier row a mutation keeps, marked with its commit; null: it has to run. */
export const keptRow = (m: Mutation, earlier: readonly Earlier[], changed: (from: string) => readonly string[]): MutationRow | null => {
  const key = keyOf(m);
  for (const e of earlier) {
    const row = e.rows.find((r) => r.key === key);
    if (!row || !agrees(row)) continue;
    const from = row.from ?? e.sha;
    if (changed(from).some((f) => [m.file, ...row.tests].some((p) => under(f, p)))) continue;
    return { ...row, name: m.name, from };
  }
  return null;
};

/** The spec without the mutations that keep an earlier row, and those rows by name; the newest result first in `earlier`. */
export const withoutKept = (spec: Spec, earlier: readonly Earlier[], changed: (from: string) => readonly string[]): { spec: Spec; kept: Map<string, MutationRow> } => {
  const seen = new Map<string, readonly string[]>();
  const once = (from: string): readonly string[] => {
    const known = seen.get(from) ?? changed(from);
    seen.set(from, known);
    return known;
  };
  const kept = new Map<string, MutationRow>();
  for (const m of spec.mutations) {
    const row = keptRow(m, earlier, once);
    if (row) kept.set(m.name, row);
  }
  return { spec: { ...spec, mutations: spec.mutations.filter((m) => !kept.has(m.name)) }, kept };
};

/** The rows of a run with the kept ones, in the order of the whole spec. */
export const inOrder = (spec: Spec, ran: readonly MutationRow[], kept: ReadonlyMap<string, MutationRow>): MutationRow[] =>
  spec.mutations.flatMap((m) => {
    const row = kept.get(m.name) ?? ran.find((r) => r.name === m.name);
    return row ? [row] : [];
  });
