/**
 * The agents' tools of the root `package.json` and their help (ADR-0122 P11). Every script is a tool
 * with a `--help`, unless it is skipped here with a reason: the game's own scripts and the map's bake
 * and data import. A new script must land on one side, else the test in `tools/code-health` fails.
 */
import { execFile } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** Scripts without their own help, and why. */
export const SKIPPED: readonly { readonly match: RegExp; readonly reason: string }[] = [
  { match: /^(dev|build|preview|artifact)$/, reason: "gra: serwer, budowa, podgląd, paczka (pomoc Vite)" },
  { match: /^(typecheck|lint|depcheck|test|test:coverage|test:e2e|ci)$/, reason: "bramki gry: tsc, eslint, depcruise, vitest, playwright (ich własna pomoc)" },
  { match: /^(map:bake|map:bake:terrain|rooms:write|scan:update)$/, reason: "bake tablic: vitest z ustawioną zmienną zapisu" },
  { match: /^(osm|gugik):/, reason: "import danych mapy z sieci i ich przeliczenie (bake), ciężkie" },
];

export const skipReason = (name: string): string | undefined => SKIPPED.find((s) => s.match.test(name))?.reason;

export interface Tool {
  readonly name: string;
  readonly command: string;
}

/** Agents' tools without a script in `package.json`, called by their path. */
export const EXTRA: readonly Tool[] = [{ name: "brief", command: "python3 -I tools/brief/brief.py" }];

/** How a tool is called: `pnpm <name>`, or the command of a tool without a script. */
export const callOf = (name: string): string => EXTRA.find((t) => t.name === name)?.command ?? `pnpm ${name}`;

/** The tools in `package.json` order, then those without a script. */
export const toolsOf = (scripts: Readonly<Record<string, string>>): Tool[] => [
  ...Object.entries(scripts)
    .filter(([name]) => skipReason(name) === undefined)
    .map(([name, command]) => ({ name, command })),
  ...EXTRA.filter((t) => !(t.name in scripts)),
];

/** The lines a help must have, beside a first line that says what the tool does; „Składnia:” stands for „Użycie:”. */
export const REQUIRED = [["Użycie:", "Składnia:"], ["Wejście:"], ["Wyjście:"], ["Kody:"]] as const;
export const MIN_LINES = 5;
export const MAX_LINES = 15;

/** What is wrong with a help's text (empty when nothing). */
export const formatErrors = (help: string): string[] => {
  const lines = help.trimEnd().split("\n");
  const errors: string[] = [];
  const filled = lines.filter((l) => l.trim() !== "").length; // blank lines between the parts do not count
  if (filled < MIN_LINES || filled > MAX_LINES) errors.push(`${filled} linii, ma być ${MIN_LINES}–${MAX_LINES}`);
  const first = lines[0]?.trim() ?? "";
  if (first === "" || /^(użycie|usage)\b/i.test(first) || REQUIRED.flat().some((r) => first.startsWith(r))) errors.push("pierwsza linia ma mówić, co narzędzie robi");
  for (const r of REQUIRED) if (!lines.some((l) => r.some((w) => l.startsWith(w)))) errors.push(`brak linii „${r.join("” ani „")}”`);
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
  const text = readFileSync(join(root, src), "utf8");
  // The help may sit in a file the tool imports from its own folder (`./args.ts`).
  const local = [...text.matchAll(/from "\.\/([^"]+)"/g)].map((m) => join(root, dirname(src), m[1]!));
  const named = [text, ...local.filter((f) => existsSync(f)).map((f) => readFileSync(f, "utf8"))].some((t) => t.includes("--help"));
  return named ? undefined : `${src} nie obsługuje --help (nie uruchamiam)`;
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
    "(pierwsza linia: co robi; `Użycie:` albo `Składnia:`, `Wejście:`, `Wyjście:`, `Kody:`; 5–15 niepustych linii) albo powód w `tools/narzedzia/src/lista.ts`.",
    "",
    `Bez pomocy (skrypty gry, bake i import mapy): ${skipped.map((n) => `\`${n}\``).join(", ")}.`,
    "",
    "## Lista",
    "",
    ...helps.map((h) => `- \`${callOf(h.name)}\`: ${h.text.split("\n")[0]}`),
  ];
  for (const h of helps) out.push("", `## ${callOf(h.name)}`, "", "```text", h.text, "```");
  return `${out.join("\n")}\n`;
};
