/**
 * The options of `pnpm wt:start` (ADR-0122 P13) and its help in the P11 shape (syntax, input,
 * output, exit codes).
 */

export const BASE_DEFAULT = "origin/main";
export const LOG_DEFAULT = "reports/wt-start/install.log";

export const HELP = [
  "Start pracy agenta w worktree, które utworzył harness (ADR-0122 P13): git fetch, gałąź robocza od bazy, install.",
  "Użycie: pnpm wt:start <gałąź> [--base origin/main] [--log <plik>]",
  "  pnpm install --offline --frozen-lockfile (bez --offline, gdy w magazynie brak pakietów). Bez stash, reset i force.",
  "Wejście:",
  "  <gałąź>         gałąź robocza; gdy jest na origin (runda poprawek), od origin/<gałąź>, inaczej od bazy",
  "  --base <ref>    baza nowej gałęzi: origin/<gałąź> (pobierana fetch) albo sha/ref lokalny; domyślnie origin/main",
  `  --log <plik>    wyjście pnpm install; domyślnie ${LOG_DEFAULT} (od katalogu głównego worktree)`,
  "Wyjście:",
  "  jedna linia: wt: <gałąź> od <sha 8> install ok (12 s) load 2.1",
  "  przy błędzie install: linia z BŁĄD, ścieżka logu i ostatnie 20 linii logu",
  "Kody:",
  "  0 ok; 1 błąd fetch albo install; 2 zły argument, brudne drzewo albo gałąź zajęta w innym worktree;",
  "  3 gałąź istnieje lokalnie i wskazuje inny commit niż oczekiwany (oba sha, nic nie przełącza)",
].join("\n");

export interface WtArgs {
  readonly branch: string;
  readonly base: string;
  readonly log: string;
}

export type Parsed = { readonly help: true } | { readonly args: WtArgs } | { readonly error: string };

const VALUES = new Set(["--base", "--log"]);

/** `--help` anywhere wins; one positional (the branch), `--base` and `--log` with a value (also `--x=v`). */
export const parseArgs = (argv: readonly string[]): Parsed => {
  if (argv.includes("--help") || argv.includes("-h")) return { help: true };
  const pos: string[] = [];
  const values = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("-")) {
      pos.push(a);
      continue;
    }
    const eq = a.indexOf("=");
    const name = eq >= 0 ? a.slice(0, eq) : a;
    if (!VALUES.has(name)) return { error: `nieznana opcja ${name}` };
    const v = eq >= 0 ? a.slice(eq + 1) : argv[++i];
    if (v === undefined || v === "" || v.startsWith("-")) return { error: `${name}: brak wartości` };
    values.set(name, v);
  }
  if (pos.length !== 1) return { error: pos.length === 0 ? "brak nazwy gałęzi" : `jedna gałąź, podano ${pos.length}: ${pos.join(" ")}` };
  const base = values.get("--base") ?? BASE_DEFAULT;
  if (base === "origin/") return { error: "--base: origin/<gałąź>" };
  return { args: { branch: pos[0]!, base, log: values.get("--log") ?? LOG_DEFAULT } };
};

/** The branch name on origin of a base `origin/<x>`, or null for a local ref or sha. */
export const remoteBranchOf = (base: string): string | null => (base.startsWith("origin/") ? base.slice("origin/".length) : null);
