#!/usr/bin/env node
// Folds changelog.d/<date>-<slug>.md entries into CHANGELOG.md under "Nieopublikowane",
// grouped by date, newest first, and removes the folded files. One line per file.
// Folds only with `--zwin`: a bare run (e.g. an agent probing `--help`) changes nothing and exits 2.
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ADR-0122 P11: the help (`--help`, before the run guard).
const HELP = `Zwija wpisy changelog.d/ do CHANGELOG.md („Nieopublikowane”, według daty) i usuwa zwinięte pliki.
Użycie: pnpm changelog --zwin   (bez --zwin nic nie zmienia; nowy wpis: pnpm changelog:nowy)
Wejście: changelog.d/RRRR-MM-DD-<opis>.md (pierwsza linia to wpis), CHANGELOG.md.
Wyjście: CHANGELOG.md z nowymi punktami, pliki changelog.d usunięte, linia „changelog: folded N entries”.
  Agent tego nie woła: dopisuje plik w changelog.d (changelog.d/README.md), zwija wydanie.
Kody: 0 gotowe (także bez wpisów), 1 błąd odczytu albo zapisu, 2 wywołanie bez --zwin.`;

const DIR = "changelog.d";
const MONTHS = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];

export const heading = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `### ${d} ${MONTHS[m - 1]} ${y}`;
};

/** Inserts `lines` under `head` in the unreleased section of `text`, creating the date heading when missing. */
export const fold = (text, head, lines) => {
  const bullets = lines.map((l) => `- ${l.replace(/^-\s*/, "").trim()}`).join("\n");
  const at = text.indexOf(`${head}\n`);
  if (at >= 0) {
    const end = at + head.length + 1;
    return `${text.slice(0, end)}${bullets}\n${text.slice(end)}`;
  }
  const section = text.indexOf("## Nieopublikowane");
  const next = text.indexOf("\n", section) + 1;
  return `${text.slice(0, next)}\n${head}\n${bullets}\n${text.slice(next)}`;
};

const main = () => {
  const files = readdirSync(DIR).filter((f) => /^\d{4}-\d{2}-\d{2}-.+\.md$/.test(f)).sort();
  if (files.length === 0) return console.log("changelog: nothing to fold");
  const byDate = new Map();
  for (const f of files) {
    const line = readFileSync(join(DIR, f), "utf8").trim().split("\n")[0];
    const date = f.slice(0, 10);
    byDate.set(date, [...(byDate.get(date) ?? []), line]);
  }
  let text = readFileSync("CHANGELOG.md", "utf8");
  for (const date of [...byDate.keys()].sort()) text = fold(text, heading(date), byDate.get(date));
  writeFileSync("CHANGELOG.md", text);
  for (const f of files) rmSync(join(DIR, f));
  console.log(`changelog: folded ${files.length} entries`);
};

const USAGE = "użycie: pnpm changelog --zwin  (przenosi changelog.d do CHANGELOG.md i usuwa pliki; bez --zwin nic nie zmienia)";

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv.includes("--help")) console.log(HELP);
  else if (process.argv.slice(2).join(" ") === "--zwin") main();
  else {
    console.error(USAGE);
    process.exitCode = 2;
  }
}
