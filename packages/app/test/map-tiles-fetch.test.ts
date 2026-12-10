import { describe, expect, it } from "vitest";
import { MAP_TILE_FORMAT, MAP_TILE_SIZE, type MapTileIndex } from "@seki/core";
import { installMapTilesAsync } from "@seki/sim/map-tiles";
import { type Fetch, fetchTilePort } from "../src/map-tiles-fetch";

const INDEX: MapTileIndex = {
  format: MAP_TILE_FORMAT,
  tileSize: MAP_TILE_SIZE,
  tiles: [
    {
      id: "1_0",
      chunks: [{ id: "a-0-0", bounds: { minX: 260, maxX: 400, minZ: 0, maxZ: 100 }, order: 0 }],
      layers: { chunks: { sha256: "c".repeat(64), bytes: 1 }, props: { sha256: "0123456789abcdef".repeat(4), bytes: 1 }, map: { sha256: "d".repeat(64), bytes: 1 }, traffic: { sha256: "e".repeat(64), bytes: 1 } },
    },
  ],
  routes: { sha256: "f".repeat(64), bytes: 1 },
};

/** A server of `files` by path (no query), recording what it was asked. */
const server = (files: Record<string, unknown>) => {
  const asked: { url: string; cache?: string }[] = [];
  const get: Fetch = async (url, init) => {
    asked.push({ url, ...(init?.cache ? { cache: init.cache } : {}) });
    const body = files[url.split("?")[0]!];
    return { ok: body !== undefined, status: body === undefined ? 404 : 200, json: async () => body };
  };
  return { get, asked };
};

describe("the game's map tile port (ADR-0114 E1a)", () => {
  it("asks for the index afresh and for each layer at an address with its digest", async () => {
    const { get, asked } = server({ "map/index.json": INDEX, "map/1_0.props.json": { format: MAP_TILE_FORMAT, props: {} } });
    const port = fetchTilePort("map/", get);
    expect(await port.index()).toEqual(INDEX);
    expect(await port.load("1_0", "props")).toEqual({ format: MAP_TILE_FORMAT, props: {} });
    expect(asked).toEqual([{ url: "map/index.json", cache: "no-cache" }, { url: "map/1_0.props.json?v=0123456789ab" }]);
  });

  it("fails on a missing file and on an index of another format", async () => {
    await expect(fetchTilePort("map/", server({ "map/index.json": INDEX }).get).load("9_9", "chunks")).rejects.toThrow("map/9_9.chunks.json: HTTP 404");
    await expect(fetchTilePort("map/", server({ "map/index.json": { ...INDEX, format: 7 } }).get).index()).rejects.toThrow("map/index.json: map tile format 7");
  });

  it("installs a city the simulation reads, as boot.ts does before the game loads", async () => {
    const chunk = { id: "a-0-0", district: "targ", bounds: INDEX.tiles[0]!.chunks[0]!.bounds, terrain: { originX: 260, originZ: 0, cell: 5, cols: 0, rows: 0, heights: [] } };
    const { get } = server({
      "map/index.json": INDEX,
      "map/1_0.chunks.json": { format: MAP_TILE_FORMAT, chunks: [chunk] },
      "map/1_0.props.json": { format: MAP_TILE_FORMAT, props: { "a-0-0": { bench: [1, 0, 2, 0, 0] } } },
      "map/1_0.map.json": { format: MAP_TILE_FORMAT, chunks: [{ id: "a-0-0", district: "targ", bounds: chunk.bounds, ground: [], buildings: [], streets: [] }] },
    });
    const slot = Symbol.for("seki.lublin-tables");
    const holder = globalThis as { [slot]?: unknown };
    const before = holder[slot];
    try {
      await installMapTilesAsync(fetchTilePort("map/", get));
      expect(holder[slot]).toEqual({ chunks: [chunk], props: { "a-0-0": { bench: [1, 0, 2, 0, 0] } }, map: [{ id: "a-0-0", district: "targ", bounds: chunk.bounds, ground: [], buildings: [], streets: [] }] });
    } finally {
      holder[slot] = before;
    }
  });
});
