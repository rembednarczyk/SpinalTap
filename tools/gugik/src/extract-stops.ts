/**
 * `pnpm gugik:stops` (ADR-0077, decyzja 17.12): the BDOT10k bus and trolleybus stops (`OT_OIKM_P`,
 * `RODZAJ` „przystanek autobusowy lub tramwajowy”) over the map, each with its name where BDOT10k
 * gives one, into `data/gugik/przystanki.json`. Offline, from the cached GeoPackage (`pnpm
 * gugik:fetch`), read-only. Only the stops within `MARGIN` of the map's chunks are kept.
 *
 * The import (`tools/osm-import/src/bus-stops.ts`) adds the stops OSM lacks to its own and takes a
 * stop's place from BDOT10k where OSM's post stands on the carriageway.
 */
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_CHUNKS } from "../../osm-import/src/config.ts";
import { type BusStopRow, DATA_DIR, r1, writeRows } from "./extracts.ts";
import { puwgToWorld } from "./frame.ts";
import { readGpkgColumns } from "./gpkg.ts";
import { CACHE_DIR, LICENSE } from "./sources.ts";

/** How far past the map's chunks a stop is kept (m): the import's chunks take the stops 25 m past their edges. */
const MARGIN = 50;
const STOP = "przystanek autobusowy lub tramwajowy";

const near = (x: number, z: number) => ALL_CHUNKS.some(({ rect: r }) => x > r.minX - MARGIN && x < r.maxX + MARGIN && z > r.minZ - MARGIN && z < r.maxZ + MARGIN);

const dir = join(CACHE_DIR, "bdot");
const file = readdirSync(dir).find((f) => f.endsWith("__OT_OIKM_P.gpkg"));
if (!file) throw new Error(`no OT_OIKM_P in ${dir}: run pnpm gugik:fetch`);
const rows: BusStopRow[] = [];
let version = "";
for (const f of readGpkgColumns(join(dir, file), ["RODZAJ", "NAZWA", "WERSJA"])) {
  if (f.values.RODZAJ !== STOP) continue;
  for (const l of f.lines) {
    const [e, n] = l[0]!;
    const p = puwgToWorld(e, n);
    if (!near(p.x, p.z)) continue;
    rows.push([f.id, f.values.NAZWA === null ? null : String(f.values.NAZWA), r1(p.x), r1(p.z)]);
    const v = String(f.values.WERSJA ?? "").slice(0, 10);
    if (v > version) version = v;
  }
}
rows.sort((a, b) => a[0].localeCompare(b[0]));
const head = { license: LICENSE, source: `BDOT10k OT_OIKM_P (powiat 0663, wersja do ${version}), pnpm gugik:stops`, row: "[LOKALNYID, NAZWA | null, x, z]", at: "world metres, one decimal" };
writeFileSync(join(DATA_DIR, "przystanki.json"), writeRows(head, "stops", rows));
console.log(`gugik stops: ${rows.length} stops (${rows.filter((r) => r[1] !== null).length} named) → ${join(DATA_DIR, "przystanki.json")}`);
