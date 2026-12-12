/**
 * `pnpm ring:edge [<ref>] [--step 10] [--points START,QUAY,x:z] [--reach 150,200] [--out <file>]`: the renderer's reads
 * of the map data round the chunks it draws hit only tiles the ring of `CONTENT_REACH` holds (`ring-check.ts`), over a
 * grid `--step` m apart round the map and at the named points (the defaults of `reach:equal`). Prints the readers with
 * their reaches, the number of reads of a tile not held at each named point and on the grid (0 expected), each such
 * read (reader, chunk drawn, chunk read, its tile, the first point and how many) and the margin: the first reach at
 * which some read misses. With a ref: the same with the ref's rows (`git show`, the chunks and reaches of the tree),
 * and where the ring changes against them, by the tiles gone and come. `--reach` adds readers of those reaches. Exit 1
 * when a reader of the tree misses (the `--reach` ones only report).
 */
// Lublin's map tiles in before the module runner loads the city (ADR-0114 E1a).
import "../../osm-import/src/tiles-install.ts";
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { runnerImport } from "vite";
import { repoRoot } from "../../shots/src/checkout.ts";
import { DEFAULT_POINTS, parsePoints } from "./reach-probe.ts";
import type * as Ring from "./ring-check.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Odczyty danych mapy przez renderer wokół rysowanych chunków trafiają tylko w kafle pierścienia CONTENT_REACH.
Użycie: pnpm ring:edge [<ref>] [--step 10] [--points START,QUAY,x:z] [--reach 150,200] [--out <plik>]
Wejście: siatka co --step m i nazwane punkty; z refem wiersze refu (git show) i zmiana pierścienia;
  --reach dodaje czytniki o tych zasięgach (tylko raport).
Wyjście: czytniki z zasięgami, liczba chybionych odczytów (0 oczekiwane), każdy chybiony i margines; --out JSON.
Kody: 0 brak chybień, 1 czytnik drzewa chybia, 2 zły argument.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const ROWS = "packages/sim/src/content/lublin/content-reach.generated.ts";
const { values: opt, positionals } = parseArgs({ allowPositionals: true, options: { step: { type: "string" }, points: { type: "string" }, reach: { type: "string" }, out: { type: "string" } } });
if (positionals.length > 1) {
  console.error("usage: pnpm ring:edge [<ref>] [--step 10] [--points START,QUAY,x:z] [--reach 150,200] [--out <file>]");
  process.exit(2);
}
const ref = positionals[0];
const step = Number(opt.step ?? 10);
if (!(step >= 1)) throw new Error(`--step ${opt.step}: at least 1 m`);
const points = opt.points ? parsePoints(opt.points) : DEFAULT_POINTS;
const extra = (opt.reach ?? "").split(",").filter(Boolean).map(Number);
const root = repoRoot();

const t0 = Date.now();
const { module: ring } = await runnerImport<typeof Ring>(join(root, "tools/review-probes/src/ring-check.ts"), { root, configFile: false, logLevel: "warn" });
const index = ring.readIndex();
const readers = ring.renderReaders();
const grid = ring.ringGroups(index, step, points);
const lines: string[] = [];
const fmt = (n: number) => (Math.round(n * 10) / 10).toString().replace(".", ",");

/** The report of one set of rows; the number of misses of the tree's readers. */
const report = (name: string, rows: Readonly<Record<string, readonly string[]>>): number => {
  const misses = ring.ringMisses(index, grid, rows, readers);
  const perPoint = points.map((p) => `${p.name} ${misses.filter((m) => m.named.includes(p.name)).length}`).join(", ");
  const margin = ring.firstMissingReach(index, grid, rows);
  lines.push(`${name}: ${misses.length} braków (${perPoint}; siatka ${fmt(step)} m: ${misses.filter((m) => m.points > 0).length}); zapas: pierwszy brak przy ${margin === null ? "ponad 500" : margin} m`);
  for (const m of misses) lines.push(`  - ${m.reader}: rysowany ${m.drawn} czyta ${m.read} (kafel ${m.tile} poza pierścieniem), pierwszy punkt (${m.first.x}; ${m.first.z}), punktów siatki ${m.points}${m.named.length ? `, punkty ${m.named.join(" ")}` : ""}`);
  for (const r of extra) {
    const more = ring.ringMisses(index, grid, rows, [{ name: `${r} m`, reach: r, source: "--reach" }]);
    lines.push(`  zasięg ${r} m (--reach): ${more.length} braków${more.length ? `, np. ${more[0]!.drawn} czyta ${more[0]!.read} (kafel ${more[0]!.tile})` : ""}`);
  }
  return misses.length;
};

lines.push(`ring:edge: czytelnicy ${readers.map((r) => `${r.name} ${fmt(r.reach)} m`).join(", ")}; ${grid.points} punktów siatki w ${grid.groups.length} grupach (to samo trzymane i rysowane)`);
const bad = report("HEAD", ring.CONTENT_REACH);
if (ref) {
  const r = spawnSync("git", ["show", `${ref}:${ROWS}`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 24 });
  if (r.status !== 0) throw new Error(`git show ${ref}:${ROWS}: ${r.stderr.trim()}`);
  const before = ring.parseContentReach(r.stdout);
  report(`${ref} (wiersze CONTENT_REACH refu, chunki i zasięgi drzewa)`, before);
  const changes = ring.ringChanges(index, grid, before, ring.CONTENT_REACH);
  lines.push(`pierścień wobec ${ref}: ${changes.length ? `${changes.reduce((a, c) => a + c.points, 0)} punktów siatki z innym zestawem kafli` : "ten sam w każdym punkcie"}`);
  for (const c of changes.slice(0, 12)) lines.push(`  - odchodzą [${c.gone}] przychodzą [${c.came}]: punktów ${c.points}, np. (${c.first.x}; ${c.first.z})`);
}
lines.push(`czas ${((Date.now() - t0) / 1000).toFixed(1).replace(".", ",")} s`);
console.log(lines.join("\n"));
if (opt.out) writeFileSync(resolve(opt.out), `${lines.join("\n")}\n`);
process.exitCode = bad === 0 ? 0 : 1;
