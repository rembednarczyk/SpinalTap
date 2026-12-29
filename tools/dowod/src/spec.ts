/**
 * The mutation file of `pnpm mutate` (ADR-0122 P3, format in `docs/agenci-kroki/dowod.md`):
 *
 *   { "opis": "…", "testy": ["…"], "mutacje": [{ "nazwa", "plik", "tekst", "zamiana", "testy", "oczekiwanie" }] }
 *
 * `plik` is a path from the repository's root, `tekst` the exact text that occurs in it once,
 * `zamiana` what it becomes, `testy` the Vitest files or directories to run (the file's own
 * `testy` when a mutation has none; neither: the tests near `plik` as `pnpm test:related` chooses
 * them, ADR-0122 P21), `oczekiwanie` `pada` (the default: a test must fail) or
 * `przechodzi` (a mutation the tests should not see, e.g. an equivalent one).
 */

import { createHash } from "node:crypto";

export type Expected = "pada" | "przechodzi";

/** The side an automatic threshold mutation (`--auto-progi`, `auto.ts`) moves its constant to. */
export type Side = "×0,5" | "×3";

/** A mutation made by `--auto-progi`: the constant and the side it moves. */
export interface AutoMark {
  readonly constant: string;
  readonly side: Side;
}

/** A mutation made by `--auto-linie` (`logic.ts`): its line for the report, and the declaration it is in. */
export interface LineMark {
  readonly text: string;
  readonly symbol: string | null;
}

export interface Mutation {
  readonly name: string;
  readonly file: string;
  readonly text: string;
  readonly replacement: string;
  /** Empty: the tests related to `file` (`tools/test-related`), chosen in the copy of the commit. */
  readonly tests: readonly string[];
  readonly expected: Expected;
  /** Set on a mutation `--auto-progi` made (not read from the file). */
  readonly auto?: AutoMark;
  /** Set on a mutation `--auto-linie` made. */
  readonly line?: LineMark;
}

export interface Spec {
  readonly description: string;
  readonly mutations: readonly Mutation[];
  /** The file's own `testy`, when it has them (the tests of the automatic mutations). */
  readonly tests?: readonly string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const strings = (v: unknown): string[] | null => (Array.isArray(v) && v.every((s) => typeof s === "string" && s !== "") ? (v as string[]) : null);

const safePath = (p: string): boolean => !p.startsWith("/") && !p.split("/").includes("..");

/** What a mutation is, whatever its name: the file, both texts, the expected result and its tests. */
export const keyOf = (m: Mutation): string =>
  createHash("sha256").update(JSON.stringify([m.file, m.text, m.replacement, m.expected, m.tests])).digest("hex").slice(0, 16);

/** The spec as a mutation file again: what `--ci` sends, with the marks of the automatic mutations. */
export const specJson = (s: Spec): unknown => ({
  opis: s.description,
  mutacje: s.mutations.map((m) => ({
    nazwa: m.name, plik: m.file, tekst: m.text, zamiana: m.replacement, oczekiwanie: m.expected,
    ...(m.tests.length > 0 ? { testy: m.tests } : {}), ...(m.auto ? { auto: m.auto } : {}), ...(m.line ? { linia: m.line } : {}),
  })),
});

/** The mark of an automatic mutation in a file `specJson` wrote; anything else is no mark. */
const autoOf = (v: unknown): AutoMark | null =>
  isRecord(v) && typeof v.constant === "string" && (v.side === "×0,5" || v.side === "×3") ? { constant: v.constant, side: v.side } : null;

const lineOf = (v: unknown): LineMark | null =>
  isRecord(v) && typeof v.text === "string" && (v.symbol === null || typeof v.symbol === "string") ? { text: v.text, symbol: v.symbol } : null;

/** One mutation of the file's list, or the reasons it is wrong. */
const mutationOf = (m: unknown, i: number, shared: readonly string[] | null): Mutation | string[] => {
  const at = `mutacje[${i}]`;
  if (!isRecord(m)) return [`${at}: nie jest obiektem`];
  const errors: string[] = [];
  const name = m.nazwa === undefined ? `#${i + 1}` : m.nazwa;
  if (typeof name !== "string" || name === "") errors.push(`${at}.nazwa: pusty albo nie tekst`);
  if (typeof m.plik !== "string" || m.plik === "" || !safePath(m.plik)) errors.push(`${at}.plik: ścieżka od katalogu głównego repozytorium`);
  if (typeof m.tekst !== "string" || m.tekst === "") errors.push(`${at}.tekst: pusty albo nie tekst`);
  if (typeof m.zamiana !== "string") errors.push(`${at}.zamiana: nie tekst`);
  else if (m.zamiana === m.tekst) errors.push(`${at}.zamiana: taka sama jak tekst`);
  // No `testy` here nor in the file: the related tests of `plik` (an empty list stays an error).
  const tests = m.testy === undefined ? (shared ?? []) : strings(m.testy);
  if (!tests || (m.testy !== undefined && tests.length === 0)) errors.push(`${at}.testy: niepusta lista plików testów (bez pola: testy powiązane z plikiem)`);
  else if (!tests.every(safePath)) errors.push(`${at}.testy: ścieżki od katalogu głównego repozytorium`);
  const expected = m.oczekiwanie ?? "pada";
  if (expected !== "pada" && expected !== "przechodzi") errors.push(`${at}.oczekiwanie: "pada" albo "przechodzi"`);
  if (errors.length > 0) return errors;
  const [auto, line] = [autoOf(m.auto), lineOf(m.linia)];
  return { name: name as string, file: m.plik as string, text: m.tekst as string, replacement: m.zamiana as string, tests: tests!, expected: expected as Expected, ...(auto ? { auto } : {}), ...(line ? { line } : {}) };
};

/** The parsed file, or every reason it is wrong (all at once, so one edit fixes them). */
export const parseSpec = (json: unknown): { spec: Spec } | { errors: string[] } => {
  if (!isRecord(json)) return { errors: ["plik mutacji: obiekt z polem \"mutacje\""] };
  const errors: string[] = [];
  const shared = json.testy === undefined ? null : strings(json.testy);
  if (json.testy !== undefined && (!shared || shared.length === 0)) errors.push("testy: niepusta lista ścieżek");
  if (!Array.isArray(json.mutacje) || json.mutacje.length === 0) return { errors: [...errors, "mutacje: niepusta lista"] };
  const mutations: Mutation[] = [];
  json.mutacje.forEach((m, i) => {
    const r = mutationOf(m, i, shared);
    if (Array.isArray(r)) errors.push(...r);
    else mutations.push(r);
  });
  const names = mutations.map((m) => m.name);
  for (const n of new Set(names)) if (names.filter((x) => x === n).length > 1) errors.push(`nazwa "${n}" powtórzona`);
  if (errors.length > 0) return { errors };
  return { spec: { description: typeof json.opis === "string" ? json.opis : "", mutations, ...(shared ? { tests: shared } : {}) } };
};

/** How many times `text` occurs in `source` (without overlaps). */
export const occurrences = (source: string, text: string): number => source.split(text).length - 1;

/** The source with the mutation made, or why it cannot be: the text must occur exactly once. */
export const applyMutation = (source: string, text: string, replacement: string): { source: string } | { error: string } => {
  const n = occurrences(source, text);
  if (n !== 1) return { error: `tekst występuje ${n} razy (ma raz)` };
  const at = source.indexOf(text);
  return { source: source.slice(0, at) + replacement + source.slice(at + text.length) };
};
