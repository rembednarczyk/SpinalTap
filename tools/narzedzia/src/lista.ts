/**
 * The agents' tools of the root `package.json` and their help (ADR-0122 P11). Every script is a tool
 * with a `--help`, unless it is skipped here with a reason: the game's own scripts and the map's bake
 * and data import. A new script must land on one side, else the test in `tools/code-health` fails.
 */
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Scripts without their own help, and why. */
export const SKIPPED: readonly { readonly match: RegExp; readonly reason: string }[] = [
  { match: /^(dev|build|preview|artifact)$/, reason: "gra: serwer, budowa, podgląd, paczka (pomoc Vite)" },
  { match: /^(typecheck|lint|depcheck|test|test:coverage|test:e2e|e2e|ci)$/, reason: "bramki gry: tsc, eslint, depcruise, vitest, playwright (ich własna pomoc)" },
  { match: /^(map:bake|map:bake:terrain|rooms:write|scan:update)$/, reason: "bake tablic: vitest z ustawioną zmienną zapisu" },
  { match: /^(osm|gugik):/, reason: "import danych mapy z sieci i ich przeliczenie (bake), ciężkie" },
];

export const skipReason = (name: string): string | undefined => SKIPPED.find((s) => s.match.test(name))?.reason;

export interface Tool {
  readonly name: string;
  readonly command: string;
}

/** The tools in `package.json` order. */
export const toolsOf = (scripts: Readonly<Record<string, string>>): Tool[] =>
  Object.entries(scripts)
    .filter(([name]) => skipReason(name) === undefined)
    .map(([name, command]) => ({ name, command }));

/** The lines a help must have, beside a first line that says what the tool does. */
export const REQUIRED = ["Użycie:", "Wejście:", "Wyjście:", "Kody:"] as const;
export const MIN_LINES = 5;
export const MAX_LINES = 15;

/** What is wrong with a help's text (empty when nothing). */
export const formatErrors = (help: string): string[] => {
  const lines = help.trimEnd().split("\n");
  const errors: string[] = [];
  if (lines.length < MIN_LINES || lines.length > MAX_LINES) errors.push(`${lines.length} linii, ma być ${MIN_LINES}–${MAX_LINES}`);
  const first = lines[0]?.trim() ?? "";
  if (first === "" || /^(użycie|usage)\b/i.test(first) || REQUIRED.some((r) => first.startsWith(r))) errors.push("pierwsza linia ma mówić, co narzędzie robi");
  for (const r of REQUIRED) if (!lines.some((l) => l.startsWith(r))) errors.push(`brak linii „${r}”`);
  return errors;
};

export interface Help {
  readonly name: string;
  readonly code: number | null;
  readonly text: string;
}

/** The tool's own source: the first `tools/…` file its command runs. */
export const sourceOf = (command: string): string | undefined => /(?:^|\s)(tools\/\S+\.(?:ts|mjs|sh|py))(?:\s|$)/.exec(command)?.[1];

/**
 * Why `--help` is not run: a tool whose source never names `--help` would take it for real work
 * (a run of `pnpm changelog --help` once compiled the changelog and `bundle:size` built the game).
 */
export const notRunnable = (root: string, command: string): string | undefined => {
  const src = sourceOf(command);
  if (!src || !existsSync(join(root, src))) return `nie widać pliku narzędzia w poleceniu „${command}”`;
  return readFileSync(join(root, src), "utf8").includes("--help") ? undefined : `${src} nie obsługuje --help (nie uruchamiam)`;
};

/** Runs `<command> --help` from the repository's root, as `pnpm <name> --help` would. */
export const helpOf = (root: string, tool: Tool, timeoutMs = 30_000): Promise<Help> =>
  new Promise((done) => {
    const why = notRunnable(root, tool.command);
    if (why) return done({ name: tool.name, code: null, text: why });
    execFile("sh", ["-c", `${tool.command} --help`], { cwd: root, timeout: timeoutMs, encoding: "utf8", maxBuffer: 1 << 20 }, (err, stdout, stderr) => {
      const code = err ? (typeof err.code === "number" ? err.code : null) : 0;
      done({ name: tool.name, code, text: code === 0 ? stdout.trimEnd() : `${stdout}${stderr}`.trimEnd() });
    });
  });

export const helpsOf = (root: string, tools: readonly Tool[]): Promise<Help[]> => Promise.all(tools.map((t) => helpOf(root, t)));

export const CHEAT_SHEET = "docs/agenci-kroki/narzedzia.md";

/** The cheat sheet from the tools' helps (`pnpm narzedzia --zapisz`). */
export const cheatSheet = (helps: readonly Help[], scripts: Readonly<Record<string, string>>): string => {
  const skipped = Object.keys(scripts).filter((n) => skipReason(n) !== undefined);
  const out = [
    "# Narzędzia agentów: ściąga",
    "",
    "Plik generowany przez `pnpm narzedzia --zapisz` (ADR-0122 P11), nie edytuj ręcznie: test `tools/code-health/test/narzedzia.test.ts`",
    "sprawdza, że jest aktualny i że każde narzędzie odpowiada na `--help`.",
    "",
    "Zanim otworzysz źródło narzędzia: `pnpm narzedzia` (lista z opisem w jednej linii), `pnpm narzedzia <nazwa>` albo",
    "`pnpm <nazwa> --help` (składnia, wejście, wyjście, kody wyjścia). Wpis rejestru: `python3 -I tools/rejestry/rej.py show G-NNN`;",
    "sekcja ADR-u: `pnpm adr <numer> <etap|nagłówek>`. Nowy skrypt w `package.json` dostaje `--help` w tym formacie",
    "(pierwsza linia: co robi; `Użycie:`, `Wejście:`, `Wyjście:`, `Kody:`; 5–15 linii) albo powód w `tools/narzedzia/src/lista.ts`.",
    "",
    `Bez pomocy (skrypty gry, bake i import mapy): ${skipped.map((n) => `\`${n}\``).join(", ")}.`,
    "",
    "## Lista",
    "",
    ...helps.map((h) => `- \`pnpm ${h.name}\`: ${h.text.split("\n")[0]}`),
  ];
  for (const h of helps) out.push("", `## pnpm ${h.name}`, "", "```text", h.text, "```");
  return `${out.join("\n")}\n`;
};
