/**
 * The summary of an e2e run (ADR-0122 P17, `tools/e2e.sh --out <katalog>`): Playwright's JSON report
 * read as a table of spec, result, time and retries, the failed tests with their first error line,
 * and the run's facts (commit, port, load average at the start and the end, exit code). Pure: the
 * report and the facts come in, the text of `e2e.txt` and the object of `e2e.json` go out.
 */

/** The parts of Playwright's JSON report (`@playwright/test/reporter` JSONReport) the summary reads. */
export interface PwResult {
  readonly status: string;
  readonly duration: number;
  readonly retry: number;
  readonly errors?: readonly { readonly message?: string }[];
}
export interface PwTest {
  /** `expected`, `unexpected`, `flaky` or `skipped`. */
  readonly status: string;
  readonly results: readonly PwResult[];
}
export interface PwSpec {
  readonly title: string;
  readonly tests: readonly PwTest[];
}
export interface PwSuite {
  readonly title: string;
  readonly file: string;
  readonly specs?: readonly PwSpec[];
  readonly suites?: readonly PwSuite[];
}
export interface PwReport {
  readonly suites?: readonly PwSuite[];
  readonly errors?: readonly { readonly message?: string }[];
}

export type SpecResult = "zielony" | "niestabilny" | "czerwony" | "pominięty";

export interface SpecRow {
  readonly spec: string;
  readonly result: SpecResult;
  readonly seconds: number;
  readonly retries: number;
  readonly passed: number;
  readonly flaky: number;
  readonly failed: number;
  readonly skipped: number;
}

export interface Failure {
  readonly test: string;
  readonly error: string;
}

export interface RunFacts {
  readonly commit: string;
  readonly port: string;
  readonly loadStart: string;
  readonly loadEnd: string;
  readonly seconds: number;
  readonly exitCode: number;
  readonly args: readonly string[];
}

export interface Summary extends RunFacts {
  readonly specs: readonly SpecRow[];
  readonly failed: readonly Failure[];
  /** Errors outside tests (the preview server did not start, a spec did not load). */
  readonly errors: readonly string[];
}

// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*m/g;

/** The first meaningful line of an error, without colours, at most 160 characters. */
export const firstLine = (message: string | undefined): string => {
  const line = (message ?? "").replace(ANSI, "").split("\n").map((l) => l.trim()).find((l) => l !== "") ?? "(bez komunikatu)";
  return line.length > 160 ? `${line.slice(0, 157)}...` : line;
};

interface Acc {
  seconds: number;
  retries: number;
  passed: number;
  flaky: number;
  failed: number;
  skipped: number;
}

const walk = (suite: PwSuite, path: readonly string[], file: string, acc: Acc, failed: Failure[]): void => {
  for (const spec of suite.specs ?? []) {
    const name = [...path, spec.title].join(" > ");
    for (const t of spec.tests) {
      acc.seconds += t.results.reduce((s, r) => s + r.duration, 0) / 1000;
      acc.retries += Math.max(0, t.results.length - 1);
      if (t.status === "expected") acc.passed++;
      else if (t.status === "flaky") acc.flaky++;
      else if (t.status === "skipped") acc.skipped++;
      else {
        acc.failed++;
        const last = t.results.at(-1);
        failed.push({ test: `${file} > ${name}`, error: firstLine(last?.errors?.[0]?.message) });
      }
    }
  }
  for (const s of suite.suites ?? []) walk(s, [...path, s.title], file, acc, failed);
};

const resultOf = (a: Acc): SpecResult => (a.failed > 0 ? "czerwony" : a.flaky > 0 ? "niestabilny" : a.passed > 0 ? "zielony" : "pominięty");

/** The report's specs in their order, the failed tests and the errors outside tests. */
export const summarize = (report: PwReport | null, facts: RunFacts): Summary => {
  const specs: SpecRow[] = [];
  const failed: Failure[] = [];
  for (const suite of report?.suites ?? []) {
    const acc: Acc = { seconds: 0, retries: 0, passed: 0, flaky: 0, failed: 0, skipped: 0 };
    walk(suite, [], suite.file, acc, failed);
    specs.push({ spec: suite.file, result: resultOf(acc), ...acc, seconds: Math.round(acc.seconds * 10) / 10 });
  }
  const errors = report === null ? ["brak raportu Playwrighta (bieg przerwany przed końcem albo przed startem testów): zobacz e2e.log"] : (report.errors ?? []).map((e) => firstLine(e.message));
  return { ...facts, specs, failed, errors };
};

const pad = (s: string, n: number): string => (s.length >= n ? s : s + " ".repeat(n - s.length));

/** The verdict line: green only when every spec is green and Playwright exited 0. */
export const verdictOf = (s: Summary): string => {
  const red = s.specs.filter((r) => r.result === "czerwony").length;
  const flaky = s.specs.reduce((n, r) => n + r.flaky, 0);
  const tests = s.specs.reduce((n, r) => n + r.passed + r.flaky + r.failed, 0);
  const ok = s.specs.reduce((n, r) => n + r.passed + r.flaky, 0);
  const counts = `specy ${s.specs.length - red}/${s.specs.length}, testy ${ok}/${tests}${flaky > 0 ? `, niestabilne ${flaky}` : ""}`;
  const green = s.exitCode === 0 && red === 0 && s.errors.length === 0;
  return `e2e: ${green ? "ZIELONE" : "CZERWONE"} (${counts}, kod ${s.exitCode}, ${Math.round(s.seconds)} s)`;
};

/** The text of `e2e.txt`: the facts, the table, at most `maxFailed` failures, the verdict last. */
export const summaryText = (s: Summary, maxFailed = 20): string => {
  const width = Math.max(4, ...s.specs.map((r) => r.spec.length));
  const lines = [
    `e2e: commit ${s.commit}, port ${s.port}, load ${s.loadStart} -> ${s.loadEnd}${s.args.length > 0 ? `, ${s.args.join(" ")}` : ""}`,
    `${pad("spec", width)}  ${pad("wynik", 11)}  ${pad("czas", 8)}  ponowienia  testy ok/wszystkie`,
    ...s.specs.map((r) => `${pad(r.spec, width)}  ${pad(r.result, 11)}  ${pad(`${r.seconds} s`, 8)}  ${pad(String(r.retries), 10)}  ${r.passed + r.flaky}/${r.passed + r.flaky + r.failed}${r.skipped > 0 ? ` (pominięte ${r.skipped})` : ""}`),
  ];
  if (s.errors.length > 0) lines.push("błędy poza testami:", ...s.errors.map((e) => `  ${e}`));
  if (s.failed.length > 0) {
    lines.push("padnięte:", ...s.failed.slice(0, maxFailed).map((f) => `  ${f.test}: ${f.error}`));
    if (s.failed.length > maxFailed) lines.push(`  ... i ${s.failed.length - maxFailed} więcej w e2e.log`);
  }
  lines.push(verdictOf(s));
  return `${lines.join("\n")}\n`;
};
