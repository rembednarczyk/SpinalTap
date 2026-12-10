/**
 * Installs Lublin's map tiles from the disk (ADR-0114 E1a) before the city's modules load: the
 * tests' `setupFiles`, and first import of a tool or a process of its own that loads the
 * simulation's city (`scan-make.ts`, `props-build.ts`). Native node, no `@seki/*` import. Once a
 * process: a tool's own city (`setLublinTables`) stays. The traffic's net the same way (ADR-0115
 * B3c5c2): the table of routes and every tile's `traffic` layer, the reader made over them by the
 * simulation on first use (`traffic-source.ts`).
 */
import { hasLublinTables, setLublinTables } from "../../../packages/sim/src/content/lublin/tile-slot.ts";
import { hasTrafficSource, setTrafficSource } from "../../../packages/sim/src/content/lublin/traffic-slot.ts";
import { readCity, readIndex, readLayer, readRoutes } from "./tile-files.ts";

if (!hasLublinTables()) setLublinTables(readCity());
if (!hasTrafficSource()) {
  const index = readIndex();
  setTrafficSource({ tiles: { index, table: readRoutes(), layers: new Map(index.tiles.map((t) => [t.id, readLayer(t.id, "traffic")] as const)) } });
}
