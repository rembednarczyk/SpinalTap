/**
 * The map's tiles on disk (ADR-0114 E1a): `packages/app/public/map`, a file per tile and layer
 * (`<id>.chunks.json` and its cut for the city map `<id>.map.json` by `pnpm osm:build`, ADR-0115 B3;
 * `<id>.props.json` and the traffic's net baked over it, `<id>.traffic.json` and the table of routes
 * `traffic-routes.json` by `pnpm osm:props`, ADR-0115 B3c5b) and the index
 * (`index.json`). JSON in the line format git merges as text (decision of 16.11, `emit.ts`): every
 * element of a list one line, the terrain's heights one grid row per line, a piece of furniture
 * one line. Native node only (no `@seki/*` import), as the generators and the tests' processes of
 * their own (`city-make.ts`, `scan-make.ts`) run it.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join, relative } from "node:path";
import {
  MAP_TILE_FORMAT,
  MAP_TILE_LAYERS,
  MAP_TILE_SIZE,
  MAP_TRAFFIC_ROUTES_FILE,
  type MapTileEntry,
  type MapTileIndex,
  type MapTileLayer,
  type MapTileSyncPort,
  mapTileAt,
  mapTileId,
} from "../../../packages/core/src/ports/map-tile-port.ts";
import { mapChunkOf } from "../../../packages/sim/src/content/lublin/map-layer.ts";
import type { LublinChunkData, LublinMapChunkData, LublinPropTable } from "../../../packages/sim/src/content/lublin/types.ts";
import { REPO } from "./paths.ts";
import { CHECK, staleTables, writeTable } from "./table-write.ts";
import { type RouteTable, type TrafficTile, routeTableText, trafficLayerJson } from "./traffic-layer.ts";

/** Where the game serves the tiles from (`fetch("map/…")`) and the tests read them. */
export const MAP_DIR = join(REPO, "packages/app/public/map");
export const INDEX_FILE = join(MAP_DIR, "index.json");
/** The traffic's table of routes beside the index (ADR-0115 B3c5b). */
export const routesFile = (dir = MAP_DIR): string => join(dir, MAP_TRAFFIC_ROUTES_FILE);
export const layerFile = (id: string, layer: MapTileLayer, dir = MAP_DIR): string => join(dir, `${id}.${layer}.json`);

/** What the data is made of and under which licences (the tables' header, as a field: JSON has no comments). */
export const ATTRIBUTION =
  "Map data © OpenStreetMap contributors, ODbL 1.0 (a derived database under the ODbL). Terrain: Główny Urząd Geodezji i Kartografii (geoportal.gov.pl), NMT; building heights: GUGiK LoD1 2024, roofs: GUGiK LoD2 2017, CC BY 4.0. See data/osm/ATTRIBUTION.md.";

type Bounds = LublinChunkData["bounds"];

/** The tile of a chunk: the one under its centre (`MapTilePort`). */
export const tileOfChunk = (b: Bounds): string => {
  const { col, row } = mapTileAt((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2);
  return mapTileId(col, row);
};

const lines = (items: readonly string[]): string => (items.length === 0 ? "[]" : `[\n${items.join(",\n")}\n]`);

/** The terrain grid: its fields on the first line, then one row of heights per line. */
const terrainJson = (t: LublinChunkData["terrain"]): string => {
  const { heights, ...head } = t;
  const fields = JSON.stringify(head).slice(0, -1);
  const rows: string[] = [];
  if (t.cols > 0) for (let i = 0; i < heights.length; i += t.cols) rows.push(heights.slice(i, i + t.cols).map((h) => JSON.stringify(h)).join(","));
  return `${fields},"heights":${lines(rows)}}`;
};

/** The lists of a chunk in the tables' order (`emit.ts`); the optional ones only when the chunk has them. */
const LISTS = ["buildings", "ground", "streets", "markings", "pois"] as const;
const OPTIONAL = ["passages", "serviceWays", "footWays", "flights", "stepRuns", "steepWays", "carParks", "busStops", "multiLaneWays", "barriers", "walkAreas", "canopies", "squares"] as const;

/** A chunk as JSON text, one element of a list per line. */
export const chunkJson = (c: LublinChunkData): string => {
  const rec = c as unknown as Record<string, unknown>;
  const field = (k: string): string => {
    const v = rec[k];
    // A chunk's bus stops are one line as in the tables; every other list one element per line.
    return `${JSON.stringify(k)}:${Array.isArray(v) && k !== "busStops" ? lines(v.map((e) => JSON.stringify(e))) : JSON.stringify(v)}`;
  };
  const parts = [
    `"id":${JSON.stringify(c.id)}`,
    `"district":${JSON.stringify(c.district)}`,
    `"bounds":${JSON.stringify(c.bounds)}`,
    `"terrain":${terrainJson(c.terrain)}`,
    ...LISTS.map(field),
    ...OPTIONAL.filter((k) => rec[k] !== undefined).map(field),
  ];
  return `{${parts.join(",\n")}}`;
};

const head = (id: string, layer: MapTileLayer): string => `{"format":${MAP_TILE_FORMAT},"tile":${JSON.stringify(id)},"layer":"${layer}",\n"attribution":${JSON.stringify(ATTRIBUTION)},\n`;

/** The `chunks` layer of a tile. */
export const emitChunkLayer = (id: string, chunks: readonly LublinChunkData[]): string => `${head(id, "chunks")}"chunks":${lines(chunks.map(chunkJson))}}\n`;

/** A chunk of the map's layer as JSON text, one element of a list per line, as `chunkJson`. */
const mapChunkJson = (c: LublinMapChunkData): string =>
  `{${Object.entries(c)
    .map(([k, v]) => `${JSON.stringify(k)}:${Array.isArray(v) ? lines(v.map((e) => JSON.stringify(e))) : JSON.stringify(v)}`)
    .join(",\n")}}`;

/** The `map` layer of a tile (ADR-0115 B3): its chunks cut to what the city map draws and names (`mapChunkOf`). */
export const emitMapLayer = (id: string, chunks: readonly LublinChunkData[]): string => `${head(id, "map")}"chunks":${lines(chunks.map((c) => mapChunkJson(mapChunkOf(c))))}}\n`;

/** The `traffic` layer of a tile (ADR-0115 B3c5b, `traffic-layer.ts`): a piece of a route, a node, an edge a line. */
export const emitTrafficLayer = (id: string, t: TrafficTile): string => `${head(id, "traffic")}${trafficLayerJson(t)}`;

/** The traffic's table of routes as text (`traffic-routes.json`). */
export const emitRouteTable = (table: RouteTable): string => routeTableText(table, ATTRIBUTION);

/** An empty traffic layer and table: a tile, or the map, before `pnpm osm:props` bakes the net over it. */
export const NO_TRAFFIC: TrafficTile = { pieces: [], nodes: [], edges: [] };
export const NO_ROUTES: RouteTable = { fingerprint: { routes: "", lanes: "" }, routes: [] };

/** Numbers per piece of furniture in a row: x, y, z, yaw, variant (`props-emit.ts`). */
const STRIDE = 5;

/** The `props` layer of a tile: per chunk, per kind, one piece per line. */
export const emitPropsLayer = (id: string, props: LublinPropTable): string => {
  const kinds = (byKind: LublinPropTable[string]): string[] =>
    Object.entries(byKind).map(([k, row]) => {
      const pieces: string[] = [];
      for (let i = 0; i < row!.length; i += STRIDE) pieces.push(row!.slice(i, i + STRIDE).map((n) => JSON.stringify(n)).join(","));
      return `${JSON.stringify(k)}:${lines(pieces)}`;
    });
  const chunks = Object.entries(props).map(([chunk, byKind]) => {
    const body = kinds(byKind);
    return `${JSON.stringify(chunk)}:${body.length === 0 ? "{}" : `{\n${body.join(",\n")}\n}`}`;
  });
  return `${head(id, "props")}"props":${chunks.length === 0 ? "{}" : `{\n${chunks.join(",\n")}\n}`}}\n`;
};

/** The texts this run wrote (or, with `--check`, would write): the index and the readers see them before the disk. */
const pending = new Map<string, string>();
/** Files this run removed (or would remove). */
const gone = new Set<string>();

export const textOf = (file: string): string | undefined => {
  if (gone.has(file)) return undefined;
  return pending.get(file) ?? (existsSync(file) ? readFileSync(file, "utf8") : undefined);
};

/** Writes a tile's file (with `--check`, compares it), and keeps its text for the index. */
export const writeTileFile = (file: string, text: string): void => {
  pending.set(file, text);
  gone.delete(file);
  writeTable(file, text);
};

/** Removes the files of `layer` whose tile is not in `ids` (with `--check`, records them as stale). */
export const dropOtherTiles = (layer: MapTileLayer, ids: ReadonlySet<string>, dir = MAP_DIR): void => {
  if (!existsSync(dir)) return;
  for (const f of readdirSync(dir)) {
    const m = new RegExp(`^(.+)\\.${layer}\\.json$`).exec(f);
    if (!m || ids.has(m[1]!)) continue;
    const file = join(dir, f);
    gone.add(file);
    if (CHECK) staleTables.push(relative(REPO, file));
    else rmSync(file);
  }
};

const fileOf = (file: string): MapTileIndex["routes"] => {
  const text = textOf(file);
  if (text === undefined) throw new Error(`${relative(REPO, file)}: missing; run pnpm osm:build && pnpm osm:props`);
  return { sha256: createHash("sha256").update(text).digest("hex"), bytes: Buffer.byteLength(text) };
};

/** The index of the tiles, their layers' digests from the files as this run leaves them. */
export const indexText = (tiles: readonly Omit<MapTileEntry, "layers">[], dir = MAP_DIR): string => {
  const entries = tiles.map((t) => JSON.stringify({ ...t, layers: Object.fromEntries(MAP_TILE_LAYERS.map((l) => [l, fileOf(layerFile(t.id, l, dir))])) }));
  return `{"format":${MAP_TILE_FORMAT},"tileSize":${MAP_TILE_SIZE},\n"tiles":${lines(entries)},\n"routes":${JSON.stringify(fileOf(routesFile(dir)))}}\n`;
};

/** The tiles of the chunks in the city's order: each chunk under its centre, the tiles in the order of their first chunk. */
export const tilesOf = (chunks: readonly LublinChunkData[]): { id: string; chunks: LublinChunkData[]; entry: Omit<MapTileEntry, "layers"> }[] => {
  const byTile = new Map<string, { chunk: LublinChunkData; order: number }[]>();
  chunks.forEach((chunk, order) => {
    const id = tileOfChunk(chunk.bounds);
    byTile.set(id, [...(byTile.get(id) ?? []), { chunk, order }]);
  });
  return [...byTile].map(([id, list]) => ({
    id,
    chunks: list.map((e) => e.chunk),
    entry: { id, chunks: list.map(({ chunk, order }) => ({ id: chunk.id, bounds: chunk.bounds, order })) },
  }));
};

/** The index as this run leaves it (the disk, or what the run wrote). */
export const readIndex = (dir = MAP_DIR): MapTileIndex => {
  const text = textOf(join(dir, "index.json"));
  if (text === undefined) throw new Error(`${relative(REPO, join(dir, "index.json"))}: missing; run pnpm osm:build && pnpm osm:props`);
  const index = JSON.parse(text) as MapTileIndex;
  if (index.format !== MAP_TILE_FORMAT) throw new Error(`map/index.json: map tile format ${index.format}, this reader reads ${MAP_TILE_FORMAT}`);
  return index;
};

/** A layer's parsed JSON, its format checked. */
export const readLayer = (id: string, layer: MapTileLayer, dir = MAP_DIR): Record<string, unknown> => {
  const file = layerFile(id, layer, dir);
  const text = textOf(file);
  if (text === undefined) throw new Error(`${relative(REPO, file)}: missing; run pnpm osm:build && pnpm osm:props`);
  const json = JSON.parse(text) as Record<string, unknown>;
  if (json.format !== MAP_TILE_FORMAT) throw new Error(`map/${id}.${layer}.json: map tile format ${String(json.format)}, this reader reads ${MAP_TILE_FORMAT}`);
  return json;
};

/**
 * The whole city from the tiles: the chunks in the city's order, the furniture keyed in the same
 * order (none without `withProps`) and the map's layer in the same order (ADR-0115 B3; none when a
 * tile has no file of it yet, before `pnpm osm:build` wrote it). With `only`, the city of those tiles
 * alone, in the same order (ADR-0114 E4: the scan of some tiles, `tools/glitch-scan/src/scan-tiles.ts`).
 */
export const readCity = (
  dir = MAP_DIR,
  withProps = true,
  only?: ReadonlySet<string>,
): { readonly chunks: LublinChunkData[]; readonly props: LublinPropTable; readonly map?: LublinMapChunkData[] } => {
  const index = readIndex(dir);
  const placed: { chunk: LublinChunkData; map: LublinMapChunkData | undefined; order: number }[] = [];
  const props: Record<string, LublinPropTable[string]> = {};
  for (const t of index.tiles) {
    if (only && !only.has(t.id)) continue;
    const chunks = readLayer(t.id, "chunks", dir).chunks as LublinChunkData[];
    const map = textOf(layerFile(t.id, "map", dir)) === undefined ? undefined : (readLayer(t.id, "map", dir).chunks as LublinMapChunkData[]);
    chunks.forEach((chunk, i) => placed.push({ chunk, map: map?.[i], order: t.chunks[i]!.order }));
    if (withProps) Object.assign(props, readLayer(t.id, "props", dir).props as LublinPropTable);
  }
  placed.sort((a, b) => a.order - b.order);
  const ordered: Record<string, LublinPropTable[string]> = {};
  for (const { chunk } of placed) if (props[chunk.id]) ordered[chunk.id] = props[chunk.id]!;
  const map = placed.map((p) => p.map);
  return { chunks: placed.map((p) => p.chunk), props: ordered, ...(map.every((m) => m !== undefined) ? { map } : {}) };
};

/** The traffic's table of routes (`traffic-routes.json`), its format checked. */
export const readRoutes = (dir = MAP_DIR): RouteTable & { readonly format: number } => {
  const text = textOf(routesFile(dir));
  if (text === undefined) throw new Error(`${relative(REPO, routesFile(dir))}: missing; run pnpm osm:props`);
  const table = JSON.parse(text) as RouteTable & { format: number };
  if (table.format !== MAP_TILE_FORMAT) throw new Error(`map/${MAP_TRAFFIC_ROUTES_FILE}: map tile format ${table.format}, this reader reads ${MAP_TILE_FORMAT}`);
  return table;
};

/** The traffic's net as the tiles hold it (ADR-0115 B3c5b): the table of routes and every tile's `traffic` layer, in the index's order. */
export const readTraffic = (dir = MAP_DIR): { readonly table: RouteTable; readonly tiles: readonly (TrafficTile & { readonly id: string })[] } => {
  const table = readRoutes(dir);
  const tiles = readIndex(dir).tiles.map((t) => ({ id: t.id, ...(readLayer(t.id, "traffic", dir) as unknown as TrafficTile) }));
  return { table, tiles };
};

/** `MapTileSyncPort` over the disk: the tests' and tools' side of the port the game fetches through. */
export const diskTilePort = (dir = MAP_DIR): MapTileSyncPort => ({ index: () => readIndex(dir), load: (id, layer) => readLayer(id, layer, dir), routes: () => readRoutes(dir) });
