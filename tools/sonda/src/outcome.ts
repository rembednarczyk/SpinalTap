/**
 * The outcome of a probe's run from its exit and the files it left (`probe.ts`): the exit code of
 * `pnpm sonda` and the lines it prints. The result's digest is one line; an error shows its stack, a run
 * that failed before the probe (Vitest, the config, the setup) the tail of its log, 20 lines each.
 */
import { existsSync, readFileSync } from "node:fs";
import { digest } from "./json.ts";
import type { Outputs } from "./probe.ts";

export const SHOWN_LINES = 20;

/** Exit codes of `timeout` when it stopped the command (TERM, then KILL after `-k`). */
const TIMED_OUT = new Set([124, 137]);

export interface RunFacts {
  readonly name: string;
  /** The exit of the command, null when it was killed by a signal. */
  readonly exit: number | null;
  readonly wallMs: number;
  readonly timeoutS: number;
}

export interface Outcome {
  readonly code: 0 | 1 | 4;
  readonly lines: readonly string[];
}

const seconds = (ms: number): string => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;

const lastLines = (file: string, n: number): string[] => {
  if (!existsSync(file)) return [`(brak ${file})`];
  const lines = readFileSync(file, "utf8").trimEnd().split("\n");
  return lines.slice(-n);
};

const firstLines = (file: string, n: number): string[] => readFileSync(file, "utf8").trimEnd().split("\n").slice(0, n);

export const outcome = (f: RunFacts, o: Outputs): Outcome => {
  const head = `sonda: ${f.name}`;
  if (existsSync(o.error)) return { code: 1, lines: [`${head}: rzuciła po ${seconds(f.wallMs)}; stos (${o.error}):`, ...firstLines(o.error, SHOWN_LINES)] };
  if (f.exit !== null && TIMED_OUT.has(f.exit)) return { code: 4, lines: [`${head}: limit czasu ${f.timeoutS} s; log ${o.log}:`, ...lastLines(o.log, SHOWN_LINES)] };
  if (f.exit === 0 && existsSync(o.json) && existsSync(o.meta)) {
    const meta = JSON.parse(readFileSync(o.meta, "utf8")) as { ms: number };
    const result = JSON.parse(readFileSync(o.json, "utf8")) as Record<string, unknown>;
    return { code: 0, lines: [`${head}: ok, sonda ${seconds(meta.ms)}, razem ${seconds(f.wallMs)}; ${digest(result)}; wynik ${o.json}`] };
  }
  return { code: 1, lines: [`${head}: przebieg padł (kod ${f.exit ?? "sygnał"}) przed wynikiem; ogon logu ${o.log}:`, ...lastLines(o.log, SHOWN_LINES)] };
};
