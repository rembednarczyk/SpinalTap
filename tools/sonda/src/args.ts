/**
 * The options of `pnpm sonda` and its help (ADR-0122 P11: one sentence, then the syntax, the input, the
 * output and the exit codes). A probe inside the repository's test directories or named like a test is
 * refused: probes stay in the scratchpad (P14; 165 agents put theirs among the tests).
 */
import { existsSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";

export const TIMEOUT_DEFAULT_S = 600;

export const HELP = [
  "pnpm sonda: uruchamia sondę symulacji spoza repo (plik .ts ze scratchpadu) z konfiguracją testów sim i zapisuje jej wynik jako JSON.",
  "",
  "Składnia: pnpm sonda <plik.ts> [--out <katalog>] [--timeout 600] [--no-lock]",
  "Wejście:  plik sondy z `export default (k) => ({ ... })` (k.out: katalog wyniku, k.nazwa); importy `@seki/core`, `@seki/sim`,",
  "          `@seki/sim/src/...`, pomocniki `@seki/sonda` (tools/sonda/lib.ts). Przebieg przez seki-heavy (bez --no-lock), 2 workery.",
  "Wyjście:  <out>/<nazwa>.json (wynik), <nazwa>.meta.json (czas sondy, klucze), <nazwa>.log (vitest), przy błędzie <nazwa>.blad.txt;",
  "          na stdout jedna linia: klucze najwyższego poziomu, czas. Domyślny --out: katalog pliku sondy.",
  "Kody:     0 wynik zapisany, 1 sonda rzuciła albo przebieg padł (stos albo ogon logu, 20 linii), 2 zły argument, 4 limit czasu.",
].join("\n");

export const USAGE = "użycie: pnpm sonda <plik.ts> [--out <katalog>] [--timeout 600] [--no-lock] (pnpm sonda --help)";

export interface SondaArgs {
  readonly help: boolean;
  /** The probe file, absolute. */
  readonly file: string;
  /** The output directory, absolute. */
  readonly out: string;
  readonly timeoutS: number;
  readonly lock: boolean;
}

/** Why the probe's path is refused, or null: a missing file, not TypeScript or JavaScript, among the repository's tests. */
export const pathProblem = (root: string, file: string): string | null => {
  if (!existsSync(file) || !statSync(file).isFile()) return `brak pliku ${file}`;
  if (!/\.(m?ts|m?js)$/.test(file)) return `${file}: sonda to plik .ts`;
  if (/\.(test|spec)\.[mc]?[jt]sx?$/.test(file)) return `${file}: nazwa testu; sonda to <nazwa>.ts albo <nazwa>.sonda.ts`;
  const rel = relative(root, file);
  const inRepo = !rel.startsWith("..") && !isAbsolute(rel);
  if (inRepo && /^(packages\/[^/]+\/test|e2e)\//.test(rel)) return `${rel}: sonda w katalogu testów repo; trzymaj ją w scratchpadzie`;
  return null;
};

/** The arguments, or an error with what is wrong (exit 2). */
export const parseArgs = (argv: readonly string[], root: string, cwd = process.cwd()): SondaArgs => {
  const pos: string[] = [];
  const values = new Map<string, string>();
  let help = false;
  let lock = true;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--help" || a === "-h") help = true;
    else if (a === "--no-lock") lock = false;
    else if (a === "--out" || a === "--timeout" || a.startsWith("--out=") || a.startsWith("--timeout=")) {
      const eq = a.indexOf("=");
      const name = eq < 0 ? a : a.slice(0, eq);
      const v = eq < 0 ? argv[++i] : a.slice(eq + 1);
      if (v === undefined || v === "" || v.startsWith("--")) throw new Error(`${name}: brak wartości`);
      values.set(name, v);
    } else if (a.startsWith("-")) throw new Error(`nieznana opcja ${a}`);
    else pos.push(a);
  }
  if (help) return { help, file: "", out: "", timeoutS: TIMEOUT_DEFAULT_S, lock };
  if (pos.length !== 1) throw new Error(pos.length === 0 ? "brak pliku sondy" : `jeden plik sondy (podano ${pos.length})`);
  const file = resolve(cwd, pos[0]!);
  const problem = pathProblem(root, file);
  if (problem) throw new Error(problem);
  const timeoutS = Number(values.get("--timeout") ?? TIMEOUT_DEFAULT_S);
  if (!Number.isFinite(timeoutS) || timeoutS <= 0) throw new Error("--timeout: liczba sekund > 0");
  const out = resolve(cwd, values.get("--out") ?? resolve(file, ".."));
  return { help, file, out, timeoutS, lock };
};
