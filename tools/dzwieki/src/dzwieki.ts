/** `pnpm dzwieki proba --out <dir>` (ADR-0146): the command line; the work is `proba.ts`, loaded through Vite as the packages are. */
import { join, resolve } from "node:path";
import { runnerImport } from "vite";
import type * as Proba from "./proba.ts";

const HELP = `Dźwięki policzone z budowy rzeczy (ADR-0146, etap 1): próba obok dzisiejszych nagrań, pomiary i ślepe pary.

Użycie: pnpm dzwieki proba --out <katalog> [--bez-chromium]
Wejście: karty z packages/engine/src/audio/gen/presets.ts, nagrania z packages/app/public/audio, jazda z drivetrain.ts gry.
  Zderzenie 5, 20, 60 i 200 kJ, silnik (ta sama jazda 20 s), wentylator, dron. Gry nie zmienia.
Wyjście: w katalogu mp3 „przed, cisza, po”, pojedyncze/, slepe-pary/ (wyrównane do 0,5 LU, jedna kontrolna),
  klucz-po-odsluchu.json, pomiary.json (poziom, głośność, jasność, koszt, skróty próbek w Node i Chromium).
Kody: 0 gotowe, 1 błąd albo próbki inne w Chromium niż w Node, 2 zły argument.
Przykład: pnpm dzwieki proba --out /tmp/proba`;

const ROOT = resolve(import.meta.dirname, "../../..");

const main = async (argv: readonly string[]): Promise<number> => {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    return 0;
  }
  const out = argv[argv.indexOf("--out") + 1];
  const known = argv.every((a, i) => i === 0 || a === "--out" || a === "--bez-chromium" || argv[i - 1] === "--out");
  if (argv[0] !== "proba" || !argv.includes("--out") || out === undefined || out.startsWith("--") || !known) {
    console.error(HELP);
    return 2;
  }
  try {
    const { proba } = (await runnerImport<typeof Proba>(join(import.meta.dirname, "proba.ts"), { root: ROOT, configFile: false, logLevel: "warn" })).module;
    for (const line of await proba({ out: resolve(out), browser: !argv.includes("--bez-chromium") })) console.log(line);
    return 0;
  } catch (e) {
    console.error(`dzwieki: ${(e as Error).message}`);
    return 1;
  }
};

process.exitCode = await main(process.argv.slice(2));
