import { readFileSync } from "node:fs";
import { types } from "node:util";
import { describe, expect, it, vi } from "vitest";
import { MAP_TILE_DRAW_RADIUS, MAP_TILE_DRAW_UNLOAD_RADIUS, type MapTileIndex, type MapTileLayer, type MapTilePort, mapTileReach, mapTilesWithin } from "@seki/core";
import type * as Places from "../src/content/lublin/places";
import { nearestWall } from "../src/content/lublin/places";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { type MapTileContent, MapTileRegistry, enterMapTiles, openMapTiles } from "../src/content/lublin/tiles";

/**
 * The registry of the map tiles held in memory (ADR-0115 B3c1): the `map` layer of every tile, the content of the
 * tiles round a point, ghosts for the chunks of the rest. A ghost tells its id, district and bounds, and any other
 * read fails naming it; a tile coming in fills its ghosts, so the tables read as the whole city's once every tile
 * is in, whatever order they came in. Tiles come in nearest first, within `MAP_TILE_DRAW_RADIUS`, and are named to
 * let go only past `MAP_TILE_DRAW_UNLOAD_RADIUS`.
 */

const MAP = new URL("../../app/public/map/", import.meta.url);
const read = (name: string): unknown => JSON.parse(readFileSync(new URL(name, MAP), "utf8"));
const INDEX = read("index.json") as MapTileIndex;
const load = (id: string, layer: MapTileLayer): unknown => read(`${id}.${layer}.json`);
const content = (id: string): MapTileContent => ({ chunks: load(id, "chunks"), props: load(id, "props") });
const CITY = lublinTables();
const text = (t: unknown) => JSON.stringify(t);

const START = { x: 319.6, z: -64.9 };
const NABRZEZE = { x: 2450, z: 180 };
/** East of the quay: its tiles nearest first are not the index's order. */
const QUAY = { x: 2800, z: 400 };
const NOT_LOADED = /^chunk nabrzeze-\d-\d: its tile is not loaded, /;

/** The registry with the tiles round `at` in. */
const round = (at: { x: number; z: number }): MapTileRegistry =>
  new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(mapTilesWithin(INDEX, at.x, at.z, MAP_TILE_DRAW_RADIUS).map((id) => [id, content(id)])));

/** A server over the disk answering later requests first, counting the requests, failing those `fail` says. */
const server = (fail: (id: string, layer: MapTileLayer) => boolean = () => false) => {
  const asked: string[] = [];
  let delay = 0;
  const port: MapTilePort = {
    index: async () => INDEX,
    load: (id, layer) => {
      asked.push(`${id}.${layer}`);
      return new Promise((done, reject) => setTimeout(() => (fail(id, layer) ? reject(new Error(`map/${id}.${layer}.json: HTTP 503`)) : done(load(id, layer))), 20 - Math.min(20, delay++)));
    },
  };
  return { port, asked };
};

describe("the map tiles' registry (ADR-0115 B3c1)", () => {
  it("holds the tiles round the start, their chunks the city's, and ghosts for the rest that tell only their index", () => {
    const registry = round(START);
    const out = INDEX.tiles.map((t) => t.id).filter((id) => !registry.has(id));
    expect(out).toEqual(["9_0", "10_0", "9_1", "10_1"]);
    const { chunks, props, map } = registry.tables;
    expect(chunks.map((c) => c.id)).toEqual(CITY.chunks.map((c) => c.id));
    expect(text(map)).toBe(text(CITY.map));
    const ghosts = chunks.filter((c) => c.id.startsWith("nabrzeze-"));
    expect(ghosts.length).toBeGreaterThan(3);
    for (const c of chunks) expect(types.isProxy(c), c.id).toBe(c.id.startsWith("nabrzeze-"));
    for (const c of chunks.filter((c) => !types.isProxy(c))) expect(text(c), c.id).toBe(text(CITY.chunks.find((d) => d.id === c.id)));
    for (const g of ghosts) {
      const city = CITY.chunks.find((d) => d.id === g.id)!;
      expect([g.district, text(g.bounds)]).toEqual([city.district, text(city.bounds)]);
      expect(() => g.terrain).toThrow(NOT_LOADED);
      expect(() => "terrain" in g).toThrow(NOT_LOADED);
      expect(() => Object.keys(g)).toThrow(NOT_LOADED);
      expect(() => props[g.id]).toThrow(NOT_LOADED);
    }
    expect(() => Object.keys(props)).toThrow(NOT_LOADED);
    expect(text(props["krakowskie-1-1"])).toBe(text(CITY.props["krakowskie-1-1"]));
  });

  it("fills the ghosts as the tiles come in, in any order: the tables read as the whole city's, the same objects", () => {
    for (const order of [(ids: string[]) => ids, (ids: string[]) => [...ids].reverse()]) {
      const registry = round(START);
      const before = [...registry.tables.chunks];
      const out = INDEX.tiles.map((t) => t.id).filter((id) => !registry.has(id));
      for (const id of order(out)) registry.enter(id, content(id));
      expect(registry.tilesIn()).toEqual(INDEX.tiles.map((t) => t.id));
      expect(registry.tables.chunks.every((c, i) => c === before[i])).toBe(true);
      expect(text(registry.tables)).toBe(text(CITY));
      expect(Object.keys(registry.tables.props)).toEqual(Object.keys(CITY.props));
      expect(registry.toEnter(NABRZEZE.x, NABRZEZE.z)).toEqual([]);
    }
  });

  it("names the tiles to bring in nearest first, and the ones to let go only past the unload radius", () => {
    const registry = round(START);
    const legs = [START, NABRZEZE, START];
    let between = 0;
    for (let leg = 0; leg + 1 < legs.length; leg++) {
      const a = legs[leg]!;
      const b = legs[leg + 1]!;
      for (let s = 0; s <= 50; s++) {
        const x = a.x + ((b.x - a.x) * s) / 50;
        const z = a.z + ((b.z - a.z) * s) / 50;
        const enter = registry.toEnter(x, z);
        const leave = registry.toLeave(x, z);
        for (const t of INDEX.tiles) {
          const d = mapTileReach(t, x, z);
          expect(enter.includes(t.id), `${t.id} at ${x},${z}`).toBe(!registry.has(t.id) && d <= MAP_TILE_DRAW_RADIUS);
          expect(leave.includes(t.id), `${t.id} at ${x},${z}`).toBe(registry.has(t.id) && d > MAP_TILE_DRAW_UNLOAD_RADIUS);
          if (registry.has(t.id) && d > MAP_TILE_DRAW_RADIUS && d <= MAP_TILE_DRAW_UNLOAD_RADIUS) between++;
        }
        const reach = enter.map((id) => mapTileReach(INDEX.tiles.find((t) => t.id === id)!, x, z));
        expect(reach).toEqual([...reach].sort((p, q) => p - q));
        for (const id of enter) registry.enter(id, content(id));
      }
    }
    // The walk passed tiles held between the two radii: kept, not named to let go.
    expect(between).toBeGreaterThan(0);
    expect(registry.toLeave(START.x, START.z)).toEqual(["9_0", "10_0", "9_1", "10_1"].filter((id) => mapTileReach(INDEX.tiles.find((t) => t.id === id)!, START.x, START.z) > MAP_TILE_DRAW_UNLOAD_RADIUS));
  });

  it("opens round a point from a server answering in any order, fetches a tile once, and brings one that failed in when asked again", async () => {
    const failing = new Set(["9_0.chunks"]);
    const { port, asked } = server((id, layer) => failing.has(`${id}.${layer}`));
    try {
      const registry = await openMapTiles(port, START);
      expect(lublinTables()).toBe(registry.tables);
      expect(asked.filter((a) => a.endsWith(".map")).length).toBe(INDEX.tiles.length);
      expect(registry.tilesIn()).toEqual(mapTilesWithin(INDEX, START.x, START.z, MAP_TILE_DRAW_RADIUS));
      asked.length = 0;
      const want = registry.toEnter(QUAY.x, QUAY.z);
      expect([...want].sort()).toEqual(["10_0", "10_1", "9_0", "9_1"]);
      // Nearest first: the quay's tiles by their nearest chunk to the point.
      const reach = want.map((id) => mapTileReach(INDEX.tiles.find((t) => t.id === id)!, QUAY.x, QUAY.z));
      expect(reach).toEqual([...reach].sort((p, q) => p - q));
      expect(want).toEqual(["10_1", "10_0", "9_1", "9_0"]);
      // Two asks at once fetch each layer once; the failed tile stays out and is named again.
      const both = Promise.allSettled([enterMapTiles(registry, port, want), enterMapTiles(registry, port, want)]);
      const [first, second] = await both;
      expect(first.status).toBe("rejected");
      expect((first as PromiseRejectedResult).reason.message).toMatch(/^map tiles not loaded: map tile 9_0: map\/9_0\.chunks\.json: HTTP 503$/);
      expect(second.status).toBe("fulfilled");
      expect(asked.length).toBe(want.length * 2);
      expect(registry.has("9_0")).toBe(false);
      expect(registry.toEnter(QUAY.x, QUAY.z)).toEqual(["9_0"]);
      expect(() => registry.tables.chunks.find((c) => c.id === "nabrzeze-0-0")!.terrain).toThrow(NOT_LOADED);
      failing.clear();
      await enterMapTiles(registry, port, registry.toEnter(QUAY.x, QUAY.z));
      expect(registry.tilesIn()).toEqual(INDEX.tiles.map((t) => t.id));
      expect(text(lublinTables())).toBe(text(CITY));
    } finally {
      setLublinTables(CITY);
    }
  });

  it("leaves out a tile whose content does not match the index, and takes it when it does", () => {
    const registry = round(START);
    const right = content("9_0");
    const chunks = right.chunks as { format: number; chunks: { id: string }[] };
    const renamed = { ...right, chunks: { ...chunks, chunks: [{ ...chunks.chunks[0]!, id: "nabrzeze-9-9" }] } };
    const short = { ...right, chunks: { ...chunks, chunks: [] } };
    expect(registry.ask("9_0")).toBe(true);
    expect(registry.ask("9_0")).toBe(false);
    // On its way, it is not named to bring in again.
    expect(registry.toEnter(QUAY.x, QUAY.z)).toEqual(["10_1", "10_0", "9_1"]);
    expect(() => registry.enter("9_0", renamed)).toThrow("map/9_0.chunks.json: chunk 0 is nabrzeze-9-9, the index lists nabrzeze-0-0");
    expect(registry.has("9_0")).toBe(false);
    expect(() => registry.enter("9_0", short)).toThrow("map/9_0.chunks.json: 0 chunks, the index lists 1");
    expect(registry.has("9_0")).toBe(false);
    expect(registry.ask("9_0")).toBe(true);
    expect(() => registry.enter("9_0", { ...right, props: { format: 0 } })).toThrow("map/9_0.props.json: map tile format 0");
    expect(registry.has("9_0")).toBe(false);
    registry.enter("9_0", right);
    expect(registry.has("9_0")).toBe(true);
    expect(registry.ask("9_0")).toBe(false);
    expect(() => registry.ask("99_99")).toThrow("map tile 99_99: not in the index");
  });

  it("loads the walls' places over its ghosts round the start, a wall asked for an error naming a quay chunk till its tiles come in", async () => {
    const registry = round(START);
    try {
      setLublinTables(registry.tables);
      vi.resetModules();
      const places = (await import("../src/content/lublin/places")) as typeof Places;
      // Hideo's sake on Stare Miasto, in a tile held, and Genzō's container on the quay, out. Either asks the cleared
      // buildings, W-3's tower among them, on the quay's terrain (a whole-city reader left to B3c).
      for (const [x, z] of [[559.6, -83.5], [2491, 386]] as const) expect(() => places.nearestWall(x, z), `${x},${z}`).toThrow(NOT_LOADED);
      for (const id of registry.toEnter(QUAY.x, QUAY.z)) registry.enter(id, content(id));
      for (const [x, z] of [[559.6, -83.5], [2491, 386]] as const) expect(places.nearestWall(x, z), `${x},${z}`).toEqual(nearestWall(x, z));
    } finally {
      setLublinTables(CITY);
      vi.resetModules();
    }
  });

  it("opens the whole city without a point: plain tables, the ones installed", async () => {
    const { port } = server();
    try {
      const registry = await openMapTiles(port);
      const { chunks, props } = registry.tables;
      expect(chunks.some((c) => types.isProxy(c))).toBe(false);
      expect(types.isProxy(props)).toBe(false);
      expect(text(registry.tables)).toBe(text(CITY));
      expect(registry.toEnter(NABRZEZE.x, NABRZEZE.z)).toEqual([]);
    } finally {
      setLublinTables(CITY);
    }
  });
});
