/**
 * `pnpm osm:props`: street furniture of Lublin 2077 (ADR-0047) from
 * `docs/world/lublin-props.todo.json`, the OSM furniture it lacks (`data/osm/points/furniture.json`)
 * and the generated chunks into
 * the map tiles' `props` layer (`packages/app/public/map/<tile>.props.json`, ADR-0114 E1a; `props-build.ts`), the street's
 * traffic net over that furniture into the tiles' `traffic` layer and the table of routes (`traffic-routes.json`, ADR-0115
 * B3c5b; `traffic-layer.ts`), the delivery vans' lines it is made with (`van-table.ts`, G-2224), then the control numbers;
 * `--check` compares the table with what it would write (`pnpm tables:check`, exit 1 when they differ).
 */
import { buildProps, trafficOver } from "./props-build.ts";
import { figuresOffChunks } from "./props-figures.ts";
import { SITES_OUT } from "./construction-table.ts";
import { MAPPED, SKIPPED, SKIPPED_ART } from "./props-kinds.ts";
import { endCheck, writeTable } from "./table-write.ts";
import { VANS_OUT, emitVans } from "./van-table.ts";
import { ENTRANCE_SKIP } from "./props-gen.ts";
import { INDEX_FILE, emitPropsLayer, emitRouteTable, emitTrafficLayer, indexText, layerFile, readIndex, routesFile, writeTileFile } from "./tile-files.ts";
import { bakeTraffic, bakedDiffers } from "./traffic-layer.ts";

const built = await buildProps();
const { text, table, sitesText, sites, byChunk, stats, crowns, decals, doors, figures, entrances, doorWalls, stopSigns } = built;
// Each tile's furniture, its chunks in the index's order (ADR-0114 E1a); then the index with the layers' digests.
const index = readIndex();
const placed = new Set(index.tiles.flatMap((t) => t.chunks.map((c) => c.id)));
const stray = Object.keys(table).filter((id) => !placed.has(id));
if (stray.length > 0) throw new Error(`osm:props: furniture of chunks no tile holds: ${stray.join(", ")}; run pnpm osm:build first`);
for (const t of index.tiles) writeTileFile(layerFile(t.id, "props"), emitPropsLayer(t.id, Object.fromEntries(t.chunks.filter((c) => table[c.id]).map((c) => [c.id, table[c.id]!]))));
// The street's traffic net over this furniture (ADR-0115 B3c5b), the whole city's by the game's code, cut into the tiles'
// `traffic` layer and the table of routes. Joined back from what is written it must be the net to the bit (the curator's
// review of #1513), or nothing is written and `pnpm tables:check` fails.
const { net, vans } = await trafficOver(built);
const baked = bakeTraffic(net, index.tiles);
const differs = bakedDiffers(net, baked.table, [...baked.layers.values()]);
if (differs) throw new Error(`osm:props: the traffic baked into the tiles is not the net made from the whole city: ${differs}`);
for (const t of index.tiles) writeTileFile(layerFile(t.id, "traffic"), emitTrafficLayer(t.id, baked.layers.get(t.id)!));
writeTileFile(routesFile(), emitRouteTable(baked.table));
writeTileFile(INDEX_FILE, indexText(index.tiles.map(({ id, chunks }) => ({ id, chunks }))));
writeTable(SITES_OUT, sitesText);
writeTable(VANS_OUT, emitVans(vans));
endCheck("pnpm osm:props");
console.log(
  `building sites (ADR-0087): ${sites.length}:`,
  sites.map((s) => `${s.id} ${s.set} ${s.area} m², ${s.pieces.length} pieces, ${s.gate ? (s.gate.wicket ? "wicket" : "gate") : "no gate"}, dig ${s.dig ? `${s.dig.area} m²` : "none"}, ${s.unfenced} m unfenced, crane ${s.crane ? `${s.crane.height} m, jib ${s.crane.jib} m` : "none"}, scaffold ${s.scaffold ? `${s.scaffold.length} x ${s.scaffold.height.toFixed(1)} m` : "none"}`).join("; "),
);
const total = Object.values(stats.perKind).reduce((a, b) => a + b, 0);
const pieces = [...baked.layers.values()].reduce((n, l) => n + l.pieces.length, 0);
console.log(`traffic (ADR-0115 B3c5b): ${baked.table.routes.length} routes in ${pieces} pieces over ${index.tiles.length} tiles, the patrol cars' graph ${net.graph.nodes.length} nodes and ${net.graph.out.reduce((n, es) => n + es.length, 0)} edges`);
console.log(`props (as a table) ${(Buffer.byteLength(text) / 1024).toFixed(0)} KiB, ${total} pieces in ${byChunk.size} chunks`);
console.log("per kind:", Object.entries(stats.perKind).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", "));
console.log("per district:", Object.entries(stats.perDistrict).map(([k, n]) => `${k} ${n}`).join(", "));
console.log(`dropped: ${stats.outside} outside the chunks, ${stats.inBuilding} inside building outlines, ${stats.onRoad} on a road with no pavement near, ${stats.merged} too close to the same kind, ${stats.crowded} with no room beside a solid placed before`);
console.log(`moved off the road onto the pavement or away from a wall: ${stats.offRoad}`);
console.log("into their zone of the pavement (ADR-0094 stage 5): moved", Object.entries(stats.zones.moved).sort().map(([k, n]) => `${k} ${n}`).join(", "), "; gone with none:", Object.entries(stats.zones.dropped).sort().map(([k, n]) => `${k} ${n}`).join(", "));
console.log(`stop signs by the kerb (BDOT10k stage 2): ${stopSigns.added.length} added${stopSigns.added.map((a) => `, ${a.stop.id} ${a.stop.name ?? ""} at ${a.at.x},${a.at.z}`).join("")}; ${stopSigns.unplaced.length} with no spot${stopSigns.unplaced.map((s) => `, ${s.id}`).join("")}`);
console.log(`trees of the crowns (G-797): ${crowns.cells} crown cells, ${crowns.tops} tops, ${crowns.nearTree} under a tree before, ${crowns.noGround} with no ground for a trunk, ${crowns.eave} on an eave, ${crowns.byWall} by walls even their narrowest crown reaches, ${crowns.placed} placed`);
if (stats.kerbRows) {
  const k = stats.kerbRows;
  console.log(`kerb rows (G-820): ${k.posts} posts, ${k.posts - k.bare} with chains along ${k.metres} m, ${k.bare} without along ${k.bareMetres} m`);
}
console.log("decals (ADR-0058 stage 6):", Object.entries(decals.per).map(([k, by]) => `${k} ${Object.entries(by).map(([d, n]) => `${d} ${n}`).join(" ")}`).join("; "));
console.log("  spots turned down:", Object.entries(decals.rejected).sort().map(([k, n]) => `${k} ${n}`).join(", "));
console.log("doors (ADR-0058 stage 9):", Object.entries(doors.per).sort().map(([k, n]) => `${k} ${n}`).join(", "));
console.log(`  from ${entrances} entrances and ${doorWalls.boards} boards on ${doorWalls.walls} walls with slots; slots turned down:`, Object.entries(doors.rejected).map(([k, n]) => `${k} ${n}`).join(", "));
console.log("figures (ADR-0058 stage 8) by host:", Object.entries(figures.per).sort().map(([k, n]) => `${k} ${n}`).join(", "));
console.log("  spots turned down:", Object.entries(figures.rejected).sort().map(([k, n]) => `${k} ${n}`).join(", "));
// No figure goes missing unseen (#1365): the generator and `pnpm tables:check` fail on one off every chunk.
const offChunks = figuresOffChunks(figures);
if (offChunks) {
  console.error(offChunks);
  process.exitCode = 1;
}
console.log(`wall lanterns slid off a venue's board: ${stats.offBoard}, dropped with no wall beside it: ${stats.onBoard}`);
console.log("mapped:", Object.entries(stats.mapped).map(([k, v]) => `${k} -> ${v} (${MAPPED[k]?.why ?? ""})`).join("; "));
console.log("skipped:", Object.entries(stats.skipped).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n} (${SKIPPED[k] ?? (SKIPPED_ART as Record<string, string>)[k] ?? (k === ENTRANCE_SKIP ? "in a door's clear zone (ADR-0094)" : "unknown kind")})`).join("; "));
if (process.argv.includes("--items")) {
  for (const [id, [asked, got]] of Object.entries(stats.perItem)) if (asked !== got) console.log(`${id}: ${asked} asked, ${got} placed`);
}
