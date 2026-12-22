import { types } from "node:util";
import { describe, expect, it } from "vitest";
import { MAP_TRAFFIC_ROUTES_FILE, type MapTilePort } from "@seki/core";
import { perChunk } from "../src/content/lublin/chunk-reach";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { MapTileRegistry, MapTileStream, firstMapTiles, openMapTiles } from "../src/content/lublin/tiles";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import type { LublinChunkData } from "../src/content/lublin/types";
import { INDEX, NOT_LOADED, QUAY, START, content, load, read, round, text } from "./fixtures/tile-registry";

/**
 * A map tile leaving memory (ADR-0115 B3c8a): its chunks are ghosts again and its furniture's rows are gone, a cache by
 * chunk lets go of what it kept by them, and the tile back in reads as the city's. The stream lets go of the tiles no
 * longer wanted round the player (`toLeave`) when asked to, save those a reader holds, counted per tile.
 */

const CITY = lublinTables();
const TRAFFIC = trafficSource();
const restore = () => {
  setLublinTables(CITY);
  setTrafficSource(TRAFFIC);
};

/** The map's tiles on disk as a server gives them, asynchronously. */
const port: MapTilePort = { index: async () => INDEX, load: async (id, layer) => load(id, layer), routes: async () => read(MAP_TRAFFIC_ROUTES_FILE) };

/** The quay's tile with the most chunks, in round the start only once brought in. */
const QUAY_TILE = "9_0";
const chunksOf = (tile: string) => INDEX.tiles.find((t) => t.id === tile)!.chunks.map((c) => c.id);

describe("a map tile leaving memory (ADR-0115 B3c8a)", () => {
  it("makes its chunks ghosts again and takes its furniture's rows out, and reads as the city's once it is back, the same objects", () => {
    const registry = round(START);
    registry.enter(QUAY_TILE, content(QUAY_TILE));
    const before = [...registry.tables.chunks];
    const ids = chunksOf(QUAY_TILE);
    const ghost = registry.tables.chunks.find((c) => c.id === ids[0])!;
    expect(text(ghost)).toBe(text(CITY.chunks.find((c) => c.id === ids[0])));
    const left = registry.tables.left!();
    registry.leave(QUAY_TILE);
    expect([registry.has(QUAY_TILE), registry.tables.left!()]).toEqual([false, left + 1]);
    expect([ghost.id, text(ghost.bounds)]).toEqual([ids[0], text(CITY.chunks.find((c) => c.id === ids[0])!.bounds)]);
    expect(() => ghost.terrain).toThrow(NOT_LOADED);
    expect(() => Object.keys(ghost)).toThrow(NOT_LOADED);
    for (const id of ids) expect(() => registry.tables.props[id]).toThrow(NOT_LOADED);
    // A second leave of a tile out does nothing.
    registry.leave(QUAY_TILE);
    expect(registry.tables.left!()).toBe(left + 1);
    for (const id of registry.toEnter(QUAY.x, QUAY.z)) registry.enter(id, content(id));
    expect(registry.tables.chunks.every((c, i) => c === before[i])).toBe(true);
    expect(text(registry.tables)).toBe(text(CITY));
    expect(Object.keys(registry.tables.props)).toEqual(Object.keys(CITY.props));
  });

  it("keeps a chunk in from the start its plain object, failing reads of its content once its tile left, and reads it as the city's once back", () => {
    const registry = round(START);
    const tile = INDEX.tiles.find((t) => t.chunks.some((c) => c.id === "krakowskie-1-1"))!.id;
    const chunk = registry.tables.chunks.find((c) => c.id === "krakowskie-1-1")!;
    const city = text(CITY.chunks.find((c) => c.id === chunk.id));
    expect([types.isProxy(chunk), text(chunk)]).toEqual([false, city]);
    registry.leave(tile);
    const gone = new RegExp(`^chunk krakowskie-1-1: its tile is not loaded, (terrain|buildings|canopies) read \\(map tile ${tile}\\)`);
    expect(() => chunk.terrain).toThrow(gone);
    expect(() => chunk.buildings).toThrow(gone);
    // A key the chunk's own content lacks fails too, as a ghost's does: another chunk's content had it.
    expect("canopies" in CITY.chunks.find((c) => c.id === chunk.id)!).toBe(false);
    expect(() => chunk.canopies).toThrow(gone);
    expect(() => ({ ...chunk })).toThrow(gone);
    expect(() => text(chunk)).toThrow(gone);
    expect([chunk.id, chunk.district]).toEqual(["krakowskie-1-1", CITY.chunks.find((c) => c.id === chunk.id)!.district]);
    registry.enter(tile, content(tile));
    expect([types.isProxy(chunk), text(chunk)]).toEqual([false, city]);
    expect(text(registry.tables.props[chunk.id])).toBe(text(CITY.props[chunk.id]));
  });

  it("lets no tile of the whole city go: its chunks are the plain objects it always gave", () => {
    const whole = new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(INDEX.tiles.map((t) => [t.id, content(t.id)])));
    expect(whole.letsGo).toBe(false);
    expect(types.isProxy(whole.tables.chunks[0])).toBe(false);
    expect(() => whole.leave(QUAY_TILE)).toThrow(/the whole city lets no tile go/);
    expect([whole.has(QUAY_TILE), whole.tables.left!()]).toEqual([true, 0]);
    // Part of the city lets its tiles go even once every tile came in.
    const registry = round(START);
    for (const id of registry.toEnter(QUAY.x, QUAY.z)) registry.enter(id, content(id));
    expect(registry.letsGo).toBe(true);
  });

  it("has a cache by chunk let go of the chunks whose content is no longer held, and compute them afresh, the same, once they are back", () => {
    const registry = round(START);
    registry.enter(QUAY_TILE, content(QUAY_TILE));
    setLublinTables(registry.tables);
    try {
      const computed: string[] = [];
      const buildings = perChunk((c: LublinChunkData) => (computed.push(c.id), c.buildings.map((b) => b.id)));
      const quay = registry.tables.chunks.find((c) => c.id === chunksOf(QUAY_TILE)[0])!;
      const start = registry.tables.chunks.find((c) => c.id === "krakowskie-1-1")!;
      const first = [buildings(quay), buildings(start)];
      registry.leave(QUAY_TILE);
      // The start's chunk stays: its tile and its row are in.
      expect(buildings(start)).toBe(first[1]);
      expect(() => buildings(quay)).toThrow(NOT_LOADED);
      registry.enter(QUAY_TILE, content(QUAY_TILE));
      const again = buildings(quay);
      expect([again === first[0], text(again)]).toEqual([false, text(first[0])]);
      // The quay's chunk once, a read of its ghost that kept nothing, and once again.
      expect(computed).toEqual([quay.id, start.id, quay.id, quay.id]);
    } finally {
      restore();
    }
  });
});

describe("the map's tiles let go round the game (ADR-0115 B3c8a)", () => {
  it("lets go of the tiles no longer wanted round the player with `release` only, and brings them back when she is", async () => {
    try {
      const held = await openMapTiles(port, START);
      const kept = new MapTileStream(held, port);
      kept.pump(QUAY);
      await kept.bring(QUAY);
      // Without `release` the start's tiles stay, as in the game till B3c8d.
      expect(held.registry.holds(START.x, START.z)).toBe(true);
      const opened = await openMapTiles(port, START);
      const stream = new MapTileStream(opened, port, { release: true });
      const { registry } = opened;
      stream.pump(QUAY);
      await stream.bring(QUAY);
      stream.pump(QUAY);
      expect(registry.tilesIn()).toEqual(firstMapTiles(INDEX, QUAY));
      expect(registry.toLeave(QUAY.x, QUAY.z)).toEqual([]);
      stream.pump(START);
      await stream.bring(START);
      stream.pump(START);
      expect(registry.tilesIn()).toEqual(firstMapTiles(INDEX, START));
      expect(text(registry.tables.chunks.filter((c) => registry.tables.holdsChunk!(c.id)))).toBe(text(CITY.chunks.filter((c) => registry.tables.holdsChunk!(c.id))));
    } finally {
      restore();
    }
  });

  it("brings the tiles round a far point in while the frames round the player let go of what they left (B3c8d, the debug's `tilesAt`)", async () => {
    try {
      // The layers come one by one, the n-th (n % 8) + 1 tasks after it was asked for, a frame round the start in each task.
      let asked = 0;
      const task = () => new Promise((r) => setTimeout(r, 0));
      const slow: MapTilePort = { ...port, load: async (id, layer) => { for (let k = asked++ % 8; k >= 0; k--) await task(); return load(id, layer); } };
      const opened = await openMapTiles(slow, START);
      const stream = new MapTileStream(opened, slow, { release: true });
      let came = false;
      const brought = stream.bring(QUAY).then(() => (came = stream.ready(QUAY)));
      for (let frame = 0; frame < 400 && !came; frame++) {
        stream.pump(START);
        await task();
      }
      expect(came).toBe(true);
      await brought;
      // Once in, the next frame round the start lets them go: the bring held them only till it was done.
      stream.pump(START);
      expect(opened.registry.holds(QUAY.x, QUAY.z)).toBe(false);
    } finally {
      restore();
    }
  });

  it("keeps a tile a reader holds till every hold on it is let go, and those of the point's chunks", async () => {
    try {
      const held = await openMapTiles(port, START);
      const stream = new MapTileStream(held, port, { release: true });
      const { registry } = held;
      const leaving = registry.toLeave(QUAY.x, QUAY.z);
      // A point's own chunks hold their tiles too, as `bring` brings them in.
      const own = registry.tilesOfChunks(["krakowskie-1-0"]);
      expect(leaving).toEqual(expect.arrayContaining(["0_0", "1_0", ...own]));
      const page = stream.hold(["0_0"]);
      const sleepers = stream.hold(["0_0", "1_0"]);
      expect(stream.release({ ...QUAY, chunks: ["krakowskie-1-0"] })).toEqual(leaving.filter((id) => !["0_0", "1_0", ...own].includes(id)));
      page();
      page();
      expect(stream.release({ ...QUAY, chunks: ["krakowskie-1-0"] })).toEqual([]);
      sleepers();
      expect(stream.release({ ...QUAY, chunks: ["krakowskie-1-0"] })).toEqual(["0_0", "1_0"].filter((id) => !own.includes(id)));
      expect(stream.release(QUAY)).toEqual(leaving.filter((id) => own.includes(id)));
      expect(registry.tilesIn().some((id) => leaving.includes(id))).toBe(false);
    } finally {
      restore();
    }
  });

  it("lets nothing go over the whole city", async () => {
    try {
      const held = await openMapTiles(port);
      const stream = new MapTileStream(held, port, { release: true });
      expect([held.registry.letsGo, stream.release(QUAY)]).toEqual([false, []]);
      stream.pump(QUAY);
      expect(held.registry.tilesIn()).toEqual(INDEX.tiles.map((t) => t.id));
    } finally {
      restore();
    }
  });
});
