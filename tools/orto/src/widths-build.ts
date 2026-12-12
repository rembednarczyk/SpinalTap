/**
 * `pnpm orto:widths [--check] [--list]`: the carriageway widths measured on the orthophoto
 * (`widths.ts`, ADR-0080 PR 10), written as the generated table
 * `tools/osm-import/src/ortho-widths.generated.ts` the import reads as corrections of the ways'
 * widths (source `ortho`). Offline: the committed OSM extracts, `data/orto/*.cover.png` and the
 * current image in the orthophoto tool's cache (`defaultCache()`; the table is what is committed).
 * `--check` fails when the table differs from what the data give; `--list` prints every way.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { TABLE_FILE, measureFromCache, tableText, widthsReport } from "./widths-city.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Szerokości jezdni zmierzone na ortofotomapie, zapisane jako tablica ortho-widths.generated.ts (ADR-0080).
Użycie: pnpm orto:widths [--check] [--list]
Wejście: zapisane wyciągi OSM, data/orto/*.cover.png i obraz z pamięci podręcznej narzędzia orto; offline.
Wyjście: tools/osm-import/src/ortho-widths.generated.ts; --check tylko porównuje, --list drukuje każdą drogę.
Kody: 0 gotowe albo tablica zgodna, 1 tablica różni się od danych (--check).`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const argv = process.argv.slice(2);
const t0 = performance.now();
const measured = measureFromCache();
const text = tableText(measured);
console.log(widthsReport(measured));
if (argv.includes("--list")) {
  for (const { id, name, estimate, measure: m } of measured) {
    const side = (s: typeof m.left) => `${s.median ?? "-"} (${s.agree}/${s.kept}/${s.stations}, walk ${s.walked})`;
    console.log(`${id} ${name} est ${estimate} ${m.reason} ${m.width ?? "-"} L ${side(m.left)} R ${side(m.right)}`);
  }
}
if (argv.includes("--check")) {
  if (readFileSync(TABLE_FILE, "utf8") !== text) {
    console.error(`${TABLE_FILE} differs from the data: run pnpm orto:widths`);
    process.exit(1);
  }
} else writeFileSync(TABLE_FILE, text);
console.log(`${((performance.now() - t0) / 1000).toFixed(1)} s`);
