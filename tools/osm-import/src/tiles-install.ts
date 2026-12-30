/**
 * Installs Lublin's map tiles from the disk (ADR-0114 E1a) before the city's modules load: the
 * tests' `setupFiles`, and first import of a tool or a process of its own that loads the
 * simulation's city (`scan-make.ts`, `props-build.ts`). Native node, no `@seki/*` import. Once a
 * process: a tool's own city (`setLublinTables`) stays. The traffic's net the same way (ADR-0115
 * B3c5c2): the table of routes and every tile's `traffic` layer, the reader made over them by the
 * simulation on first use (`traffic-source.ts`). And the delivery vans' lines, which the net made from the whole city is
 * laid with (`van-slot.ts`, G-2224).
 *
 * `SEKI_MAP_TILES=<id>,<id>…` (ADR-0114 E4, `pnpm scan:tiles`): the city's tables of those tiles
 * alone, for the scan of some tiles; the traffic's net stays whole (its table of routes names every
 * tile). An id not in the index throws.
 */
import { hasLublinTables, setLublinTables } from "../../../packages/sim/src/content/lublin/tile-slot.ts";
import { hasTrafficSource, setTrafficSource } from "../../../packages/sim/src/content/lublin/traffic-slot.ts";
import { setVanTable, vanTable } from "../../../packages/sim/src/content/lublin/van-slot.ts";
import { VAN_LINES } from "../../../packages/sim/src/content/lublin/van-lines.generated.ts";
import { readCity, readIndex, readLayer, readRoutes } from "./tile-files.ts";

const onlyTiles = (): ReadonlySet<string> | undefined => {
  const ids = (process.env.SEKI_MAP_TILES ?? "").split(",").filter((s) => s !== "");
  if (ids.length === 0) return undefined;
  const known = new Set(readIndex().tiles.map((t) => t.id));
  const unknown = ids.filter((id) => !known.has(id));
  if (unknown.length > 0) throw new Error(`SEKI_MAP_TILES: no tile ${unknown.join(", ")} in map/index.json`);
  return new Set(ids);
};

if (!hasLublinTables()) setLublinTables(readCity(undefined, true, onlyTiles()));
if (!hasTrafficSource()) {
  const index = readIndex();
  setTrafficSource({ tiles: { index, table: readRoutes(), layers: new Map(index.tiles.map((t) => [t.id, readLayer(t.id, "traffic")] as const)) } });
}
if (!vanTable()) setVanTable(VAN_LINES);
