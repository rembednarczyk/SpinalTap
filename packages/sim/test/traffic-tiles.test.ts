import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_TRAFFIC_ROUTES_FILE } from "@seki/core";
import { chainIdsOf, pointAt, trafficRoutes } from "../src/content/traffic";
import { pointOn } from "../src/content/traffic-lane";
import { makeLaneGraph } from "../src/content/lane-graph-make";
import { clearOfParked } from "../src/content/parked-cars";
import { routeDistrict } from "../src/content/traffic-rows";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { TrafficTiles } from "../src/content/lublin/traffic-tiles";
import type { RoutePiece, TrafficTile } from "../src/content/lublin/traffic-pieces";
import type * as Reader from "../src/content/lublin/traffic-tiles";
import { INDEX, load, overRegistry, read } from "./fixtures/tile-registry";

/*
 * The reader of the traffic's net over the map tiles (ADR-0115 B3c5c, step c1): the table of routes held whole, each
 * tile's `traffic` layer as it comes in. With every tile in, the routes and the patrol cars' graph are, to the bit, the
 * ones the game makes from the whole city; a route is drivable only with every tile its row lists, in whatever order
 * they came; its id, index and district are the table's, never made from the chunks in.
 */

/** The net made from the whole city (the routes on main), never the tiles' the game reads since c2. */
const TRAFFIC_ROUTES = trafficRoutes();
const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const TILES = INDEX.tiles.map((t) => t.id);
const LAYERS = new Map(TILES.map((id) => [id, load(id, "traffic")] as const));
const CITY = lublinTables();
const layerOf = (id: string) => LAYERS.get(id) as TrafficTile;
const over = (ids: readonly string[]) => new TrafficTiles(TABLE, TILES, new Map(ids.map((id) => [id, LAYERS.get(id)!])));

/** JSON with every object's keys sorted: a ghost filled holds its fields in another order than a route whole from the start. */
const canonical = (v: unknown): string =>
  JSON.stringify(v, (_, x: unknown) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1))) : x));

/** What a reader holds, as text: each route whole or not (and if whole, all of it), and the graph's nodes and edges in. */
const state = (r: TrafficTiles): string =>
  canonical([
    r.routes.map((route, i) => (r.whole(i) ? route : [route.id, route.length, r.tilesOf(i)])),
    r.districts,
    [...r.nodes.entries()],
    [...r.out.entries()],
  ]);

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

describe("the traffic's net read from the map tiles (ADR-0115 B3c5c)", () => {
  it("joins the whole city's routes from the tiles, to the bit, and puts every point where the route made in the game does", () => {
    const reader = over(TILES);
    expect(reader.routes.length).toBe(TRAFFIC_ROUTES.length);
    // toEqual compares numbers by Object.is: -0 is not 0, so this is the bit, not the centimetre.
    expect(reader.routes).toEqual(TRAFFIC_ROUTES);
    expect(reader.routes.every((_, i) => reader.whole(i))).toBe(true);
    // Joined from the pieces, not handed over.
    expect(reader.routes.some((r, i) => r.points === TRAFFIC_ROUTES[i]!.points)).toBe(false);
    // Every point along each route, at every cut between its pieces and past both ends, by both readers of a lane.
    const cuts = new Map<string, number[]>();
    for (const id of TILES) for (const p of layerOf(id).pieces) cuts.set(p.route, [...(cuts.get(p.route) ?? []), p.from, p.to]);
    let read = 0;
    reader.routes.forEach((r, i) => {
      const main = TRAFFIC_ROUTES[i]!;
      const at = [...cuts.get(r.id)!, -1, r.length + 1];
      for (let s = 0; s <= r.length; s += 0.73) at.push(s);
      for (const s of at) {
        expect(pointAt(r.points, s), `${r.id} at ${s}`).toEqual(pointAt(main.points, s));
        expect(pointOn(r.points, s), `${r.id} at ${s}`).toEqual(pointOn(main.points, s));
        read++;
      }
    });
    expect(read).toBeGreaterThan(10_000);
  });

  it("holds the patrol cars' graph of the whole city: its nodes and the edges out of each, in their order", () => {
    const reader = over(TILES);
    // The graph the whole city's routes make, as main made it on the first call.
    const g = makeLaneGraph(TRAFFIC_ROUTES, clearOfParked);
    expect(reader.nodes.map((n) => ({ route: n!.route, s: n!.s }))).toEqual(g.nodes);
    expect(Array.from({ length: g.nodes.length }, (_, n) => reader.out[n] ?? [])).toEqual(g.out);
    // A node lies on its route, to the centimetre it is written to.
    reader.nodes.forEach((n) => {
      const p = pointAt(TRAFFIC_ROUTES[n!.route]!.points, n!.s);
      expect(Math.hypot(p.x - n!.x, p.z - n!.z)).toBeLessThan(0.01);
    });
  });

  it("holds the same routes and graph whatever order the tiles come in, the same ones for the same tiles in", () => {
    const orders = [TILES, [...TILES].reverse(), TILES.filter((_, i) => i % 2).concat(TILES.filter((_, i) => i % 2 === 0))];
    const half = new Set(TILES.slice(0, 8));
    const states = orders.map((order) => {
      const reader = over([]);
      expect(reader.routes.some((_, i) => reader.whole(i))).toBe(false);
      const first = order.filter((id) => half.has(id));
      for (const id of first) reader.enter(id, LAYERS.get(id));
      const part = state(reader);
      for (const id of order.filter((id) => !half.has(id))) reader.enter(id, LAYERS.get(id));
      return { part, whole: state(reader) };
    });
    // The same tiles in, in three orders: one state; the routes on them whole, the rest not yet.
    expect(new Set(states.map((s) => s.part)).size).toBe(1);
    expect(new Set(states.map((s) => s.whole)).size).toBe(1);
    expect(states[0]!.part).toBe(state(over([...half])));
    expect(states[0]!.whole).toBe(state(over(TILES)));
    expect(states[0]!.part).not.toBe(states[0]!.whole);
  });

  it("drives a route only with every tile it lies on: the five pieces under 5 m at the tiles' edges", () => {
    const short: { piece: RoutePiece; tile: string }[] = [];
    for (const id of TILES) for (const piece of layerOf(id).pieces) if (piece.to - piece.from < 5) short.push({ piece, tile: id });
    // Plac Zamkowy into Kowalska (2.57 m in 2_0), Lubartowska into Królewska (2.32 m in 2_-1, 3.86 m in 1_-1); with the
    // Czechówka valley (ADR-0114 E5) the turns at two dead ends over a tile's edge: Karmelicka's 1 m past z = 160, the
    // map's edge till then (3.06 m in 0_1). Bolesława Prusa's turn at its dead end on x = 100 (3.17 m in 0_1) is gone
    // since Niecała (ADR-0114, 17.12): Prusa runs on west into Dolna 3 Maja and Chmielna, one route over -1_1, 0_1, 0_2.
    // Plac Zamkowy's end turning into the lane by the castle (G-2288) lies 2.65 m over the edge of 2_1.
    expect(short.map((s) => [s.tile, s.piece.route.split(">")[0], Math.round((s.piece.to - s.piece.from) * 100) / 100]).sort()).toEqual([
      ["0_1", "Karmelicka#krakowskie-1-1.3:f+Karmelicka#krakowskie-1-1.3:b", 3.06],
      ["1_-1", "Lubartowska#krakowskie-2-0.0:b", 3.86],
      ["2_-1", "Lubartowska#krakowskie-2-0.0:b", 2.32],
      ["2_0", "Plac Zamkowy#podzamcze-1-0.1:f", 2.57],
      ["2_1", "Plac Zamkowy#podzamcze-0-0.8:b", 2.65],
    ]);
    for (const { piece, tile } of short) {
      const reader = over(TILES.filter((id) => id !== tile));
      const i = reader.indexOf(piece.route)!;
      const ghost = reader.routes[i]!;
      expect(reader.whole(i)).toBe(false);
      // The table's part of it is there; its geometry is an error naming the tile it waits for, never the pieces in.
      expect([ghost.id, ghost.length, ghost.vehicles, ghost.use]).toEqual([TRAFFIC_ROUTES[i]!.id, TRAFFIC_ROUTES[i]!.length, TRAFFIC_ROUTES[i]!.vehicles, TRAFFIC_ROUTES[i]!.use]);
      expect(() => ghost.points).toThrow(`route ${piece.route}: its tiles ${tile} are not loaded, points read`);
      expect(() => ghost.stops).toThrow(/not loaded/);
      // Every route clear of that tile is whole.
      reader.routes.forEach((_, k) => expect(reader.whole(k)).toBe(!reader.tilesOf(k).includes(tile)));
      reader.enter(tile, LAYERS.get(tile));
      // The ghost a system took is the route from now on.
      expect(reader.whole(i)).toBe(true);
      expect(reader.routes[i]).toBe(ghost);
      expect(ghost).toEqual(TRAFFIC_ROUTES[i]);
    }
  });

  it("takes each route's id, index and district from the table over a part of the city, reading no chunk out", async () => {
    // The registry round the start, the quay's four tiles out (their chunks ghosts), and the reader loaded over it.
    overRegistry();
    const { TrafficTiles: Over } = (await import("../src/content/lublin/traffic-tiles")) as typeof Reader;
    let drivable = 0;
    for (const part of [["2_2"], ["9_0", "10_1"], TILES.slice(0, 5)]) {
      const reader = new Over(TABLE, TILES, new Map(part.map((id) => [id, LAYERS.get(id)!])));
      expect(reader.routes.map((r) => r.id)).toEqual(TRAFFIC_ROUTES.map((r) => r.id));
      expect(reader.routes.map((r) => chainIdsOf(r.id))).toEqual(TRAFFIC_ROUTES.map((r) => chainIdsOf(r.id)));
      expect(reader.districts).toEqual(TRAFFIC_ROUTES.map(routeDistrict));
      TRAFFIC_ROUTES.forEach((r, i) => expect(reader.indexOf(r.id)).toBe(i));
      // The routes on those tiles alone are whole and the game's.
      const whole = reader.routes.flatMap((r, i) => (reader.whole(i) ? [i] : []));
      for (const i of whole) expect(reader.routes[i]).toEqual(TRAFFIC_ROUTES[i]);
      drivable += whole.length;
    }
    expect(drivable).toBeGreaterThan(10);
  });

  it("refuses a table or a layer of another format, a piece of a route the table has not, and a tile not in the index", () => {
    expect(() => new TrafficTiles({ ...(TABLE as object), format: 2 }, TILES, new Map())).toThrow("map/traffic-routes.json: map tile format 2");
    const reader = over([]);
    expect(() => reader.enter("2_2", { ...(LAYERS.get("2_2") as object), format: 0 })).toThrow("map/2_2.traffic.json: map tile format 0");
    const stray = { ...(LAYERS.get("2_2") as TrafficTile), format: 1, pieces: [{ ...layerOf("2_2").pieces[0]!, route: "Nowhere#x:0" }] };
    expect(() => reader.enter("2_2", stray)).toThrow("map/2_2.traffic.json: route Nowhere#x:0 is not in the table of routes");
    expect(() => reader.enter("99_99", LAYERS.get("2_2"))).toThrow("map tile 99_99: not in the index");
    expect(reader.has("2_2")).toBe(false);
  });

  it("refuses a route whose last piece stops short of its end, the tiles' pieces meeting all along it", () => {
    const none = over([]);
    const [id, k] = TILES.map((t) => [t, layerOf(t).pieces.findIndex((p) => none.tilesOf(TRAFFIC_ROUTES.findIndex((r) => r.id === p.route)).length === 1 && p.points.length > 2)] as const).find(([, n]) => n >= 0)!;
    const piece = layerOf(id).pieces[k]!;
    const route = TRAFFIC_ROUTES.findIndex((r) => r.id === piece.route);
    const short: RoutePiece = { ...piece, points: piece.points.slice(0, -1), to: piece.to - Math.hypot(piece.points.at(-1)![0] - piece.points.at(-2)![0], piece.points.at(-1)![1] - piece.points.at(-2)![1]) };
    const layer = { ...layerOf(id), pieces: layerOf(id).pieces.map((p, n) => (n === k ? short : p)) };
    const whole = new TrafficTiles(TABLE, TILES, new Map([[id, layerOf(id)]]));
    expect(whole.routes[route]!.points).toEqual(TRAFFIC_ROUTES[route]!.points);
    expect(short.to).toBeLessThan(piece.to - 0.01);
    expect(() => new TrafficTiles(TABLE, TILES, new Map([[id, layer]]))).toThrow(`map tiles ${id}: the pieces of route ${piece.route} do not make it whole`);
  });

  it("enters a tile all or nothing: a layer cut short throws and keeps nothing, the right one then enters as if first", () => {
    // A route over several tiles, its last piece in the tile it lists last, that tile coming in last.
    const none = over([]);
    const route = TRAFFIC_ROUTES.findIndex((_, i) => none.tilesOf(i).length > 1 && layerOf(none.tilesOf(i).at(-1)!).pieces.some((p) => p.route === TRAFFIC_ROUTES[i]!.id && p.points.length > 2));
    const id = none.tilesOf(route).at(-1)!;
    const own = layerOf(id).pieces.flatMap((p, n) => (p.route === TRAFFIC_ROUTES[route]!.id ? [n] : []));
    const k = own.at(-1)!;
    const piece = layerOf(id).pieces[k]!;
    const short: RoutePiece = { ...piece, points: piece.points.slice(0, -1), to: piece.to - Math.hypot(piece.points.at(-1)![0] - piece.points.at(-2)![0], piece.points.at(-1)![1] - piece.points.at(-2)![1]) };
    const cut = { ...layerOf(id), pieces: layerOf(id).pieces.map((p, n) => (n === k ? short : p)) };
    const reader = over(TILES.filter((t) => t !== id));
    const before = state(reader);
    expect(() => reader.enter(id, cut)).toThrow(`the pieces of route ${piece.route} do not make it whole`);
    expect(reader.has(id)).toBe(false);
    expect(reader.whole(route)).toBe(false);
    expect(state(reader)).toBe(before);
    reader.enter(id, layerOf(id));
    expect(reader.routes[route]).toEqual(TRAFFIC_ROUTES[route]);
    expect(state(reader)).toBe(state(over(TILES)));
  });

  it("checks a layer's shape whole before keeping any of it: one without nodes, with a node or an edge out of shape keeps no piece, the right one then enters as if first", () => {
    // A tile with pieces, nodes and edges, its routes' other tiles in, so its pieces complete routes as it comes in.
    const id = TILES.find((t) => layerOf(t).pieces.length > 0 && layerOf(t).nodes.length > 0 && layerOf(t).edges.length > 1)!;
    const reader = over(TILES.filter((t) => t !== id));
    const before = state(reader);
    const edges = layerOf(id).edges;
    const broken: [unknown, string][] = [
      [{ ...layerOf(id), nodes: undefined }, `map/${id}.traffic.json: no list of nodes`],
      [{ ...layerOf(id), edges: [...edges.slice(0, -1), [...edges.at(-1)!.slice(0, 4), "arc"]] }, `map/${id}.traffic.json: edges ${edges.length - 1} is not of the layer's shape`],
      [{ ...layerOf(id), pieces: [...layerOf(id).pieces, { route: layerOf(id).pieces[0]!.route }] }, `map/${id}.traffic.json: pieces ${layerOf(id).pieces.length} is not of the layer's shape`],
    ];
    // A node's id and route, an edge's ends: whole numbers, 0 or more, never a hole's place nor a negative index (v1556).
    const nodes = layerOf(id).nodes;
    const last = nodes.length - 1;
    for (const [k, v] of [[0, -1], [0, 0.5], [1, 2.5], [1, -3]] as const)
      broken.push([{ ...layerOf(id), nodes: nodes.map((n, j) => (j === last ? n.map((x, i) => (i === k ? v : x)) : n)) }, `map/${id}.traffic.json: nodes ${last} is not of the layer's shape`]);
    for (const [k, v] of [[0, -1], [1, 1.5]] as const)
      broken.push([{ ...layerOf(id), edges: edges.map((e, j) => (j === 0 ? e.map((x, i) => (i === k ? v : x)) : e)) }, `map/${id}.traffic.json: edges 0 is not of the layer's shape`]);
    for (const [layer, error] of broken) {
      expect(() => reader.enter(id, layer)).toThrow(error);
      expect(reader.has(id)).toBe(false);
      expect(state(reader)).toBe(before);
    }
    reader.enter(id, layerOf(id));
    expect(state(reader)).toBe(state(over(TILES)));
  });
});
