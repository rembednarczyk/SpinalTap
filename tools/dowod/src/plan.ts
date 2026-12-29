/**
 * What `pnpm mutate` is to run: the mutation file, the automatic ones (`--auto-progi`, `--auto-linie`), the choice
 * by name (`--only`), the part of a machine (`--czesc`) and the rows kept from earlier results (`--po`).
 */
import { readFileSync } from "node:fs";
import type { AutoArgs, MutateArgs } from "./args.ts";
import { autoMutations, autoPlan, planLines } from "./auto.ts";
import { shaOf } from "./copies.ts";
import { lineMutations, linesPlan, linesPlanLines, type LinesPlan } from "./logic.ts";
import type { MutationRow } from "./outcome.ts";
import { partOf } from "./remote.ts";
import { changedBetween, readEarlier, withoutKept, type Earlier } from "./since.ts";
import { parseSpec, type Spec } from "./spec.ts";
import { relatedOf, type Constant } from "./users.ts";

const readSpec = (path: string | null): Spec | string[] => {
  if (path === null) return { description: "", mutations: [] };
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    return [`${path}: ${(e as Error).message}`];
  }
  const r = parseSpec(json);
  return "errors" in r ? r.errors.map((e) => `${path}: ${e}`) : r.spec;
};

const onlyOf = (spec: Spec, only: readonly string[]): Spec | string[] => {
  if (only.length === 0) return spec;
  const unknown = only.filter((n) => !spec.mutations.some((m) => m.name === n));
  if (unknown.length > 0) return [`--only: brak mutacji ${unknown.join(", ")}`];
  return { ...spec, mutations: spec.mutations.filter((m) => only.includes(m.name)) };
};

/**
 * `--lista`: the tests each candidate's mutations would run, the given ones or the related ones with
 * those of its users by name (G-1814), chosen in the caller's checkout, not in a copy of the commit.
 */
const testLines = (root: string, sha: string, what: string, made: readonly { label: string; constant: Constant }[], given: readonly string[]): string[] => {
  if (made.length === 0) return [];
  if (given.length > 0) return [`testy mutacji automatycznych (podane): ${given.join(", ")}`];
  const head = shaOf(root, "HEAD") === sha ? "" : `; uwaga: z drzewa roboczego, nie z ${sha.slice(0, 8)}`;
  return [
    `testy powiązane ${what} (jak w kopii commitu${head}):`,
    ...made.map(({ label, constant }) => {
      const r = relatedOf(root, [constant.file], constant.name === "" ? [] : [constant]);
      const users = r.users.length > 0 ? `, użycia po nazwie: ${r.users.join(", ")}` : "";
      return `- ${label}: ${r.tests.length}${users}; ${r.tests.join(", ")}`;
    }),
  ];
};

/** The declarations the lines' mutations are in, each once: a file's own related tests when it is in none. */
const placesOf = (plan: LinesPlan): { label: string; constant: Constant }[] => {
  const places = new Map(plan.run.map((m) => [`${m.file} ${m.symbol ?? ""}`.trim(), { file: m.file, name: m.symbol ?? "" }]));
  return [...places].map(([label, constant]) => ({ label, constant }));
};

/** The file's mutations with the automatic ones (`--auto-progi`, `--auto-linie`) after them, and what was found; null: `--lista` printed. */
const withAuto = (a: MutateArgs, root: string, sha: string, spec: Spec): { spec: Spec; lines: string[] } | null => {
  const lines: string[] = [];
  const mutations = [...spec.mutations];
  const names = (): string[] => mutations.map((m) => m.name);
  const given = (o: AutoArgs): readonly string[] => (o.tests.length > 0 ? o.tests : (spec.tests ?? []));
  const listed = (o: AutoArgs, tests: () => string[]): string[] => (o.list ? tests() : []);
  if (a.auto) {
    const plan = autoPlan(root, a.auto, sha, spec.mutations);
    mutations.push(...autoMutations(plan.run, given(a.auto), names()));
    const made = plan.run.map((c) => ({ label: c.name, constant: { file: c.file, name: c.name } }));
    lines.push(...planLines(plan), ...listed(a.auto, () => testLines(root, sha, "kandydatów", made, given(a.auto!))));
  }
  if (a.lines) {
    const plan = linesPlan(root, a.lines, sha, spec.mutations);
    mutations.push(...lineMutations(plan, given(a.lines), names()));
    lines.push(...linesPlanLines(plan), ...listed(a.lines, () => testLines(root, sha, "zmienionych linii", placesOf(plan), given(a.lines!))));
  }
  if ((a.auto ?? a.lines)?.list) {
    console.log(lines.join("\n"));
    return null;
  }
  return { spec: { ...spec, mutations }, lines };
};

export interface Work {
  /** Every mutation of the call, the kept ones with them. */
  readonly whole: Spec;
  /** The ones to run now. */
  readonly now: Spec;
  readonly kept: ReadonlyMap<string, MutationRow>;
  /** What to print over the table. */
  readonly lines: readonly string[];
}

/** The work of a call, the reasons it is wrong, or null when `--lista` printed its answer. */
export const workOf = (a: MutateArgs, root: string, sha: string): Work | string[] | null => {
  const read = readSpec(a.spec);
  if (Array.isArray(read)) return read;
  const made = withAuto(a, root, sha, read);
  if (!made) return null;
  const chosen = onlyOf(made.spec, a.only);
  if (Array.isArray(chosen)) return chosen;
  const whole = a.part ? { ...chosen, mutations: partOf(chosen.mutations, a.part.k, a.part.n) } : chosen;
  const earlier = a.after.map(readEarlier);
  const bad = earlier.filter((e): e is string => typeof e === "string");
  if (bad.length > 0) return bad;
  const { spec: now, kept } = withoutKept(whole, earlier as Earlier[], (from) => changedBetween(root, from, sha));
  return { whole, now, kept, lines: a.after.length > 0 ? [...made.lines, `--po: ${kept.size} z ${whole.mutations.length} bez zmian od zielonego wyniku, do uruchomienia ${now.mutations.length}`] : made.lines };
};
