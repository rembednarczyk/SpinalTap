import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CONTENT_REACH } from "../../../packages/sim/src/content/lublin/content-reach.generated.ts";
import { readIndex } from "../../osm-import/src/tile-files.ts";
import { REPO } from "../../osm-import/src/paths.ts";
import { BASE_DIR } from "./scan-base.ts";
import { fails, formatDiff } from "./scan-keys.ts";
import { MAP_TILES_ENV, SCAN_TILES_ENV, loadTiles, resolveTiles } from "./scan-tiles.ts";
import { scanInputs, tileFingerprints } from "./tile-inputs.ts";
import { MEMORY_DIR, holdKept, splitChanged } from "./tile-memory.ts";

/**
 * `pnpm scan:tiles <tile|district>… [-- <vitest arguments>]`: the glitch scan of some tiles
 * (ADR-0114 E4, `scan-tiles.ts`). Loads the targets, their reach and ring and the curated districts,
 * and holds the targets' keys to their part of the base; `GLITCH_BASELINE` works as in the whole scan.
 */

// ADR-0122 P11: --help before any work.
const HELP = `Skan glitchy wybranych kafli (ADR-0114 E4): wczytuje kafle celu, ich zasięg treści
(CONTENT_REACH), 8 sąsiadów i kafle dzielnic z kuracją, porównuje z bazą tylko klucze celu.
Użycie: pnpm scan:tiles <kafel|dzielnica>... [-- <argumenty vitest, np. -t rodzaj>]
       pnpm scan:tiles --changed   (E4 cz. 2: tylko kafle o zmienionym skrócie wejść, reszta z pamięci)
  np. pnpm scan:tiles nabrzeze      pnpm scan:tiles 9_0 10_0
Wejście: kafel to id z packages/app/public/map/index.json (np. 9_0), dzielnica to przedrostek
  id chunków (np. nabrzeze); GLITCH_BASELINE=accept|update pisze tylko klucze kafli celu.
Wyjście: jedna linia o kaflach, potem wynik Vitesta; raport reports/glitch-scan.json z polem
  „tiles”, więc pnpm scan:diff origin/main report porównuje tylko kafle celu.
  Klucze bez kafla („poza”, „? …”) sprawdza tylko pełny skan.
  --changed: skan kafli zapisuje klucze każdego kafla celu pod skrótem jego wejść
  (node_modules/.cache/seki-scan-tiles); kafle bez zapisu pod obecnym skrótem skanuje, zapisane
  porównuje z bazą bez skanu; raport obejmuje wszystkie kafle (pole „kept”: z pamięci).
  Bez GLITCH_BASELINE i argumentów vitest.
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
/** Runs the scan of `targets` (their reach, ring and the curated districts loaded); its exit code. */
const scan = (targets: readonly string[], vitest: readonly string[]): number => {
  const loaded = loadTiles(targets, index, CONTENT_REACH);
  console.log(`scan:tiles: targets ${targets.join(",")}; loads ${loaded.length} of ${index.tiles.length} tiles (${loaded.join(",")})`);
  const run = spawnSync("pnpm", ["exec", "vitest", "run", "tools/glitch-scan/test/glitch-scan.test.ts", ...vitest], {
    stdio: "inherit",
    env: { ...process.env, [SCAN_TILES_ENV]: targets.join(","), [MAP_TILES_ENV]: loaded.join(",") },
  });
  return run.status ?? 1;
};

if (args.includes("--changed")) process.exit(changedScan());
let targets: string[];
try {
  targets = resolveTiles(args, index);
} catch (e) {
  console.error((e as Error).message);
  process.exit(2);
}
process.exit(scan(targets, rest));

/**
 * `--changed` (ADR-0114 E4 part 2, `tile-memory.ts`): scans the tiles whose fingerprint has no kept
 * findings, holds the kept ones of the rest to the base, and writes one report of every tile.
 */
function changedScan(): number {
  if (args.length > 1 || rest.length > 0 || process.env.GLITCH_BASELINE) {
    console.error("scan:tiles --changed takes no tile, no vitest argument and no GLITCH_BASELINE: name the tiles to take keys in");
    return 2;
  }
  const t0 = performance.now();
  const { changed, kept } = splitChanged(MEMORY_DIR, tileFingerprints(index, CONTENT_REACH, scanInputs(index)));
  console.log(`scan:tiles --changed: ${changed.length} of ${index.tiles.length} tiles to scan (${changed.join(",") || "none"}), ${kept.size} from memory (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
  let status = changed.length > 0 ? scan(changed, []) : 0;
  const held = holdKept(kept, join(REPO, BASE_DIR), index);
  const lines = held.diffs.flatMap((d) => formatDiff(d));
  if (held.diffs.some(fails)) {
    status ||= 1;
    console.log(`The kept findings against the base:\n${lines.join("\n")}`);
  }
  const REPORT = join(REPO, "reports/glitch-scan.json");
  type Report = { tiles?: string[]; kept?: string[]; counts: Record<string, number>; keys: Record<string, Record<string, number>>; found: Record<string, unknown> };
  const report: Report = changed.length > 0 && existsSync(REPORT) ? (JSON.parse(readFileSync(REPORT, "utf8")) as Report) : { counts: {}, keys: {}, found: {} };
  for (const [kind, m] of held.keys) report.keys[kind] = { ...report.keys[kind], ...Object.fromEntries([...m].map(([key, f]) => [key, f.n])) };
  mkdirSync(join(REPO, "reports"), { recursive: true });
  writeFileSync(REPORT, JSON.stringify({ ...report, tiles: index.tiles.map((t) => t.id), kept: [...kept.keys()] }, null, 2));
  console.log(`scan:tiles --changed: report of ${index.tiles.length} tiles, ${kept.size} of them kept, in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  return status;
}
