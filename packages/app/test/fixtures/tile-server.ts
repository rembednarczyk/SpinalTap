import { createHash } from "node:crypto";
import { MAP_TILE_FORMAT, MAP_TILE_SIZE, type MapTileIndex } from "@seki/core";
import type { Fetch } from "../../src/map-tiles-fetch";

/*
 * A map server of one tile for the tests of the game's tile port (ADR-0114 E1a): the index, the table of routes and
 * tile 1_0's layers, each listed in the index with its text's digest and size.
 */

/** The traffic's table of routes as the server holds it (ADR-0115 B3c5c2): no route, its text's digest in the index. */
export const ROUTES = `{"format":${MAP_TILE_FORMAT},"fingerprint":{"routes":"","lanes":""},"routes":[]}\n`;
/** A file's entry in the index: its text's digest and size. */
export const fileOf = (text: string) => ({ sha256: createHash("sha256").update(text).digest("hex"), bytes: Buffer.byteLength(text) });
export const ROUTES_FILE = fileOf(ROUTES);

/** Tile 1_0's layers as the server holds them, a chunk of the `targ` beside the Nabrzeże; their digests in the index. */
export const CHUNK = { id: "a-0-0", district: "targ", bounds: { minX: 260, maxX: 400, minZ: 0, maxZ: 100 }, terrain: { originX: 260, originZ: 0, cell: 5, cols: 0, rows: 0, heights: [] } };
export const LAYERS = {
  chunks: JSON.stringify({ format: MAP_TILE_FORMAT, chunks: [CHUNK] }),
  props: JSON.stringify({ format: MAP_TILE_FORMAT, props: { "a-0-0": { bench: [1, 0, 2, 0, 0] } } }),
  map: JSON.stringify({ format: MAP_TILE_FORMAT, chunks: [{ id: "a-0-0", district: "targ", bounds: CHUNK.bounds, ground: [], buildings: [], streets: [] }] }),
  traffic: JSON.stringify({ format: MAP_TILE_FORMAT, pieces: [], nodes: [], edges: [] }),
} as const;
export const LAYER_FILES = Object.fromEntries(Object.entries(LAYERS).map(([layer, text]) => [`map/1_0.${layer}.json`, text]));

export const INDEX: MapTileIndex = {
  format: MAP_TILE_FORMAT,
  tileSize: MAP_TILE_SIZE,
  tiles: [
    {
      id: "1_0",
      chunks: [{ id: "a-0-0", bounds: CHUNK.bounds, order: 0 }],
      layers: { chunks: fileOf(LAYERS.chunks), props: fileOf(LAYERS.props), map: fileOf(LAYERS.map), traffic: fileOf(LAYERS.traffic) },
    },
  ],
  routes: ROUTES_FILE,
};
export const v = (layer: keyof typeof LAYERS) => INDEX.tiles[0]!.layers[layer].sha256.slice(0, 12);

/** A server of `files` by path (no query), recording what it was asked; a string is served as the text it is. */
export const server = (files: Record<string, unknown>) => {
  const asked: { url: string; cache?: string }[] = [];
  const get: Fetch = async (url, init) => {
    asked.push({ url, ...(init?.cache ? { cache: init.cache } : {}) });
    const body = files[url.split("?")[0]!];
    return { ok: body !== undefined, status: body === undefined ? 404 : 200, json: async () => (typeof body === "string" ? JSON.parse(body) : body), text: async () => (typeof body === "string" ? body : JSON.stringify(body)) };
  };
  return { get, asked };
};
