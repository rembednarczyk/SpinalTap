/**
 * The measure of `pnpm mutate` and `pnpm dowod` (ADR-0122 P3, P4): a Vitest JSON report read as
 * one result (fails, passes, timeout, no tests, error), a mutation's agreement with what its file
 * expected, the proof's verdict from the runs on HEAD and with the base's files, and their tables.
 * A broken measure here gives every caller a false green at once (ADR-0122 „Konsekwencje”), so
 * each rule has a case in `test/dowod.test.ts`.
 */
import { classify, type Classified, type VitestReport } from "../../test-rerun/src/classify.ts";
import type { AutoMark, Expected } from "./spec.ts";

/**
 * `pada`: an assertion or an error in a test, or a test file that did not load; `limit`: only
 * timeouts (a hang the mutation caused, or a loaded machine: not counted as either); `brak-testów`:
 * no test ran (a wrong path, all of them skipped, or the run was cut before the first result);
 * `błąd`: no report (Vitest did not end, the copy was not made), a failure outside the files, or a
 * run cut after some results. Never `przechodzi` when a test has no result (G-2221): Vitest calls
 * such a report a success.
 */
export type Result = "pada" | "przechodzi" | "limit" | "brak-testów" | "błąd";

export interface Outcome {
  readonly result: Result;
  /** Every failure is a file that did not load (a syntax error, a missing export), none an assertion. */
  readonly loadOnly: boolean;
  readonly files: number;
  readonly tests: number;
  /** Tests left without a result by a run that was cut (G-2221). */
  readonly unfinished: number;
  /** The first failures, `file > test: message`. */
  readonly failed: readonly string[];
  /** Every test file with a failure (or a timeout), from the root. */
  readonly failedFiles: readonly string[];
  readonly note: string;
}

export const FAILED_MAX = 3;

/** Why a run with neither a failure nor a timeout is no pass; null: it is one. */
const noPass = (c: Classified, code: number): { result: Result; why: string } | null => {
  if (c.tests === 0) return { result: "brak-testów", why: "żaden test nie ruszył (ścieżka?)" };
  const cut = c.unfinished > 0 ? `, przerwane bez wyniku: ${c.unfinished}` : "";
  if (c.ran === 0) return { result: "brak-testów", why: `wykonane testy: 0 z ${c.tests}${cut}` };
  if (cut) return { result: "błąd", why: `wykonane testy: ${c.ran} z ${c.tests}${cut}` };
  return code === 0 ? null : { result: "błąd", why: `Vitest skończył kodem ${code}, choć raport nie ma porażki (zob. log)` };
};

/**
 * The outcome of one Vitest run: its report (null when it left none, `note` says why) and its exit
 * `code`, which is not 0 for a run that failed even where the report lost the failure.
 */
export const outcomeOf = (report: VitestReport | null, rel: (p: string) => string = (p) => p, note = "", code = 0): Outcome => {
  if (!report) return { result: "błąd", loadOnly: false, files: 0, tests: 0, unfinished: 0, failed: [], failedFiles: [], note: note || "brak raportu Vitesta" };
  const c = classify(report, rel);
  const real = c.failed.flatMap((f) => f.real.map((x) => ({ file: f.file, ...x })));
  const timeouts = c.failed.flatMap((f) => f.timeouts.map((x) => ({ file: f.file, ...x })));
  const lines = (xs: readonly { file: string; test: string; message: string }[]): string[] => xs.slice(0, FAILED_MAX).map((x) => `${x.file} > ${x.test}: ${x.message}`);
  const base = { files: c.files, tests: c.tests, unfinished: c.unfinished, failedFiles: c.failed.map((f) => f.file), note };
  if (real.length > 0) return { ...base, result: "pada", loadOnly: real.every((x) => x.test === "(file)"), failed: lines(real) };
  if (c.outsideFiles) return { ...base, result: "błąd", loadOnly: false, failed: [], note: note || "Vitest padł poza plikami testów (zob. log)" };
  if (timeouts.length > 0) return { ...base, result: "limit", loadOnly: false, failed: lines(timeouts) };
  const not = noPass(c, code);
  if (not) return { ...base, result: not.result, loadOnly: false, failed: [], note: note || not.why };
  return { ...base, result: "przechodzi", loadOnly: false, failed: [] };
};

/** The short form of a result: `pada (ładowanie)` when no assertion failed. */
export const resultText = (o: Outcome): string => (o.result === "pada" && o.loadOnly ? "pada (ładowanie)" : o.result);

export interface MutationRow {
  readonly name: string;
  readonly file: string;
  readonly expected: Expected;
  readonly outcome: Outcome;
  /** The tests' files that already fail without the mutation (the baseline): its `pada` proves nothing. */
  readonly baselineFails: readonly string[];
  readonly seconds: number;
  /** The tests the mutation ran: its own, or the ones related to its file. */
  readonly tests: readonly string[];
  /** A mutation `--auto-progi` made: its constant and side. */
  readonly auto?: AutoMark;
  /** What the mutation is (`keyOf`), for a later `--po`; none in results older than 26.12. */
  readonly key?: string;
  /** The commit it ran on, when the row comes from an earlier result (`--po`). */
  readonly from?: string;
}

/** A mutation agrees when its result is the expected one and its tests passed without it. */
export const agrees = (r: MutationRow): boolean => r.baselineFails.length === 0 && r.outcome.result === r.expected;

const cell = (s: string): string => s.replace(/\|/g, "\\|").replace(/\s+/g, " ");

/** The table of `pnpm mutate`: one row a mutation, then the failures and the count of agreeing rows. */
export const mutationTable = (rows: readonly MutationRow[]): string[] => {
  const lines = ["| # | mutacja | plik | wynik | oczekiwano | zgodne | s |", "|---|---|---|---|---|---|---|"];
  rows.forEach((r, i) => {
    const ok = agrees(r) ? "tak" : r.baselineFails.length > 0 ? "NIE (baza pada)" : "NIE";
    lines.push(`| ${i + 1} | ${cell(r.name)}${r.auto ? " (auto)" : ""} | ${cell(r.file)} | ${resultText(r.outcome)} | ${r.expected} | ${ok} | ${r.from ? `z ${r.from.slice(0, 8)}` : r.seconds} |`);
  });
  for (const [i, r] of rows.entries()) {
    const why = [...r.outcome.failed, ...(r.outcome.note ? [r.outcome.note] : []), ...r.baselineFails.map((f) => `bez mutacji pada: ${f}`)];
    if (why.length > 0) lines.push(`${i + 1}. ${r.name}:`, ...why.map((w) => `   ${w}`));
  }
  const n = rows.filter(agrees).length;
  lines.push(`wynik: ${n}/${rows.length} zgodne z oczekiwaniem${n === rows.length ? "" : " (NIE: zob. wyżej)"}`);
  return lines;
};

export interface Proof {
  readonly ok: boolean;
  readonly verdict: string;
}

/** The proof from the run on HEAD (with the change) and the run with the base's files (without it). */
export const proofOf = (head: Outcome, base: Outcome): Proof => {
  if (head.result !== "przechodzi") return { ok: false, verdict: `brak dowodu: z HEAD test ${resultText(head)}, a ma przechodzić` };
  if (base.result === "przechodzi") return { ok: false, verdict: "brak dowodu: test przechodzi także bez zmiany" };
  if (base.result !== "pada") return { ok: false, verdict: `brak dowodu: bez zmiany wynik „${base.result}”${base.note ? ` (${base.note})` : ""}` };
  if (base.loadOnly) return { ok: false, verdict: "dowód niepełny: bez zmiany plik testu się nie ładuje (brak eksportu albo pliku), żadna asercja nie pada; pokaż czerwień inną mutacją (pnpm mutate)" };
  return { ok: true, verdict: "dowód: pada bez zmiany, przechodzi z nią" };
};

/** The lines of `pnpm dowod`: each run's result and its first failures, then the verdict. */
export const proofLines = (head: Outcome, base: Outcome, proof: Proof): string[] => {
  const run = (label: string, o: Outcome): string[] => [
    `${label}: ${resultText(o)} (pliki: ${o.files}, testy: ${o.tests})${o.note ? `; ${o.note}` : ""}`,
    ...o.failed.map((f) => `   ${f}`),
  ];
  return [...run("z HEAD (ze zmianą)", head), ...run("z plikami z bazy (bez zmiany)", base), proof.verdict];
};
