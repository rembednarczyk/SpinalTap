/**
 * `pnpm kod <plik> [<nazwa>]`: the outline of a TypeScript file with line ranges, or one declaration
 * by name with numbered lines, instead of `cat` or a wide `sed -n` (context cost, 16.12).
 */
import { existsSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { answer } from "./zarys.ts";

const HELP = `Spis deklaracji pliku TS z zakresami linii albo jedna deklaracja po nazwie (zamiast cat i szerokiego sed).
Użycie: pnpm kod <plik.ts> [<nazwa|Klasa.metoda>]   np. pnpm kod packages/sim/src/world/police-pursuit.ts afterHerCar
Wejście: plik .ts/.tsx względem bieżącego katalogu; nazwa funkcji, klasy, metody, typu, interfejsu, stałej.
Wyjście: bez nazwy „od-do rodzaj nazwa” (składowe klas wcięte); z nazwą linia „plik:od-do”
  i ponumerowane linie deklaracji (z komentarzem dokumentującym). Ponad 4 trafienia: ich spis do zawężenia.
Kody: 0 wynik, 1 brak trafienia albo za dużo trafień, 2 zły argument albo brak pliku.`;

const main = (argv: readonly string[]): number => {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    return 0;
  }
  const [path, ...rest] = argv;
  if (!path || !/\.(c|m)?tsx?$/.test(path)) {
    console.error(`kod: podaj plik .ts\n${HELP.split("\n")[1]}`);
    return 2;
  }
  const abs = resolve(process.cwd(), path);
  if (!existsSync(abs)) {
    console.error(`kod: brak pliku ${path}`);
    return 2;
  }
  const r = answer(relative(process.cwd(), abs), readFileSync(abs, "utf8"), rest.join(" ").trim() || undefined);
  console.log(r.lines.join("\n"));
  return r.code;
};

process.exitCode = main(process.argv.slice(2));
