/**
 * `pnpm gugik:waterways` (ADR-0077): the BDOT10k watercourses on the surface over the map, its
 * rivers and streams (`OT_SWRS_L`) and melioration ditches (`OT_SWRM_L`), with the channel's width
 * where BDOT10k gives one, into `data/gugik/cieki.json`. Offline, from the cached GeoPackages
 * (`pnpm gugik:fetch`), read-only. The lines in culverts and under the ground (`POLOZENIE`) are
 * left out, as are those that come nowhere within `MARGIN` of the map's chunks.
 *
 * The import (`tools/osm-import/src/bdot-waterways.ts`) takes the course of a surface stream or
 * ditch from BDOT10k where OSM's strays from it.
 */
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_CHUNKS } from "../../osm-import/src/config.ts";
import { DATA_DIR, encode, type WatercourseRow, writeRows } from "./extracts.ts";
import { puwgToWorld } from "./frame.ts";
import { readGpkgColumns } from "./gpkg.ts";
import { CACHE_DIR, LICENSE } from "./sources.ts";

/** How far past the map's chunks a watercourse is kept (m). */
const MARGIN = 50;
const SURFACE = "na powierzchni";
/** `OT_SWRM_L` has no `RODZAJ`: every line of it is a melioration ditch. */
const TABLES: readonly { table: string; columns: readonly string[]; kind: (v: Readonly<Record<string, unknown>>) => string }[] = [
  { table: "OT_SWRS_L", columns: ["RODZAJ", "POLOZENIE", "SZEROKOSC", "WERSJA"], kind: (v) => String(v.RODZAJ ?? "") },
  { table: "OT_SWRM_L", columns: ["POLOZENIE", "SZEROKOSC", "WERSJA"], kind: () => "rów melioracyjny" },
];

const near = (x: number, z: number) => ALL_CHUNKS.some(({ rect: r }) => x > r.minX - MARGIN && x < r.maxX + MARGIN && z > r.minZ - MARGIN && z < r.maxZ + MARGIN);

const dir = join(CACHE_DIR, "bdot");
const files = readdirSync(dir);
const rows: WatercourseRow[] = [];
let version = "";
for (const { table, columns, kind } of TABLES) {
  const file = files.find((f) => f.endsWith(`__${table}.gpkg`));
  if (!file) throw new Error(`no ${table} in ${dir}: run pnpm gugik:fetch`);
  for (const f of readGpkgColumns(join(dir, file), columns)) {
    if (f.values.POLOZENIE !== SURFACE) continue;
    const width = typeof f.values.SZEROKOSC === "number" ? f.values.SZEROKOSC : null;
    f.lines.forEach((l, i) => {
      const line = l.map(([e, n]) => puwgToWorld(e, n));
      if (line.length < 2 || !line.some((p) => near(p.x, p.z))) return;
      rows.push([f.lines.length > 1 ? `${f.id}/${i}` : f.id, kind(f.values), width, encode(line)]);
      const v = String(f.values.WERSJA ?? "").slice(0, 10);
      if (v > version) version = v;
    });
  }
}
rows.sort((a, b) => a[0].localeCompare(b[0]));
const head = {
  license: LICENSE,
  source: `BDOT10k OT_SWRS_L, OT_SWRM_L na powierzchni (powiat 0663, wersja do ${version}), pnpm gugik:waterways`,
  row: "[LOKALNYID, RODZAJ | rów melioracyjny, SZEROKOSC m | null, line]",
  line: "world metres, decimetres, delta-coded [x0, z0, dx1, dz1, ...]",
};
writeFileSync(join(DATA_DIR, "cieki.json"), writeRows(head, "watercourses", rows));
console.log(`gugik waterways: ${rows.length} lines → ${join(DATA_DIR, "cieki.json")}`);
