import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MAP_TILE_LAYERS, MAP_TRAFFIC_ROUTES_FILE, type MapTileIndex, type MapTileLayer, type MapTilePort, type MapTileSyncPort } from "@seki/core";
import { LUBLIN_CHUNKS, LUBLIN_MAP_CHUNKS, LUBLIN_STREET_PROPS, mapChunkOf } from "../src/content/lublin";
import { CZECHOWKA_CHUNKS, KRAKOWSKIE_CHUNKS, NABRZEZE_CHUNKS, NIECALA_CHUNKS, PODWALE_CHUNKS, PODZAMCZE_CHUNKS, STARE_MIASTO_CHUNKS, CHOPINA_CHUNKS, NARUTOWICZA_CHUNKS } from "../src/content/lublin/tables";
import { LUBLIN_PROP_TABLE } from "../src/content/lublin/prop-table";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { installMapTiles, installMapTilesAsync, tablesFromTiles } from "../src/content/lublin/tiles";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { TRAFFIC_ROUTES } from "../src/content/traffic";

/**
 * Lublin's map tiles (ADR-0114 E1a) as the simulation gets them through `MapTilePort`: the
 * committed tiles in `packages/app/public/map`, read here as the tests' setup reads them
 * (`tools/osm-import/src/tiles-install.ts`) and as the game's `boot.ts` fetches them.
 */
const MAP = new URL("../../app/public/map/", import.meta.url);
const read = (name: string): unknown => JSON.parse(readFileSync(new URL(name, MAP), "utf8"));
const disk: MapTileSyncPort = { index: () => read("index.json") as MapTileIndex, load: (id, layer) => read(`${id}.${layer}.json`), routes: () => read(MAP_TRAFFIC_ROUTES_FILE) };

/** The same tiles, the index's tiles in `order` and each layer handed over when asked. */
const reordered = (order: (ids: string[]) => string[]): MapTileSyncPort => {
  const index = disk.index();
  const byId = new Map(index.tiles.map((t) => [t.id, t]));
  return { index: () => ({ ...index, tiles: order(index.tiles.map((t) => t.id)).map((id) => byId.get(id)!) }), load: disk.load, routes: disk.routes };
};

const text = (t: unknown) => JSON.stringify(t);

describe("Lublin from its map tiles (ADR-0114 E1a)", () => {
  it("gives the city's tables the tests' setup installed: the chunks in the city's order, the furniture keyed in it", () => {
    const tables = tablesFromTiles(disk.index(), (id, layer) => disk.load(id, layer));
    expect(text(tables)).toBe(text(lublinTables()));
    expect(tables.chunks.map((c) => c.id)).toEqual(LUBLIN_CHUNKS.map((c) => c.id));
    expect([...KRAKOWSKIE_CHUNKS, ...STARE_MIASTO_CHUNKS, ...PODZAMCZE_CHUNKS, ...NABRZEZE_CHUNKS, ...CZECHOWKA_CHUNKS, ...PODWALE_CHUNKS, ...NIECALA_CHUNKS, ...CHOPINA_CHUNKS, ...NARUTOWICZA_CHUNKS]).toEqual(LUBLIN_CHUNKS);
    expect(Object.keys(LUBLIN_PROP_TABLE)).toEqual(LUBLIN_CHUNKS.map((c) => c.id).filter((id) => LUBLIN_PROP_TABLE[id]));
    expect(Object.keys(LUBLIN_STREET_PROPS).length).toBeGreaterThan(20);
    // The map's layer (ADR-0115 B3): the chunks cut for the city map, in the same order.
    expect(text(tables.map)).toBe(text(tables.chunks.map(mapChunkOf)));
    expect(LUBLIN_MAP_CHUNKS).toBe(lublinTables().map);
  });

  it("does not depend on the order the tiles come in", () => {
    const want = text(lublinTables());
    for (const order of [(ids: string[]) => [...ids].reverse(), (ids: string[]) => [...ids].sort(), (ids: string[]) => ids.filter((_, i) => i % 2).concat(ids.filter((_, i) => i % 2 === 0))]) {
      const port = reordered(order);
      expect(port.index().tiles.map((t) => t.id)).not.toEqual(disk.index().tiles.map((t) => t.id));
      expect(text(tablesFromTiles(port.index(), port.load))).toBe(want);
    }
  });

  it("installs the same city and traffic from the disk and, asynchronously, from a server answering in any order", async () => {
    const installed = lublinTables();
    const traffic = trafficSource();
    try {
      installMapTiles(reordered((ids) => [...ids].reverse()));
      expect(text(lublinTables())).toBe(text(installed));
      const fromDisk = trafficSource();
      expect("tiles" in fromDisk && fromDisk.tiles.layers.size).toBe(disk.index().tiles.length);
      // The server answers the later requests first.
      let delay = 0;
      const server: MapTilePort = {
        index: async () => disk.index(),
        load: (id, layer) => new Promise((done) => setTimeout(() => done(disk.load(id, layer)), 20 - Math.min(20, delay++))),
        routes: async () => disk.routes(),
      };
      setLublinTables({ chunks: [], props: {} });
      const { traffic: layers } = await installMapTilesAsync(server);
      expect(text(lublinTables())).toBe(text(installed));
      // Every tile's traffic in: the routes whole, the ones the game drives.
      expect(trafficSource()).toEqual({ net: layers });
      expect(layers.routes).toEqual(TRAFFIC_ROUTES);
    } finally {
      setLublinTables(installed);
      setTrafficSource(traffic);
    }
  });

  it("refuses a tile or an index of another format, and a tile short of the chunks its index lists", () => {
    const index = disk.index();
    const first = index.tiles[0]!;
    expect(() => tablesFromTiles({ ...index, format: 2 }, disk.load)).toThrow("map/index.json: map tile format 2");
    const old = (id: string, layer: MapTileLayer) => (id === first.id && layer === "props" ? { ...(disk.load(id, layer) as object), format: 0 } : disk.load(id, layer));
    expect(() => tablesFromTiles(index, old)).toThrow(`map/${first.id}.props.json: map tile format 0`);
    const short = (id: string, layer: MapTileLayer) => (id === first.id && layer === "chunks" ? { ...(disk.load(id, layer) as object), chunks: [] } : disk.load(id, layer));
    expect(() => tablesFromTiles(index, short)).toThrow(`map/${first.id}.chunks.json: 0 chunks, the index lists ${first.chunks.length}`);
  });

  it("lists every tile's layers in the index, with the digest and size of its file", () => {
    const index = disk.index();
    expect(index.tiles.length).toBeGreaterThan(10);
    for (const t of index.tiles) for (const layer of MAP_TILE_LAYERS) expect(Buffer.byteLength(readFileSync(new URL(`${t.id}.${layer}.json`, MAP), "utf8")), `${t.id}.${layer}`).toBe(t.layers[layer].bytes);
    // And the traffic's table of routes beside it (ADR-0115 B3c5b).
    expect(Buffer.byteLength(readFileSync(new URL(MAP_TRAFFIC_ROUTES_FILE, MAP), "utf8"))).toBe(index.routes.bytes);
  });
});
