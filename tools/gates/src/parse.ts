/**
 * The failure lines of a gate's log, short: the names of the failed tests and the first line of
 * each error, not the whole log (decision of 12.12: the output of a command is what an agent pays
 * for on every later turn). Each gate has its own reader; a failed gate whose reader finds nothing
 * gives the last lines of its log.
 */
import { classify, type VitestReport } from "../../test-rerun/src/classify.ts";

/** The longest failure line; a longer one is cut (a message with a whole object in it). */
export const LINE_MAX = 240;

const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, "g");

/** pnpm's own lines (the banner of a script, `> seki-senshi@ lint …`, and its exit notes) and the command line the tool writes first (`$ pnpm lint`). */
const isBanner = (l: string): boolean => /^[>$] \S/.test(l) || /ELIFECYCLE|ERR_PNPM_/.test(l);

const cut = (l: string): string => (l.length > LINE_MAX ? `${l.slice(0, LINE_MAX - 1)}…` : l);

/** The log as lines: colours, blank lines and pnpm's banner taken out. */
export const cleanLines = (log: string): string[] =>
  log
    .replace(ANSI, "")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== "" && !isBanner(l));

const unique = (lines: readonly string[]): string[] => [...new Set(lines)];

/** A Vitest JSON report: real failures first (assertions, errors, a file that did not load), then timeouts. */
export const vitestFailures = (report: VitestReport, rel: (path: string) => string = (p) => p): string[] => {
  const c = classify(report, rel);
  const lines: string[] = [];
  for (const f of c.failed) for (const x of f.real) lines.push(`FAIL ${f.file} > ${x.test}: ${x.message}`);
  for (const f of c.failed) for (const x of f.timeouts) lines.push(`TIMEOUT ${f.file} > ${x.test}: ${x.message}`);
  if (c.outsideFiles) lines.push("vitest: porażka poza plikami testów (nieobsłużony błąd, próg pokrycia, konfiguracja): zob. log");
  return lines.map(cut);
};

/** Vitest's text output, when there is no JSON report: the `FAIL file > test` lines and the error lines under them. */
export const vitestTextFailures = (lines: readonly string[]): string[] =>
  unique(
    lines
      .map((l) => l.trim())
      .filter((l) => /^FAIL\s+\S/.test(l) || /^\w*Error(\s\[\w+\])?:/.test(l))
      .map((l) => cut(l.replace(/^FAIL\s+/, "FAIL "))),
  );

/** `tsc` under `pnpm -r`: `packages/sim typecheck: src/a.ts(1,7): error TS2322: …`. */
export const tscFailures = (lines: readonly string[]): string[] => unique(lines.filter((l) => /error TS\d+:/.test(l)).map((l) => cut(l.trim())));

/**
 * ESLint's stylish output: a file's path, then its problems as `  10:5  error  message  rule`;
 * errors only, one line each as `file:line:col message (rule)`, and the count at the end.
 */
export const eslintFailures = (lines: readonly string[], rel: (path: string) => string = (p) => p): string[] => {
  const out: string[] = [];
  let file = "";
  for (const l of lines) {
    if (/^(\/|[A-Za-z]:\\)\S/.test(l)) {
      file = rel(l.trim());
      continue;
    }
    const m = /^\s+(\d+):(\d+)\s+error\s+(.+?)(?:\s{2,}(\S+))?$/.exec(l);
    if (m) out.push(cut(`${file}:${m[1]}:${m[2]} ${m[3]!.trim()}${m[4] ? ` (${m[4]})` : ""}`));
  }
  const total = lines.find((l) => /✖ \d+ problems?/.test(l));
  if (total) out.push(total.trim());
  return out;
};

/** dependency-cruiser: `  error no-circular: a → b` and the count of violations. */
export const depcruiseFailures = (lines: readonly string[]): string[] =>
  lines.filter((l) => /^\s*(error|warn)\s+[\w-]+:/.test(l) || /\bdependency violations?\b/.test(l)).map((l) => cut(l.trim()));

/** `pnpm test:rerun`'s own summary: the first run, assertions, timeouts that stayed, the result; not the reruns that passed. */
export const rerunFailures = (lines: readonly string[]): string[] =>
  lines
    .filter((l) => /^(first run:|ASSERTION |\s+ASSERTION |\s+TIMEOUT |timeouts beside |result: )/.test(l) || (/^rerun /.test(l) && !/: passed$/.test(l)))
    .map((l) => cut(l.trimEnd()));

/** `pnpm hashes:check`: its report from the line `hashes:check: …` on. */
export const hashesFailures = (lines: readonly string[]): string[] => {
  const at = lines.findIndex((l) => l.startsWith("hashes:check:"));
  return at < 0 ? [] : lines.slice(at).map(cut);
};

/** `vite build`: the lines that name an error. */
export const buildFailures = (lines: readonly string[]): string[] => unique(lines.filter((l) => /\berror\b|Error:|failed/i.test(l)).map((l) => cut(l.trim())));

/** The last lines of a log, when a reader finds nothing. */
export const tailLines = (lines: readonly string[], n = 15): string[] => lines.slice(-n).map(cut);

export type Reader = "tsc" | "eslint" | "depcruise" | "vitest" | "rerun" | "hashes" | "build";

/**
 * The failure lines of a failed gate. `report` is the Vitest JSON report of a Vitest gate (null:
 * it wrote none, so its text is read instead); nothing found means the end of the log, and an
 * empty log a line that says so.
 */
export const failureLines = (reader: Reader, log: string, report: VitestReport | null, rel: (path: string) => string = (p) => p): string[] => {
  const lines = cleanLines(log);
  const found = ((): string[] => {
    switch (reader) {
      case "tsc":
        return tscFailures(lines);
      case "eslint":
        return eslintFailures(lines, rel);
      case "depcruise":
        return depcruiseFailures(lines);
      case "vitest": {
        const fromReport = report ? vitestFailures(report, rel) : [];
        return fromReport.length > 0 ? fromReport : vitestTextFailures(lines);
      }
      case "rerun":
        return rerunFailures(lines);
      case "hashes":
        return hashesFailures(lines);
      case "build":
        return buildFailures(lines);
    }
  })();
  if (found.length > 0) return found;
  // A failed command that printed nothing: say so, or the summary shows the gate with no line under it.
  return lines.length > 0 ? tailLines(lines) : [EMPTY_LOG];
};

export const EMPTY_LOG = "(polecenie nic nie wypisało; kod wyjścia w tabeli)";
