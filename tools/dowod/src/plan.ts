/**
 * What `pnpm mutate` is to run: the mutation file, the automatic ones (`--auto-progi`), the choice by
 * name (`--only`), the part of a machine (`--czesc`) and the rows kept from earlier results (`--po`).
 */
import { readFileSync } from "node:fs";
import type { MutateArgs } from "./args.ts";
import { autoMutations, autoPlan, planLines, type AutoPlan } from "./auto.ts";
import { shaOf } from "./copies.ts";
import type { MutationRow } from "./outcome.ts";
import { partOf } from "./remote.ts";
import { changedBetween, readEarlier, withoutKept, type Earlier } from "./since.ts";
import { parseSpec, type Spec } from "./spec.ts";
import { relatedOf } from "./users.ts";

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
const testLines = (root: string, sha: string, plan: AutoPlan, given: readonly string[]): string[] => {
  if (plan.run.length === 0) return [];
  if (given.length > 0) return [`testy mutacji automatycznych (podane): ${given.join(", ")}`];
  const head = shaOf(root, "HEAD") === sha ? "" : `; uwaga: z drzewa roboczego, nie z ${sha.slice(0, 8)}`;
  return [
    `testy powiązane kandydatów (jak w kopii commitu${head}):`,
    ...plan.run.map((c) => {
      const r = relatedOf(root, [c.file], [{ file: c.file, name: c.name }]);
      const users = r.users.length > 0 ? `, użycia po nazwie: ${r.users.join(", ")}` : "";
      return `- ${c.name}: ${r.tests.length}${users}; ${r.tests.join(", ")}`;
    }),
  ];
};

/** The file's mutations with the automatic ones (`--auto-progi`) after them, and what was found; null: `--lista` printed. */
const withAuto = (a: MutateArgs, root: string, sha: string, spec: Spec): { spec: Spec; lines: string[] } | null => {
  if (!a.auto) return { spec, lines: [] };
  const plan = autoPlan(root, a.auto, sha, spec.mutations);
  const lines = planLines(plan);
  const tests = a.auto.tests.length > 0 ? a.auto.tests : (spec.tests ?? []);
  if (a.auto.list) {
    console.log([...lines, ...testLines(root, sha, plan, tests)].join("\n"));
    return null;
  }
  return { spec: { ...spec, mutations: [...spec.mutations, ...autoMutations(plan.run, tests, spec.mutations.map((m) => m.name))] }, lines };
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
