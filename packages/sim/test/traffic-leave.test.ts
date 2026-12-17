import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_TRAFFIC_ROUTES_FILE, type MapTilePort } from "@seki/core";
import { trafficRoutes } from "../src/content/traffic-net";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { TrafficLayers } from "../src/content/lublin/traffic-layers";
import { TrafficTiles } from "../src/content/lublin/traffic-tiles";
import { MapTileStream, firstMapTiles, openMapTiles } from "../src/content/lublin/tiles";
import type { TrafficTile } from "../src/content/lublin/traffic-pieces";
import { INDEX, QUAY, START, load, read } from "./fixtures/tile-registry";

/*
 * The traffic's layers letting go of a tile (ADR-0115 B3c8b3b): the reader takes the tile's pieces, nodes and edges out
 * and sends each route it made whole back to a ghost naming it; back in, the routes and the graph are as the reader's
 * over the same tiles. The stream lets go of the layers its ring no longer wants round the player, a whole route a
 * quarter tile further (hysteresis), and brings them back as the boot over them would.
 */

const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const TILES = INDEX.tiles.map((t) => t.id);
const LAYERS = new Map(TILES.map((id) => [id, load(id, "traffic")] as const));
const MAIN = trafficRoutes();
const CITY = lublinTables();
const SOURCE = trafficSource();
const layerOf = (id: string) => LAYERS.get(id) as TrafficTile;
const over = (ids: readonly string[]) => new TrafficTiles(TABLE, TILES, new Map(ids.map((id) => [id, LAYERS.get(id)!])));
const port: MapTilePort = { index: async () => INDEX, load: async (id, layer) => load(id, layer), routes: async () => TABLE };

/** JSON with every object's keys sorted: a ghost filled holds its fields in another order than a route whole from the start. */
const canonical = (v: unknown): string =>
  JSON.stringify(v, (_, x: unknown) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

/** What a reader holds, as text: each route whole or not (and if whole, all of it), and the graph's nodes and edges in. */
const state = (r: TrafficTiles): string =>
  canonical([r.routes.map((route, i) => (r.whole(i) ? route : [route.id, route.length, r.tilesOf(i)])), r.districts, [...r.nodes.entries()], [...r.out.entries()]]);

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(SOURCE);
  vi.resetModules();
});

describe("the traffic's reader letting go of a tile (ADR-0115 B3c8b3b)", () => {
  it("puts each edge in its first node's tile, so a node's edges leave with it", () => {
    for (const id of TILES) {
      const nodes = new Set(layerOf(id).nodes.map((n) => n[0]));
      expect(layerOf(id).edges.filter((e) => !nodes.has(e[0]))).toEqual([]);
    }
  });

  it("sends the routes a tile made whole back to ghosts naming it, its nodes and edges out, and back in makes them as before", () => {
    // A tile with nodes, edges and a route of several tiles, the last of them in the index.
    const id = [...TILES].reverse().find((t) => layerOf(t).nodes.length > 0 && layerOf(t).edges.length > 0 && layerOf(t).pieces.some((p) => over([]).tilesOf(MAIN.findIndex((r) => r.id === p.route)).length > 1))!;
    const reader = over(TILES);
    const on = MAIN.flatMap((r, i) => (reader.tilesOf(i).includes(id) ? [i] : []));
    const off = MAIN.findIndex((_, i) => !reader.tilesOf(i).includes(id));
    expect(reader.left()).toBe(0);
    reader.leave(id);
    expect(reader.has(id)).toBe(false);
    expect(state(reader)).toBe(state(over(TILES.filter((t) => t !== id))));
    for (const i of on) {
      expect(reader.whole(i)).toBe(false);
      expect(() => reader.routes[i]!.points).toThrow(`route ${MAIN[i]!.id}: its tiles ${id} are not loaded, points read`);
      expect(reader.keptSince(i, 0)).toBe(false);
    }
    expect(reader.left()).toBe(1);
    expect(reader.keptSince(off, 0)).toBe(true);
    reader.leave(id);
    expect(reader.left()).toBe(1);
    reader.enter(id, LAYERS.get(id));
    expect(state(reader)).toBe(state(over(TILES)));
    for (const i of on) expect(reader.routes[i]).toEqual(MAIN[i]);
    // Whole again, but a ghost after 0: what was made of it then is not its geometry.
    expect(reader.keptSince(on[0]!, 0)).toBe(false);
    expect(reader.keptSince(on[0]!, 1)).toBe(true);
  });

  it("empties a ghost filled when its tile came in, the same object, when the tile leaves again", () => {
    const id = TILES.find((t) => layerOf(t).pieces.length > 0)!;
    const reader = over(TILES.filter((t) => t !== id));
    reader.enter(id, LAYERS.get(id));
    const i = MAIN.findIndex((r) => r.id === layerOf(id).pieces[0]!.route);
    const route = reader.routes[i]!;
    expect(route.points).toEqual(MAIN[i]!.points);
    reader.leave(id);
    expect(reader.routes[i]).toBe(route);
    expect(() => route.points).toThrow(`its tiles ${id} are not loaded, points read`);
    expect(route.id).toBe(MAIN[i]!.id);
    expect(route.length).toBe(MAIN[i]!.length);
    expect(() => Object.keys(route)).toThrow("its keys read");
    // In again, the same object filled once more.
    reader.enter(id, LAYERS.get(id));
    expect(reader.routes[i]).toBe(route);
    expect(route).toEqual(MAIN[i]);
  });

  it("lets every tile go in one order and brings them in in another, as the reader over the same tiles", () => {
    const reader = over(TILES);
    const order = [...TILES].reverse();
    const half = Math.floor(order.length / 2);
    for (const id of order.slice(0, half)) reader.leave(id);
    expect(state(reader)).toBe(state(over(order.slice(half))));
    for (const id of order.slice(half)) reader.leave(id);
    expect(state(reader)).toBe(state(over([])));
    for (const id of TILES.filter((_, k) => k % 2).concat(TILES.filter((_, k) => k % 2 === 0))) reader.enter(id, LAYERS.get(id));
    expect(state(reader)).toBe(state(over(TILES)));
  });
});

describe("the traffic's layers let go round the player (ADR-0115 B3c8b3b)", () => {
  it("keeps the tiles of a whole route a quarter tile past the ring, and lets go of the rest", () => {
    const layers = new TrafficLayers(INDEX, TABLE, LAYERS);
    // South of the quay's east: round the quay itself every route a quarter tile on is in the ring since the Czechówka
    // valley's beats (ADR-0114 E5); here Kapucyńska's (0_-1) is not.
    const at = { x: QUAY.x, z: QUAY.z + 100 };
    const content = firstMapTiles(INDEX, at);
    const ring = new Set(layers.ring.wanted(at.x, at.z, content));
    const kept = new Set(layers.ring.wanted(at.x, at.z, content, () => true));
    const leave = layers.toLeave(at.x, at.z, content);
    expect([...kept].filter((id) => !ring.has(id)).length).toBeGreaterThan(0);
    expect(leave).toEqual(TILES.filter((id) => !kept.has(id)));
    // The pieces of a tile let go: a reader near it is told so, and a route on it is a ghost in the graph too.
    const id = leave.find((t) => layerOf(t).pieces.length > 0)!;
    const [x, z] = layerOf(id).pieces[0]!.points[0]!;
    layers.leave(id);
    expect(() => layers.tilesNear(x, z, 1)).toThrow(`map tile ${id}: its traffic is not loaded`);
    const route = layers.reader.indexOf(layerOf(id).pieces[0]!.route)!;
    expect(() => layers.graph.along(route)).toThrow(`route ${MAIN[route]!.id}: its tiles ${id} are not loaded, its nodes read`);
  });

  it("goes from the start to the quay's east and back, the start's layers let go and in again, its routes the city's", async () => {
    const held = await openMapTiles(port, START);
    const stream = new MapTileStream(held, port, { release: true });
    const atStart = TILES.filter((id) => held.traffic.has(id));
    await stream.bring(QUAY);
    stream.release(QUAY);
    const atQuay = TILES.filter((id) => held.traffic.has(id));
    const gone = atStart.filter((id) => !atQuay.includes(id));
    expect(gone.length).toBeGreaterThan(0);
    expect(held.traffic.left()).toBeGreaterThan(0);
    expect(stream.ready(QUAY)).toBe(true);
    expect(held.traffic.toLeave(QUAY.x, QUAY.z, held.registry.tilesIn())).toEqual([]);
    await stream.bring(START);
    stream.release(START);
    expect(gone.filter((id) => !held.traffic.has(id))).toEqual([]);
    MAIN.forEach((r, i) => held.traffic.whole(i) && expect(held.traffic.routes[i]).toEqual(r));
  });
});

describe("the stream's holds and the traffic's layers (ADR-0115 B3c8d, v1682)", () => {
  it("keeps the layer of a tile held whose content is not in, and lets it go once the hold ends", async () => {
    const held = await openMapTiles(port, START);
    const stream = new MapTileStream(held, port, { release: true });
    await stream.bring(QUAY);
    const { registry, traffic } = held;
    // A tile of the start whose layer leaves at the quay's east, its content out already.
    const id = traffic.toLeave(QUAY.x, QUAY.z, registry.wanted(QUAY.x, QUAY.z)).find((t) => registry.has(t))!;
    registry.leave(id);
    const letGo = stream.hold([id]);
    stream.release(QUAY);
    expect([registry.has(id), traffic.has(id)]).toEqual([false, true]);
    letGo();
    stream.release(QUAY);
    expect(traffic.has(id)).toBe(false);
  });

  it("keeps the layers next to the content wanted round a point and not in yet: no layer let go only to be fetched again", async () => {
    // Opened at the quay's east (the start's ring takes in every layer of the city but three since the Czechówka valley,
    // ADR-0114 E5): north of it, in the gap to Podzamcze, the content wanted takes in tiles not in yet, whose layers are.
    // At (2100; 700) till Niecała (ADR-0114, 17.12): the layers opened at the quay follow its routes' `then` on to the
    // last, which now run west into Niecała (-1_1, 0_2) and no longer through 2_-1, the one layer let go there; at
    // (2300; 700) three are (1_-1, 1_0, 0_2).
    const held = await openMapTiles(port, QUAY);
    const stream = new MapTileStream(held, port, { release: true });
    const { registry, traffic } = held;
    const at = { x: 2300, z: 700 };
    const leaving = new Set(registry.toLeave(at.x, at.z));
    const after = registry.tilesIn().filter((id) => !leaving.has(id));
    const kept = new Set(traffic.toLeave(at.x, at.z, [...registry.wanted(at.x, at.z), ...after]));
    // The layers a ring of the content in alone would let go.
    const byComing = traffic.toLeave(at.x, at.z, after).filter((id) => !kept.has(id));
    expect(byComing.length).toBeGreaterThan(0);
    stream.release(at);
    expect(byComing.filter((id) => !traffic.has(id))).toEqual([]);
  });

  /** Off the map's south-west corner: the quay's tiles and the traffic's ring past its content leave there, but for a hold. */
  const AWAY = { x: -700, z: -770 };

  it("holds what bringing a point brings in: the content round it and the traffic's layers with it", async () => {
    // At the quay's east: the start's content takes in all the layers held there since the Czechówka valley (ADR-0114 E5).
    const held = await openMapTiles(port, QUAY);
    const stream = new MapTileStream(held, port, { release: true });
    const { registry, traffic } = held;
    const content = registry.tilesIn();
    const layers = TILES.filter((id) => traffic.has(id));
    expect(layers.filter((id) => !content.includes(id)).length).toBeGreaterThan(0);
    const letGo = stream.holdAt(QUAY);
    stream.release(AWAY);
    expect([registry.tilesIn(), TILES.filter((id) => traffic.has(id))]).toEqual([content, layers]);
    letGo();
    stream.release(AWAY);
    expect(layers.filter((id) => traffic.has(id)).length).toBeLessThan(layers.length);
  });

  it("holds the tiles of a point's chunks with it, or of the chunks alone", async () => {
    const held = await openMapTiles(port, QUAY);
    const stream = new MapTileStream(held, port, { release: true });
    const { registry, traffic } = held;
    // A tile neither of the content round the quay's east nor of the traffic's ring there, and a chunk of it.
    const round = new Set([...registry.wanted(QUAY.x, QUAY.z), ...traffic.ring.wanted(QUAY.x, QUAY.z, registry.wanted(QUAY.x, QUAY.z))]);
    const tile = INDEX.tiles.find((t) => !round.has(t.id))!;
    const chunk = tile.chunks[0]!.id;
    const at = { ...QUAY, chunks: [chunk] };
    const letGo = stream.holdAt(at);
    await stream.bring(at);
    // Far off the map nothing is wanted: what stays, a hold keeps.
    const far = { x: QUAY.x + 5000, z: QUAY.z + 5000 };
    stream.release(far);
    expect(registry.has(tile.id)).toBe(true);
    const alone = stream.holdAt({ chunks: [chunk] });
    letGo();
    stream.release(far);
    expect(registry.tilesIn()).toEqual(registry.tilesOfChunks([chunk]));
    alone();
    stream.release(far);
    expect(registry.tilesIn()).toEqual([]);
  });
});
