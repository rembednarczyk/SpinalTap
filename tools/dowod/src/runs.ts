/**
 * The runs of `pnpm mutate` and `pnpm dowod` over a port of copies and test runs (ADR-0122 P3, P4):
 * every mutation on a clean copy of the commit, one copy a run, put back to the commit before each
 * mutation and removed at the end (also on an error), a baseline run of all the tests without a
 * mutation, and the proof's two runs. One copy keeps Vitest's cache of transformed modules from
 * mutation to mutation (26.12: with a new copy each, two thirds of a run went on transforming). The real port
 * (`copies.ts`) makes git worktrees; the test gives a fake one, so the order and the cleanup are
 * tested without git and Vitest.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { outcomeOf, proofOf, resultText, type MutationRow, type Outcome, type Proof } from "./outcome.ts";
import { applyMutation, keyOf, type Mutation, type Spec } from "./spec.ts";
import type { Constant } from "./users.ts";

/** A clean copy of the commit, never the caller's checkout. */
export interface Copy {
  readonly dir: string;
}

export interface Ports {
  /** A fresh copy of the commit; `tag` names it (and its logs). */
  open(tag: string): Copy;
  /** Puts every tracked file of the copy back to the commit and removes the untracked ones. */
  reset(copy: Copy): void;
  /** Removes the copy. Never throws. */
  close(copy: Copy): void;
  /** Runs the tests in the copy; their outcome. `bail`: ends at the first failed test. */
  runTests(copy: Copy, tests: readonly string[], tag: string, bail?: boolean): Promise<Outcome>;
  /**
   * The test files near `files` in the copy, as `pnpm test:related` chooses them (a mutation without
   * `testy`), and near the files that import `constants` by name (an automatic mutation, G-1814).
   */
  relatedTests(copy: Copy, files: readonly string[], constants?: readonly Constant[]): string[];
  /** Puts the base's version of the files into the copy (a file the base has not: removed). */
  restore(copy: Copy, files: readonly string[]): void;
}

const seconds = (t0: number): number => Math.round((Date.now() - t0) / 1000);

/** Opens a copy, runs `body` in it and removes the copy, also when `body` throws. */
export const inCopy = async <T>(ports: Ports, tag: string, body: (c: Copy) => Promise<T>): Promise<T> => {
  const copy = ports.open(tag);
  try {
    return await body(copy);
  } finally {
    ports.close(copy);
  }
};

/** The tests' files the baseline failed on, for a mutation's `tests` (files or directories). */
export const baselineFailsOf = (baseline: Outcome | null, tests: readonly string[]): string[] => {
  if (!baseline || baseline.result === "przechodzi") return [];
  const under = (f: string): boolean => tests.some((t) => f === t || f.startsWith(t.endsWith("/") ? t : `${t}/`));
  const mine = baseline.failedFiles.filter(under);
  if (mine.length > 0) return mine;
  // A run with no failed file (no report, no tests, a failure outside the files) fails every row.
  return baseline.failedFiles.length === 0 ? [`baza: ${baseline.result}${baseline.note ? ` (${baseline.note})` : ""}`] : [];
};

/** A run with no test result: no report, a failure outside the files, no test, or no test file that loaded. */
export const noTestResult = (o: Outcome): boolean => o.result === "błąd" || o.result === "brak-testów" || (o.result === "pada" && o.loadOnly && o.tests === 0);

/** The constants and declarations of the automatic mutations among `ms`: their users' tests hold them too (G-1814). */
const constantsOf = (ms: readonly Mutation[]): Constant[] => {
  const keys = new Set(ms.flatMap((m) => [m.auto?.constant, m.line?.symbol].flatMap((n) => (n ? [`${m.file}\n${n}`] : []))));
  return [...keys].map((k) => ({ file: k.split("\n")[0]!, name: k.split("\n")[1]! }));
};

const noTests = (note: string): Outcome => ({ ...outcomeOf(null, undefined, note), result: "brak-testów" });

/**
 * One mutation in the clean copy: the file changed there, the tests run (its own, or the ones
 * related to the file in the commit's copy). The run ends at the first failed test, which already
 * says `pada`; when that one only ran out of time, all the tests run, as an assertion may follow it.
 * They all run as well when the first run was cut without a failure: two tests failing at once ask
 * Vitest to stop twice, the second time by force, and the workers die with their failures unsent,
 * so the report has tests without a result and `success: true` (G-2221).
 */
const runMutation = async (ports: Ports, copy: Copy, tag: string, m: Mutation): Promise<{ outcome: Outcome; tests: readonly string[] }> => {
  const path = join(copy.dir, m.file);
  let source: string;
  try {
    source = readFileSync(path, "utf8");
  } catch {
    return { outcome: outcomeOf(null, undefined, `brak pliku ${m.file}`), tests: m.tests };
  }
  const made = applyMutation(source, m.text, m.replacement);
  if ("error" in made) return { outcome: outcomeOf(null, undefined, `${m.file}: ${made.error}`), tests: m.tests };
  const tests = m.tests.length > 0 ? m.tests : ports.relatedTests(copy, [m.file], constantsOf([m]));
  if (tests.length === 0) return { outcome: noTests(`brak testów powiązanych z ${m.file} (podaj "testy")`), tests };
  writeFileSync(path, made.source);
  const first = await ports.runTests(copy, tests, tag, true);
  return { outcome: first.result === "limit" || (first.result !== "pada" && first.unfinished > 0) ? await ports.runTests(copy, tests, tag) : first, tests };
};

export interface MutateOptions {
  /** Runs all the tests once without a mutation first; a mutation whose tests already fail proves nothing. */
  readonly baseline: boolean;
  /** Called after each row (progress to the console). */
  readonly onRow?: (row: MutationRow, index: number) => void;
}

/** The baseline: the mutations' own tests and the ones related to the files of those without, in one run. */
const runBaseline = async (spec: Spec, ports: Ports, c: Copy): Promise<Outcome> => {
  const own = spec.mutations.filter((m) => m.tests.length === 0);
  const related = [...new Set(own.map((m) => m.file))];
  const all = [...new Set([...spec.mutations.flatMap((m) => m.tests), ...(related.length > 0 ? ports.relatedTests(c, related, constantsOf(own)) : [])])];
  return all.length > 0 ? ports.runTests(c, all, "baza") : noTests(`brak testów powiązanych z ${related.join(", ")}`);
};

export interface MutationRun {
  readonly baseline: Outcome | null;
  readonly rows: MutationRow[];
  /**
   * Why the run stopped early (ADR-0122 P21): the baseline or the first mutation gave no test
   * result (a wrong path, a broken configuration, a file that does not load), so the rest would
   * only repeat it. Null: every mutation ran.
   */
  readonly stopped: string | null;
}

const why = (o: Outcome): string => `${resultText(o)}${o.note ? ` (${o.note})` : ""}${o.failed[0] ? `: ${o.failed[0]}` : ""}`;

/** Every mutation of the spec, each on the copy put back to the commit; the rows in the spec's order. */
export const runMutations = (spec: Spec, ports: Ports, o: MutateOptions): Promise<MutationRun> =>
  inCopy(ports, "mutacje", async (copy) => {
    const baseline = o.baseline ? await runBaseline(spec, ports, copy) : null;
    if (baseline && noTestResult(baseline)) return { baseline, rows: [], stopped: `baza bez wyniku testów: ${why(baseline)}` };
    const rows: MutationRow[] = [];
    for (const [i, m] of spec.mutations.entries()) {
      const t0 = Date.now();
      ports.reset(copy);
      const { outcome, tests } = await runMutation(ports, copy, `m${String(i + 1).padStart(2, "0")}`, m);
      const row: MutationRow = { name: m.name, file: m.file, expected: m.expected, outcome, baselineFails: baselineFailsOf(baseline, tests), seconds: seconds(t0), tests, key: keyOf(m), ...(m.auto ? { auto: m.auto } : {}) };
      rows.push(row);
      o.onRow?.(row, i);
      if (i === 0 && noTestResult(outcome)) return { baseline, rows, stopped: `pierwsza mutacja bez wyniku testów: ${why(outcome)}` };
    }
    return { baseline, rows, stopped: null };
  });

/** The proof: the tests on a copy of HEAD, then with the base's `files` in the same copy. */
export const runProof = async (tests: readonly string[], files: readonly string[], ports: Ports): Promise<{ head: Outcome; base: Outcome; proof: Proof }> =>
  inCopy(ports, "dowod", async (copy) => {
    const head = await ports.runTests(copy, tests, "head");
    ports.restore(copy, files);
    const base = await ports.runTests(copy, tests, "base");
    return { head, base, proof: proofOf(head, base) };
  });
