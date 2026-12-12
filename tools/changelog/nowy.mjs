#!/usr/bin/env node
// `pnpm changelog:nowy <slug> "<linia>"` (ADR-0122 P16): one changelog.d/<date>-<slug>.md file, the line checked
// against changelog.d/README.md (one line in Polish, no dash in front, the glitch, ADR or PR number in brackets).
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const MIN = 20;
/** 96% of the 452 entries in changelog.d on 12.12 fit; a longer one is a list, which goes to the PR description. */
export const MAX = 400;

export const HELP = `Tworzy wpis dziennika zmian changelog.d/<data>-<slug>.md ze sprawdzoną linią (ADR-0122 P16).

Składnia: pnpm changelog:nowy <slug> "<linia>" [--typ feat|fix|perf|…] [--data RRRR-MM-DD]
Wejście: slug (małe litery, cyfry, łączniki, np. g215-wieze-kosciolow); linia po polsku według changelog.d/README.md:
  jedno zdanie lub kilka w jednej linii, od wielkiej litery albo cyfry, bez myślnika na początku i bez myślnika em (—),
  od ${MIN} do ${MAX} znaków, z numerem w nawiasie (G-123, ADR-0122, #411), kropka na końcu.
  --typ: typ commita (Conventional Commits); wpis mają tylko zmiany widoczne dla gracza (feat, fix, perf).
  --data: data w nazwie pliku (domyślnie dzisiejsza, czas lokalny).
Wyjście: ścieżka nowego pliku na stdout; przy błędzie powód na stderr.
Kody: 0 plik zapisany; 2 zła linia, slug, typ albo argumenty (z powodem); 3 plik o tej nazwie już istnieje.`;

/** Types of a change a player sees: the others (docs, refactor, test, chore, ci, build, style) get no entry. */
export const VISIBLE = ["feat", "fix", "perf"];
const TYPES = [...VISIBLE, "docs", "refactor", "test", "chore", "ci", "build", "style", "revert"];
const ID = /\([^()]*(?:G-\d+|ADR-\d{4}|#\d+)[^()]*\)/;

/** Why the line breaks the convention of changelog.d/README.md; empty when it keeps it. */
export const lineProblems = (line) => {
  const out = [];
  if (/[\r\n]/.test(line)) out.push("linia ma znak nowej linii: wpis to jedna linia");
  const t = line.trim();
  if (t !== line) out.push("linia ma spacje na początku albo końcu");
  if (/^[-–—*•]/.test(t)) out.push("myślnik albo punktor na początku: changelog dodaje go sam");
  else if (!/^[\p{Lu}\d`„"]/u.test(t)) out.push("linia zaczyna się od małej litery: zdanie od wielkiej litery albo cyfry");
  if (t.includes("—")) out.push("myślnik em (—): zamień na przecinek, dwukropek albo nawias");
  if (t.length < MIN) out.push(`za krótka: ${t.length} znaków, najmniej ${MIN}`);
  if (t.length > MAX) out.push(`za długa: ${t.length} znaków, najwyżej ${MAX} (listę opisz w PR)`);
  if (!ID.test(t)) out.push("brak numeru w nawiasie: (G-123), (ADR-0122 E12) albo (#411)");
  if (!/[.!?]$/.test(t)) out.push("brak kropki na końcu");
  return out;
};

/** The parsed arguments, or `{ error }`. */
export const parseArgs = (argv) => {
  const pos = [];
  let typ = null;
  let data = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--typ" || a === "--data") {
      const v = argv[++i];
      if (v === undefined) return { error: `${a} bez wartości` };
      if (a === "--typ") typ = v;
      else data = v;
    } else if (a.startsWith("--")) return { error: `nieznana opcja ${a}` };
    else pos.push(a);
  }
  if (pos.length !== 2) return { error: `oczekuję dwóch argumentów <slug> "<linia>", jest ${pos.length}` };
  return { slug: pos[0], line: pos[1], typ, data };
};

const today = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Writes the entry under `root`: `{ code, out?, err? }` without touching the process. */
export const create = (root, argv, now = today) => {
  const a = parseArgs(argv);
  if (a.error) return { code: 2, err: `changelog:nowy: ${a.error}` };
  const problems = [];
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug)) problems.push(`slug „${a.slug}”: tylko małe litery łacińskie, cyfry i pojedyncze łączniki`);
  if (a.typ !== null && !TYPES.includes(a.typ)) problems.push(`nieznany typ ${a.typ} (${TYPES.join(", ")})`);
  else if (a.typ !== null && !VISIBLE.includes(a.typ)) problems.push(`typ ${a.typ}: zmiana niewidoczna dla gracza nie dostaje wpisu`);
  const date = a.data ?? now();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) problems.push(`zła data ${date} (RRRR-MM-DD)`);
  problems.push(...lineProblems(a.line));
  if (problems.length > 0) return { code: 2, err: problems.map((p) => `changelog:nowy: ${p}`).join("\n") };
  const file = join("changelog.d", `${date}-${a.slug}.md`);
  if (existsSync(join(root, file))) return { code: 3, err: `changelog:nowy: ${file} już istnieje (inny slug albo edytuj ten plik)` };
  writeFileSync(join(root, file), `${a.line}\n`);
  return { code: 0, out: file };
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    process.exit(0);
  }
  const r = create(process.cwd(), argv);
  if (r.out) console.log(r.out);
  if (r.err) console.error(r.err);
  process.exit(r.code);
}
