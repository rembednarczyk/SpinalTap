/**
 * `pnpm adr <numer> [<etap|fragment nagłówka>]` (ADR-0122 P12): an ADR's headings with their lines,
 * or one section and a stage's table row, instead of reading the whole file (ADR-0115 is 667 KB).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { answer } from "./sekcje.ts";

const HELP = `Sama sekcja ADR-u albo spis jego nagłówków, z numerami linii źródła (zamiast czytania całego pliku).
Użycie: pnpm adr <numer> [<etap|fragment nagłówka>]   np. pnpm adr 0115 B3c8b2, pnpm adr 122 Etapy
Wejście: docs/adr/<numer>-*.md albo docs/adr/archiwum/<numer>-*.md (numer z zerami albo bez); drugi argument bez wielkości liter.
Wyjście: bez drugiego argumentu „linia: ## nagłówek” dla każdego nagłówka; z nim wiersze tabel,
  których pierwsza komórka to etap, i sekcje (od nagłówka do następnego tego samego poziomu),
  których nagłówek ma etap jako słowo, a gdy żadnego, zawiera fragment; każda po linii „plik:od-do”.
  Ponad 4 pasujące sekcje: ich spis do zawężenia.
Kody: 0 wynik, 1 brak trafienia albo za dużo sekcji, 2 zły argument albo brak ADR-u.`;

const ROOT = resolve(import.meta.dirname, "../../..");

/** Current ADRs first, then the archive of implemented ones (decision 18.12). */
const findAdr = (prefix: string): string | undefined => {
  for (const dir of ["docs/adr", "docs/adr/archiwum"]) {
    const name = readdirSync(join(ROOT, dir)).find((f) => f.startsWith(prefix) && f.endsWith(".md"));
    if (name) return `${dir}/${name}`;
  }
  return undefined;
};

const main = (argv: readonly string[]): number => {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    return 0;
  }
  const [num, ...rest] = argv;
  if (!num || !/^\d{1,4}$/.test(num)) {
    console.error(`adr: podaj numer ADR-u\n${HELP.split("\n")[1]}`);
    return 2;
  }
  const prefix = `${num.padStart(4, "0")}-`;
  const file = findAdr(prefix);
  if (!file) {
    console.error(`adr: brak docs/adr/${prefix}*.md ani docs/adr/archiwum/${prefix}*.md`);
    return 2;
  }
  const r = answer(file, readFileSync(join(ROOT, file), "utf8"), rest.join(" ").trim() || undefined);
  console.log(r.lines.join("\n"));
  return r.code;
};

process.exitCode = main(process.argv.slice(2));
