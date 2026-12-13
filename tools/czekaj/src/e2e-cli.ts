/**
 * Writes the summary of an e2e run (ADR-0122 P17); `tools/e2e.sh --out <katalog>` calls it after
 * Playwright ends. Reads `<katalog>/playwright.json` (the JSON reporter's output), writes
 * `<katalog>/e2e.txt` and then `<katalog>/e2e.json` (each whole at once, by a rename: `pnpm czekaj
 * <katalog>/e2e.json` ends when it appears) and prints the text.
 */
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { summarize, summaryText, type PwReport, type RunFacts } from "./e2e.ts";

const HELP = [
  "Zapisuje podsumowanie biegu e2e (tabela specy, wynik, czas, ponowienia) z raportu JSON Playwrighta; woła je tools/e2e.sh --out.",
  "",
  "Składnia: node tools/czekaj/src/e2e-cli.ts --out <katalog> --kod <n> --port <p> --commit <sha> --load-start <l> --start <s epoki> [-- <argumenty biegu>]",
  "",
  "Wejście: <katalog>/playwright.json (brak pliku: bieg przerwany, podsumowanie mówi to wprost), /proc/loadavg na końcu.",
  "Wyjście: <katalog>/e2e.txt (tabela i werdykt w ostatniej linii) i <katalog>/e2e.json (to samo jako obiekt); tekst na stdout.",
  "Kody: 0 zapisane; 2 zły argument.",
].join("\n");

const readJson = (path: string): PwReport | null => {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as PwReport;
  } catch {
    return null;
  }
};

const loadNow = (): string => {
  try {
    return readFileSync("/proc/loadavg", "utf8").split(" ")[0] ?? "?";
  } catch {
    return "?";
  }
};

const writeWhole = (path: string, text: string): void => {
  writeFileSync(`${path}.tmp`, text);
  renameSync(`${path}.tmp`, path);
};

const main = (argv: readonly string[]): number => {
  if (argv.includes("--help")) {
    console.log(HELP);
    return 0;
  }
  const sep = argv.indexOf("--");
  const own = sep < 0 ? argv : argv.slice(0, sep);
  const opt = (name: string): string | undefined => {
    const i = own.indexOf(name);
    return i >= 0 ? own[i + 1] : undefined;
  };
  const out = opt("--out");
  const code = Number(opt("--kod"));
  const start = Number(opt("--start"));
  if (!out || !Number.isInteger(code) || !Number.isFinite(start)) {
    console.error(`e2e-cli: brak --out, --kod albo --start\n${HELP}`);
    return 2;
  }
  const facts: RunFacts = {
    commit: opt("--commit") ?? "?",
    port: opt("--port") ?? "?",
    loadStart: opt("--load-start") ?? "?",
    loadEnd: loadNow(),
    seconds: Math.max(0, Date.now() / 1000 - start),
    exitCode: code,
    args: sep < 0 ? [] : argv.slice(sep + 1),
  };
  const summary = summarize(readJson(join(out, "playwright.json")), facts);
  const text = summaryText(summary);
  writeWhole(join(out, "e2e.txt"), text);
  writeWhole(join(out, "e2e.json"), `${JSON.stringify({ ...summary, log: join(out, "e2e.log") }, null, 1)}\n`);
  process.stdout.write(text);
  return 0;
};

process.exitCode = main(process.argv.slice(2));
