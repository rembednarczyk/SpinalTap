/**
 * `pnpm osm:build`: generates the map tiles' chunks (`packages/app/public/map/<tile>.chunks.json`,
 * their cut for the city map `<tile>.map.json` (ADR-0115 B3) and the index, ADR-0114 E1a) from the raw data in `data/` (offline) and prints the control
 * numbers; `--stats=<file>` also writes the carriageway widths' sources (m of street side) and the
 * barriers as JSON (`pnpm map:refresh`), `--no-write` leaves the tiles as they are (the numbers of
 * the data before a refresh), and `--check` compares them with what it would write
 * (`pnpm tables:check`, exit 1 when they differ).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chainRefs } from "../../../packages/sim/src/content/lublin/road-chains.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { DISTRICTS, chunksOf } from "./config.ts";
import { generate } from "./generate.ts";
import { loadInputs } from "./load.ts";
import { reportLine } from "./street-section.ts";
import { endCheck } from "./table-write.ts";
import {
  INDEX_FILE,
  MAP_DIR,
  NO_ROUTES,
  NO_TRAFFIC,
  dropOtherTiles,
  emitChunkLayer,
  emitMapLayer,
  emitPropsLayer,
  emitRouteTable,
  emitTrafficLayer,
  indexText,
  layerFile,
  routesFile,
  textOf,
  tilesOf,
  writeTileFile,
} from "./tile-files.ts";

const inputs = loadInputs();
const { chunks, stats, venues, widths } = generate(inputs.osm, inputs.src, undefined, undefined, inputs.lod1, inputs.lod2, inputs.covers);
// The city's order (ADR-0014 reserves entity ids in it): district by district, each in the generator's order; a
// district's chunks by its own grid, since two of them may share the game's id (raw cells grown onto a district).
const ordered = DISTRICTS.flatMap((d) => {
  const own = new Set(chunksOf(d).map((s) => s.id));
  return chunks.filter((c) => own.has(c.id));
}) as unknown as LublinChunkData[];
// Each piece of a street with traffic says where along its whole street's chain it lies (linear referencing,
// ISO 19148; ADR-0115 B3c5a): the chains joined over the whole city, as the game joins them (`road-chains.ts`).
const refs = chainRefs(ordered);
const referenced = ordered.map((c) => {
  const of = refs.get(c);
  return of ? { ...c, streets: c.streets.map((st, i) => (of.has(i) ? { ...st, chain: of.get(i)! } : st)) } : c;
});
const tiles = tilesOf(referenced);
const write = !process.argv.includes("--no-write");
if (write) mkdirSync(MAP_DIR, { recursive: true });
let total = 0;
for (const t of tiles) {
  const text = emitChunkLayer(t.id, t.chunks);
  if (write) writeTileFile(layerFile(t.id, "chunks"), text);
  // The chunks cut for the city map (ADR-0115 B3): the light index the game holds of every tile.
  if (write) writeTileFile(layerFile(t.id, "map"), emitMapLayer(t.id, t.chunks));
  // A new tile has no furniture until `pnpm osm:props` lays it: an empty layer keeps the map whole.
  if (write && textOf(layerFile(t.id, "props")) === undefined) writeTileFile(layerFile(t.id, "props"), emitPropsLayer(t.id, {}));
  // Nor traffic until `pnpm osm:props` bakes the net over the furniture (ADR-0115 B3c5b).
  if (write && textOf(layerFile(t.id, "traffic")) === undefined) writeTileFile(layerFile(t.id, "traffic"), emitTrafficLayer(t.id, NO_TRAFFIC));
  total += Buffer.byteLength(text);
  console.log(`${t.id}.chunks.json: ${t.chunks.map((c) => c.id).join(", ")}, ${(Buffer.byteLength(text) / 1024).toFixed(0)} KiB`);
}
if (write) {
  const ids = new Set(tiles.map((t) => t.id));
  dropOtherTiles("chunks", ids);
  dropOtherTiles("props", ids);
  dropOtherTiles("map", ids);
  dropOtherTiles("traffic", ids);
  if (textOf(routesFile()) === undefined) writeTileFile(routesFile(), emitRouteTable(NO_ROUTES));
  writeTileFile(INDEX_FILE, indexText(tiles.map((t) => t.entry)));
}
endCheck("pnpm osm:build");
console.log(`total ${(total / 1024).toFixed(0)} KiB, terrain from ${inputs.terrain}`);
console.log("chunk | buildings | height tag | levels tag | lod1 | lod2 | skipped | with holes | ground | cell | max err | p99 err | min y | max y");
for (const s of stats) {
  console.log(
    [s.id, s.buildings, s.fromHeight, s.fromLevels, s.fromLod1, s.fromLod2, s.skipped, s.withHoles, s.ground, s.cell, s.terrainError.max.toFixed(2), s.terrainError.p99.toFixed(2), s.minY, s.maxY].join(" | "),
  );
}
console.log(
  `venues ${venues.total}: ${venues.signed} signed, ${venues.named} named from the table, ${venues.total - venues.named} generic; colour from osm ${venues.colourOsm}, table ${venues.colourTable}, kind ${venues.colourKind}`,
);
console.log(`carriageway widths (ADR-0080), street sides: streets ${reportLine(widths.streets)}; with service ways ${reportLine(widths.all)}`);
const walls = new Map<string, { n: number; m: number }>();
for (const b of chunks.flatMap((c) => c.barriers ?? [])) {
  const e = walls.get(b.kind) ?? { n: 0, m: 0 };
  for (let i = 0; i + 3 < b.line.length; i += 2) e.m += Math.hypot(b.line[i + 2]! - b.line[i]!, b.line[i + 3]! - b.line[i + 1]!);
  walls.set(b.kind, { n: e.n + 1, m: e.m });
}
console.log(`barriers (ADR-0077): ${[...walls].sort().map(([k, e]) => `${k} ${e.n} pieces ${e.m.toFixed(0)} m`).join(", ")}`);
const statsFile = process.argv.find((a) => a.startsWith("--stats="))?.slice("--stats=".length);
if (statsFile) {
  const m = (r: Record<string, number>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v)]));
  const barriers = Object.fromEntries([...walls].sort().map(([k, e]) => [k, { pieces: e.n, m: Math.round(e.m) }]));
  writeFileSync(statsFile, `${JSON.stringify({ widths: { streets: m(widths.streets), all: m(widths.all) }, barriers }, null, 2)}\n`);
}
if (process.argv.includes("--landmarks")) {
  for (const c of chunks) {
    for (const b of c.buildings) {
      if (!b.name || b.use === "commercial") continue;
      console.log(`${c.id} ${b.id} (${b.x}, ${b.z}) y ${b.y} h ${b.height} plinth ${b.plinth} roof ${b.roof ?? 0} levels ${b.levels} ${b.use} ${b.source} parts ${b.parts.length}: ${b.name}`);
    }
  }
}
