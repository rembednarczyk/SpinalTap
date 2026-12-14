import { spawnSync } from "node:child_process";
import { CONTENT_REACH } from "../../../packages/sim/src/content/lublin/content-reach.generated.ts";
import { readIndex } from "../../osm-import/src/tile-files.ts";
import { MAP_TILES_ENV, SCAN_TILES_ENV, loadTiles, resolveTiles } from "./scan-tiles.ts";

/**
 * `pnpm scan:tiles <tile|district>… [-- <vitest arguments>]`: the glitch scan of some tiles
 * (ADR-0114 E4, `scan-tiles.ts`). Loads the targets, their reach and ring and the curated districts,
 * and holds the targets' keys to their part of the base; `GLITCH_BASELINE` works as in the whole scan.
 */

// ADR-0122 P11: --help before any work.
const HELP = `Skan glitchy wybranych kafli (ADR-0114 E4): wczytuje kafle celu, ich zasięg treści
(CONTENT_REACH), 8 sąsiadów i kafle dzielnic z kuracją, porównuje z bazą tylko klucze celu.
Użycie: pnpm scan:tiles <kafel|dzielnica>... [-- <argumenty vitest, np. -t rodzaj>]
  np. pnpm scan:tiles nabrzeze      pnpm scan:tiles 9_0 10_0
Wejście: kafel to id z packages/app/public/map/index.json (np. 9_0), dzielnica to przedrostek
  id chunków (np. nabrzeze); GLITCH_BASELINE=accept|update pisze tylko klucze kafli celu.
Wyjście: jedna linia o kaflach, potem wynik Vitesta; raport reports/glitch-scan.json z polem
  „tiles”, więc pnpm scan:diff origin/main report porównuje tylko kafle celu.
  Klucze bez kafla („poza”, „? …”) sprawdza tylko pełny skan.
Kody: kod Vitesta (0 bez nowych kluczy), 2 zły argument.`;
const argv = process.argv.slice(2);
if (argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}
const cut = argv.indexOf("--");
const args = cut < 0 ? argv : argv.slice(0, cut);
const rest = cut < 0 ? [] : argv.slice(cut + 1);
if (args.length === 0) {
  console.error("usage: pnpm scan:tiles <tile|district>... [-- <vitest arguments>] (--help)");
  process.exit(2);
}
const index = readIndex();
let targets: string[];
try {
  targets = resolveTiles(args, index);
} catch (e) {
  console.error((e as Error).message);
  process.exit(2);
}
const loaded = loadTiles(targets, index, CONTENT_REACH);
console.log(`scan:tiles: targets ${targets.join(",")}; loads ${loaded.length} of ${index.tiles.length} tiles (${loaded.join(",")})`);
const run = spawnSync("pnpm", ["exec", "vitest", "run", "tools/glitch-scan/test/glitch-scan.test.ts", ...rest], {
  stdio: "inherit",
  env: { ...process.env, [SCAN_TILES_ENV]: targets.join(","), [MAP_TILES_ENV]: loaded.join(",") },
});
process.exit(run.status ?? 1);
