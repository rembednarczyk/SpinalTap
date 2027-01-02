import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_TILE_DRAW_RADIUS, MAP_TILE_LOAD_RADIUS, MAP_TILE_SIZE, MAP_TRAFFIC_ROUTES_FILE, type MapTileBounds, type MapTileIndex, type MapTilePort, mapTileReach, mapTilesWithin } from "@seki/core";
import type * as Traffic from "../src/content/traffic";
import * as city from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { BOX_SLACK } from "../src/content/lane-graph";
import { trafficNet } from "../src/content/traffic-source";
import type * as Patrol from "../src/world/police-patrol";
import type * as M0 from "../src/content/district-m0";
import { trafficRoutes } from "../src/content/traffic-net";
import type { Pt } from "../src/content/lublin/road-chains";
import { TRAFFIC_RANGE, type TrafficRoute, type TrafficRow } from "../src/content/traffic-lane";
import { byLane } from "../src/content/parked-cars";
import { onCarLane } from "../src/content/crowd";
import { nearCarLane } from "../src/content/barrier-room";
import { routeDistrict } from "../src/content/traffic-rows";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { ASK_OVERHANG, FETCH, LANE_READ_REACH, PIECE_OVERHANG, TrafficLayers, TrafficRing } from "../src/content/lublin/traffic-layers";
import { enterMapTiles, openMapTiles, withContentReach } from "../src/content/lublin/tiles";
import { CONTENT_REACH } from "../src/content/lublin/content-reach.generated";
import type { RouteRow, TrafficTile } from "../src/content/lublin/traffic-pieces";
import { INDEX, NABRZEZE, QUAY, START, load, overRegistry, read, shutRound } from "./fixtures/tile-registry";
import { mainReaders } from "./fixtures/traffic-main";
import { SEEN_SHARE } from "../src/content/police-reach";

/*
 * The traffic's layers the game reads (ADR-0115 B3c5c, step c2): the table of routes through the port, each tile's
 * `traffic` layer in a ring wider than the content's, `TRAFFIC_ROUTES` the reader's, and the readers of the lanes near
 * a point (the parked cars' `byLane`, the crowd's `onCarLane`, the barriers' `nearCarLane`) over the pieces of the
 * tiles near it. Each answers as over the net made from the whole city (main) with only the ring of a tile in, for every
 * tile; a tile they need and is not in is an error naming it.
 */

const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const LAYERS = new Map(INDEX.tiles.map((t) => [t.id, load(t.id, "traffic")] as const));
const CITY = lublinTables();
const SOURCE = trafficSource();
/** The net made from the whole city: the routes on main. */
const MAIN = trafficRoutes();
const over = (ids: readonly string[]) => new TrafficLayers(INDEX, TABLE, new Map(ids.map((id) => [id, LAYERS.get(id)!])));
/** Far off every point asked at (a synthetic route's box). */
const FAR = 1e7;

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(SOURCE);
  vi.resetModules();
});

/** How far (x, z) lies from a route's box in the table. */
const offBox = (box: RouteRow["box"], x: number, z: number): number => Math.hypot(Math.max(box[0] - x, 0, x - box[2]), Math.max(box[1] - z, 0, z - box[3]));

/** The middle of each tile and every quarter tile over the map: where the ring's closures are held to (W4, W3). */
const gridPoints = (): [number, number][] => {
  const all = INDEX.tiles.flatMap((t) => t.chunks.map((c) => c.bounds));
  const [minX, maxX, minZ, maxZ] = [Math.min(...all.map((b) => b.minX)), Math.max(...all.map((b) => b.maxX)), Math.min(...all.map((b) => b.minZ)), Math.max(...all.map((b) => b.maxZ))];
  const points: [number, number][] = INDEX.tiles.map((t) => [(Math.min(...t.chunks.map((c) => c.bounds.minX)) + Math.max(...t.chunks.map((c) => c.bounds.maxX))) / 2, (Math.min(...t.chunks.map((c) => c.bounds.minZ)) + Math.max(...t.chunks.map((c) => c.bounds.maxZ))) / 2]);
  for (let x = Math.floor(minX / 64) * 64; x <= maxX; x += MAP_TILE_SIZE / 4) for (let z = Math.floor(minZ / 64) * 64; z <= maxZ; z += MAP_TILE_SIZE / 4) points.push([x, z]);
  return points;
};

/** Points over a tile's chunks: a grid, and round the points of the other tiles' pieces just past its chunks, at the readers' reaches. */
const samplesOf = (chunks: readonly { readonly bounds: MapTileBounds }[], others: readonly TrafficTile[]): Pt[] => {
  const inside = ([x, z]: Pt) => chunks.some(({ bounds: b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
  const out: Pt[] = [];
  for (const { bounds: b } of chunks) for (let x = b.minX + 0.37; x < b.maxX; x += 4.1) for (let z = b.minZ + 0.61; z < b.maxZ; z += 4.1) out.push([x, z]);
  const dirs = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4 + 0.1), Math.sin((k * Math.PI) / 4 + 0.1)] as const);
  for (const t of others) for (const p of t.pieces) for (const [px, pz] of p.points) for (const d of [1.3, 2.3, 2.42, 2.55]) for (const [dx, dz] of dirs) out.push([px + dx * d, pz + dz * d]);
  return out.filter(inside);
};

describe("the traffic's layers the game reads (ADR-0115 B3c5c2)", () => {
  it("keeps every piece within its tile's chunks' box and PIECE_OVERHANG, the box the readers ask by", () => {
    let most = 0;
    for (const t of INDEX.tiles) {
      const b = { minX: Math.min(...t.chunks.map((c) => c.bounds.minX)), maxX: Math.max(...t.chunks.map((c) => c.bounds.maxX)), minZ: Math.min(...t.chunks.map((c) => c.bounds.minZ)), maxZ: Math.max(...t.chunks.map((c) => c.bounds.maxZ)) };
      for (const p of (LAYERS.get(t.id) as TrafficTile).pieces) for (const [x, z] of p.points) most = Math.max(most, b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ);
    }
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThanOrEqual(PIECE_OVERHANG);
  });

  it("answers near any point of every tile as main with only the tile's ring of layers in, and names a tile it needs that is not in", () => {
    const main = mainReaders(MAIN);
    const ring = new TrafficRing(INDEX, TABLE);
    const wrong: string[] = [];
    let [asked, crossed, near] = [0, 0, 0];
    for (const t of INDEX.tiles) {
      const ids = ring.nextTo([t.id]);
      const others = ids.filter((id) => id !== t.id).map((id) => LAYERS.get(id) as TrafficTile);
      setTrafficSource({ net: over(ids) });
      // The lanes of this tile's own pieces alone: what a reader without the ring would see.
      const own = mainReaders(((LAYERS.get(t.id) as TrafficTile).pieces ?? []).map((p) => ({ ...MAIN.find((r) => r.id === p.route)!, points: p.points })));
      for (const [x, z] of samplesOf(t.chunks, others)) {
        asked++;
        const lanes = [2.3, 2.425].map((r) => byLane(x, z, r));
        const want = [2.3, 2.425].map((r) => main.byLane(x, z, r));
        const walk = [onCarLane(x, z), [1.3, 1.5].map((r) => nearCarLane(x, z, r))];
        const walkWant = [main.onCarLane(x, z), [1.3, 1.5].map((r) => main.nearCarLane(x, z, r))];
        if (JSON.stringify([lanes, walk]) !== JSON.stringify([want, walkWant])) wrong.push(`${t.id} ${x},${z}`);
        if (want[1] && !own.byLane(x, z, 2.425)) crossed++;
        if (want[1]) near++;
      }
    }
    expect(wrong).toEqual([]);
    expect(asked).toBeGreaterThan(50_000);
    // Near a lane at the edge of a tile the answer comes from the tile next door.
    expect(near).toBeGreaterThan(5_000);
    expect(crossed).toBeGreaterThan(50);
    // Without the ring, a reader there fails naming the tile it lacks, never answers "no lane".
    setTrafficSource({ net: over(["2_2"]) });
    expect(() => INDEX.tiles.find((t) => t.id === "2_2")!.chunks.forEach((c) => byLane(c.bounds.minX + 1, c.bounds.minZ + 1, 2.4) || byLane(c.bounds.maxX - 0.5, c.bounds.maxZ - 0.5, 2.4))).toThrow(/^map tile -?\d+_-?\d+: its traffic is not loaded, the lanes within 2\.4 m of \(/);
    expect(() => byLane(0, 0, LANE_READ_REACH + 1)).toThrow("the ring holds the tiles within 3 m");
  });

  it("gives the game the table's routes over the tiles round the start, ids and order the city's, reading no chunk out", async () => {
    // The content round the start (the quay's chunks ghosts), its traffic ring, and the game's modules loaded over them.
    const registry = overRegistry();
    const ring = new TrafficRing(INDEX, TABLE);
    const net = over(ring.traffic(START.x, START.z, registry.tilesIn(), () => false, 0));
    setTrafficSource({ net });
    const { TRAFFIC_ROUTES } = (await import("../src/content/traffic")) as typeof Traffic;
    expect(TRAFFIC_ROUTES).toBe(net.routes);
    expect(TRAFFIC_ROUTES.map((r) => r.id)).toEqual(MAIN.map((r) => r.id));
    expect(net.reader.districts).toEqual(MAIN.map(routeDistrict));
    const whole = MAIN.flatMap((_, i) => (net.reader.whole(i) ? [i] : []));
    for (const i of whole) expect(TRAFFIC_ROUTES[i]).toEqual(MAIN[i]);
    expect(whole.length).toBeGreaterThan(MAIN.length / 2);
    expect(whole.length).toBeLessThan(MAIN.length);
    // The closure: every route within the traffic's range of the start is whole.
    const reach = (r: TrafficRoute) => Math.min(...r.points.map(([x, z]) => Math.hypot(x - START.x, z - START.z)));
    const inRange = MAIN.flatMap((r, i) => (reach(r) <= TRAFFIC_RANGE.high.radius ? [i] : []));
    expect(inRange.length).toBeGreaterThan(20);
    for (const i of inRange) expect(net.reader.whole(i), MAIN[i]!.id).toBe(true);
    // The rest are ghosts: the table's part, no point.
    const ghost = TRAFFIC_ROUTES.find((_, i) => !net.reader.whole(i))!;
    expect(ghost.length).toBeGreaterThan(0);
    expect(() => ghost.points).toThrow(/^route .*: its tiles .* are not loaded, points read$/);
  });

  it("brings in every tile of each route within the traffic's range of any tile's middle, a whole one a quarter tile further", () => {
    const ring = new TrafficRing(INDEX, TABLE);
    const tilesOf = over([]).reader;
    const radius = TRAFFIC_RANGE.high.radius;
    let routes = 0;
    for (const t of INDEX.tiles) {
      const x = (Math.min(...t.chunks.map((c) => c.bounds.minX)) + Math.max(...t.chunks.map((c) => c.bounds.maxX))) / 2;
      const z = (Math.min(...t.chunks.map((c) => c.bounds.minZ)) + Math.max(...t.chunks.map((c) => c.bounds.maxZ))) / 2;
      const reach = (r: TrafficRoute) => Math.min(...r.points.map(([px, pz]) => Math.hypot(px - x, pz - z)));
      // No content tile: the closure of the routes in range alone.
      const ghosts = new Set(ring.traffic(x, z, [], () => false, 0));
      const kept = new Set(ring.traffic(x, z, [], () => true, 0));
      MAIN.forEach((r, i) => {
        const d = reach(r);
        if (d <= radius) routes++;
        if (d <= radius) for (const id of tilesOf.tilesOf(i)) expect(ghosts.has(id), `${r.id} from ${t.id}`).toBe(true);
        if (d <= radius + MAP_TILE_SIZE / 4) for (const id of tilesOf.tilesOf(i)) expect(kept.has(id), `${r.id} kept from ${t.id}`).toBe(true);
      });
    }
    expect(routes).toBeGreaterThan(INDEX.tiles.length * 5);
  });

  it("drives on from every route within the traffic's range along a whole one: at each tile's middle and every quarter tile, the closure alone and with the content's ring (W4)", () => {
    const ring = new TrafficRing(INDEX, TABLE);
    const radius = TRAFFIC_RANGE.high.radius;
    const points = gridPoints();
    const ghosts: string[] = [];
    let on = 0;
    for (const [x, z] of points)
      for (const content of [[], mapTilesWithin(INDEX, x, z, MAP_TILE_DRAW_RADIUS)]) {
        const held = new Set(ring.traffic(x, z, content, () => false, 0));
        const whole = (i: number) => ring.rows[i]!.tiles.every((t) => held.has(t));
        ring.rows.forEach((r, i) => {
          if (offBox(r.box, x, z) > radius) return;
          if (!whole(i)) ghosts.push(`${r.id} at ${x},${z}`);
          // Every route a vehicle at the end of this one drives on into, and on from that one's end.
          const seen = new Set([i]);
          for (let k = r.then?.route; k !== undefined && !seen.has(k); k = ring.rows[k]!.then?.route) {
            seen.add(k);
            on++;
            if (!whole(k)) ghosts.push(`${ring.rows[k]!.id} after ${r.id} at ${x},${z}`);
          }
        });
      }
    expect(ghosts).toEqual([]);
    expect(points.length).toBeGreaterThan(INDEX.tiles.length * 16);
    expect(on).toBeGreaterThan(100);
    // A route running on into one far off (the table changed so): that one's tiles come in with it, every one, and so do
    // those of a route the far one runs on into in turn, on tiles one step of the closure leaves out (kb3c5c3 U2).
    const rows = (TABLE as { routes: RouteRow[] }).routes;
    const from = rows.findIndex((r) => r.then !== undefined);
    const far = rows.findIndex((r) => r.tiles.every((t) => t.startsWith("9_") || t.startsWith("10_")));
    const [x, z] = [(rows[from]!.box[0] + rows[from]!.box[2]) / 2, (rows[from]!.box[1] + rows[from]!.box[3]) / 2];
    const changed = (then: ReadonlyMap<number, number>) => new TrafficRing(INDEX, { ...(TABLE as object), routes: rows.map((r, i) => (then.has(i) ? { ...r, then: { route: then.get(i)!, s: 0 } } : r)) }).traffic(x, z, [], () => false, 0);
    const before = new Set(ring.traffic(x, z, [], () => false, 0));
    const oneStep = new Set(changed(new Map([[from, far]])));
    expect(rows[far]!.tiles.some((t) => before.has(t))).toBe(false);
    expect(rows[far]!.tiles.every((t) => oneStep.has(t))).toBe(true);
    const next = rows.findIndex((r, i) => i !== far && i !== from && r.tiles.some((t) => !oneStep.has(t)));
    expect(next).toBeGreaterThanOrEqual(0);
    const twoSteps = changed(new Map([[from, far], [far, next]]));
    expect([...rows[far]!.tiles, ...rows[next]!.tiles].filter((t) => !twoSteps.includes(t))).toEqual([]);
  });

  it("turns off every route within the traffic's range only into whole ones: every edge of the patrol cars' graph out of a node of theirs, at each tile's middle and every quarter tile (W3)", () => {
    const ring = new TrafficRing(INDEX, TABLE);
    const radius = TRAFFIC_RANGE.high.radius;
    // The graph as the tiles hold it: each node's route and tile, the edges out of it.
    const nodes = new Map<number, { route: number; tile: string }>();
    const out = new Map<number, number[]>();
    for (const [id, layer] of LAYERS) {
      for (const [n, route] of (layer as TrafficTile).nodes) nodes.set(n, { route, tile: id });
      for (const [from, to] of (layer as TrafficTile).edges) out.set(from, [...(out.get(from) ?? []), to]);
    }
    const onRoute = new Map<number, number[]>();
    for (const [n, { route }] of nodes) onRoute.set(route, [...(onRoute.get(route) ?? []), n]);
    const ghosts: string[] = [];
    let across = 0;
    for (const [x, z] of gridPoints())
      for (const content of [[], mapTilesWithin(INDEX, x, z, MAP_TILE_DRAW_RADIUS)]) {
        const held = new Set(ring.traffic(x, z, content, () => false, 0));
        const whole = (i: number) => ring.rows[i]!.tiles.every((t) => held.has(t));
        // The routes a vehicle drives round here: those in range and on along their `then` (W4).
        const driven = new Set<number>();
        ring.rows.forEach((r, i) => {
          if (offBox(r.box, x, z) <= radius) for (let k: number | undefined = i; k !== undefined && !driven.has(k); k = ring.rows[k]!.then?.route) driven.add(k);
        });
        for (const i of driven)
          for (const n of onRoute.get(i) ?? [])
            for (const m of out.get(n) ?? []) {
              const to = nodes.get(m)!;
              if (to.route !== i) across++;
              if (!held.has(to.tile) || !whole(to.route)) ghosts.push(`${ring.rows[i]!.id} > ${ring.rows[to.route]!.id} at ${x},${z}`);
            }
      }
    expect(ghosts.length, ghosts.slice(0, 5).join("; ")).toBe(0);
    expect(across).toBeGreaterThan(10_000);
    // The route a vehicle drives on into (`then`) turning off into one far off (the table changed so): that one comes in too.
    const rows = (TABLE as { routes: RouteRow[] }).routes;
    const from = rows.findIndex((r) => r.then !== undefined);
    const on = rows[from]!.then!.route;
    const [x, z] = [(rows[from]!.box[0] + rows[from]!.box[2]) / 2, (rows[from]!.box[1] + rows[from]!.box[3]) / 2];
    const before = new Set(ring.traffic(x, z, [], () => false, 0));
    const turn = rows.findIndex((r) => r.tiles.some((t) => !before.has(t)));
    const changed = new TrafficRing(INDEX, { ...(TABLE as object), routes: rows.map((r, i) => (i === on ? { ...r, links: [...(r.links ?? []), turn] } : r)) }).traffic(x, z, [], () => false, 0);
    expect(rows[turn]!.tiles.filter((t) => !changed.includes(t))).toEqual([]);
  });

  it("brings in the tiles whose pieces come within LANE_READ_REACH and ASK_OVERHANG of a content tile's chunks: 4.9 m in, 5.1 m out (U1)", () => {
    const reach = LANE_READ_REACH + ASK_OVERHANG;
    // A tile's pieces lie in its chunks' box grown by PIECE_OVERHANG, so its chunk lies that much further off.
    const tile = (id: string, minX: number) => ({ id, chunks: [{ id: `${id}-0-0`, bounds: { minX, maxX: minX + 100, minZ: 0, maxZ: 100 }, order: 0 }] });
    const tiles = [tile("0_0", 0), tile("1_0", 100 + reach - 0.1 + PIECE_OVERHANG), tile("2_0", 100 + reach + 0.1 + PIECE_OVERHANG), tile("3_0", 400)];
    const index = { ...INDEX, tiles } as unknown as MapTileIndex;
    // Each listed tile's route far from every point asked at: the ring of the content alone.
    const row = (id: string, on: string): RouteRow => ({ id, use: "cars", street: id, length: 100, speed: 8, vehicles: 1, district: null, box: [FAR, FAR, FAR + 1, FAR + 1], tiles: [on] });
    const ring = new TrafficRing(index, { routes: ["1_0", "2_0", "3_0"].map((t) => row(`r${t}`, t)) });
    expect(ring.nextTo(["0_0"])).toEqual(["1_0"]);
    expect(ring.nextTo(["3_0"])).toEqual(["3_0"]);
  });

  it("brings a tile's traffic layer in with its content or alone, once, and one that failed when asked again", async () => {
    const fail = new Set(["-1_-1.traffic"]);
    const asked: string[] = [];
    const port: MapTilePort = {
      index: async () => INDEX,
      load: async (id, layer) => {
        asked.push(`${id}.${layer}`);
        if (fail.has(`${id}.${layer}`)) throw new Error(`map/${id}.${layer}.json: HTTP 503`);
        return load(id, layer);
      },
      routes: async () => TABLE,
    };
    // Opened east of the quay, whose ring (ADR-0115 B3c6d2: the calls' too) leaves out tiles of the start's: Krakowskie's
    // west, -1_-1 (its 0_-1 is in it since Kapucyńska's beat, ADR-0114 E5).
    const held = await openMapTiles(port, QUAY);
    const content = held.registry.toEnter(START.x, START.z);
    const traffic = held.traffic.toEnter(START.x, START.z, [...held.registry.tilesIn(), ...content]);
    expect(traffic.length).toBeGreaterThan(0);
    asked.length = 0;
    await expect(enterMapTiles(held, port, content, traffic)).rejects.toThrow("map tiles not loaded: map tile -1_-1: map/-1_-1.traffic.json: HTTP 503");
    // The tile whose traffic failed stays out, content and all, and is named again; each layer was asked once.
    expect([held.registry.has("-1_-1"), held.traffic.has("-1_-1")]).toEqual([false, false]);
    expect(new Set(asked).size).toBe(asked.length);
    expect(held.registry.toEnter(START.x, START.z)).toEqual(["-1_-1"]);
    expect(held.traffic.toEnter(START.x, START.z, INDEX.tiles.map((t) => t.id))).toEqual(["-1_-1"]);
    fail.clear();
    await enterMapTiles(held, port, ["-1_-1"], ["-1_-1"]);
    expect(INDEX.tiles.every((t) => held.registry.has(t.id) && held.traffic.has(t.id))).toBe(true);
    expect(held.traffic.routes).toEqual(MAIN);
    expect(mapTilesWithin(INDEX, QUAY.x, QUAY.z, MAP_TILE_DRAW_RADIUS).length).toBeLessThan(INDEX.tiles.length);
  });

  it("opens round a point and brings tiles in by the whole ring the loader asks for, the calls' part with the traffic's (`wanted`, k1608 W1d)", async () => {
    const port: MapTilePort = { index: async () => INDEX, load: async (id, layer) => load(id, layer), routes: async () => TABLE };
    const ring = new TrafficRing(INDEX, TABLE);
    const first = withContentReach(INDEX, mapTilesWithin(INDEX, QUAY.x, QUAY.z, MAP_TILE_DRAW_RADIUS), CONTENT_REACH);
    const held = await openMapTiles(port, QUAY);
    // Opened east of the quay: the traffic's layers of the whole ring, more than the traffic's own part (13 of 16 tiles against 4 today).
    const opened = INDEX.tiles.map((t) => t.id).filter((id) => held.traffic.has(id));
    expect(opened).toEqual(ring.wanted(QUAY.x, QUAY.z, first));
    expect(opened.length).toBeGreaterThan(ring.traffic(QUAY.x, QUAY.z, first).length);
    // Over the traffic's own part alone, the tiles to bring in are the rest of the whole ring: the calls' part.
    const own = ring.traffic(QUAY.x, QUAY.z, first);
    const net = over(own);
    expect(net.toEnter(QUAY.x, QUAY.z, first)).toEqual(opened.filter((id) => !own.includes(id)).sort((a, b) => mapTileReach(INDEX.tiles.find((t) => t.id === a)!, QUAY.x, QUAY.z) - mapTileReach(INDEX.tiles.find((t) => t.id === b)!, QUAY.x, QUAY.z)));
  });

  it("names a tile of the traffic alone again when its layer did not come, and brings it in when asked again", async () => {
    const fail = new Set<string>();
    const port: MapTilePort = {
      index: async () => INDEX,
      load: async (id, layer) => {
        if (fail.has(`${id}.${layer}`)) throw new Error(`map/${id}.${layer}.json: HTTP 503`);
        return load(id, layer);
      },
      routes: async () => TABLE,
    };
    // Opened east of the quay, whose ring (ADR-0115 B3c6d2: the calls' too) leaves out tiles of the start's.
    const held = await openMapTiles(port, QUAY);
    // The routes in range of the start, its content not asked for: their tiles' traffic alone.
    const ring = held.registry.tilesIn();
    const alone = held.traffic.toEnter(START.x, START.z, ring);
    expect(alone.length).toBeGreaterThan(1);
    expect(alone.some((id) => held.registry.has(id))).toBe(false);
    fail.add(`${alone[0]}.traffic`);
    await expect(enterMapTiles(held, port, [], alone)).rejects.toThrow(`map tiles not loaded: map tile ${alone[0]}: map/${alone[0]}.traffic.json: HTTP 503`);
    expect(held.traffic.has(alone[0]!)).toBe(false);
    expect(held.traffic.toEnter(START.x, START.z, ring)).toEqual([alone[0]]);
    fail.clear();
    await enterMapTiles(held, port, [], held.traffic.toEnter(START.x, START.z, ring));
    expect(alone.every((id) => held.traffic.has(id))).toBe(true);
    expect(held.traffic.toEnter(START.x, START.z, ring)).toEqual([]);
  });
});

/*
 * The traffic over part of the map tiles (ADR-0115 B3c6b2): its look round the player passes over a lane by the table's
 * box before reading its points, a patrol by its beat's box before its timetable and its lane, a lane's fields come from
 * the table's rows, and a vehicle reaching its lane's end in view goes on into a whole route only. Over the traffic's
 * ring round a point the vehicles drive as over the whole city, and no step reads a route not whole.
 */

/** What the table's rows give of a route: its fields as the route's, its box round its points. */
const rowOf = (r: Omit<TrafficRow, "box">) => ({ id: r.id, street: r.street, use: r.use, length: r.length, speed: r.speed, vehicles: r.vehicles, ring: r.ring, then: r.then, ownWay: r.ownWay, models: r.models });

/**
 * The net round `at` for a simulation: the routes, rows, graph and wholeness of the traffic's ring round it, and the
 * lanes near a point of the whole city's, each traffic tile asked for off the ring noted in `far` (B3c6d1). A route not
 * whole is the city's behind a trap: read freely till `watch` is called, noted in `reads` on any read after.
 */
const ringNet = (at: { x: number; z: number }) => {
  const ids = new TrafficRing(INDEX, TABLE).traffic(at.x, at.z, mapTilesWithin(INDEX, at.x, at.z, MAP_TILE_DRAW_RADIUS), () => false, 0);
  const ring = over(ids);
  const full = new TrafficLayers(INDEX, TABLE, LAYERS);
  let watching = false;
  const reads: string[] = [];
  const routes = full.routes.map((r, i) =>
    ring.whole(i)
      ? r
      : new Proxy(r, {
          get: (t, key, rc) => {
            if (watching && typeof key === "string") reads.push(`${r.id}.${key}`);
            return Reflect.get(t, key, rc) as unknown;
          },
        }),
  );
  const far: string[] = [];
  const tilesNear = (x: number, z: number, r: number) => {
    if (watching) for (const t of full.tilesNear(x, z, r)) if (!ids.includes(t.id)) far.push(t.id);
    return full.tilesNear(x, z, r);
  };
  const net = { routes, rows: ring.rows, whole: (i: number) => ring.whole(i), districts: ring.districts, loops: ring.loops, graph: ring.graph, tilesNear };
  return { net, ring, reads, far, watch: () => (watching = true) };
};

/** A game of seed 3 at full traffic in the module graph `sim`, she at `at` from ten: after `steps` steps, each vehicle's id, lane, measure and place. */
const trafficAt = (sim: typeof city, at: { x: number; z: number }, steps: number, start: () => void = () => {}) => {
  const s = sim.Simulation.create({ seed: 3, crowd: "off", traffic: "high" });
  const p = s.player()!;
  p.position = p.prevPosition = sim.ground(at.x, at.z, 0.05);
  s.enqueue({ type: "wait", minutes: (600 - Math.floor((s.clock.seconds % 86400) / 60) + 1440) % 1440 });
  start();
  for (let k = 0; k < steps; k++) s.step();
  return [...s.world].flatMap((e) => (e.vehicle ? [{ id: e.id, route: e.vehicle.route, s: e.vehicle.s, x: e.position.x, z: e.position.z, patrol: e.vehicle.patrol !== null }] : [])).sort((a, b) => a.id - b.id);
};

describe("the traffic over part of the map tiles (ADR-0115 B3c6b2)", () => {
  it("takes every route's fields from the table's rows as the city's, each box holding its route's points", () => {
    expect(TRAFFIC_ROWS.map(rowOf)).toEqual(TRAFFIC_ROUTES.map(rowOf));
    expect(TRAFFIC_ROWS.map(rowOf)).toEqual(MAIN.map(rowOf));
    // The table's box out to the centimetre: never short of a point, by more than the last bits of a double.
    let most = -Infinity;
    TRAFFIC_ROWS.forEach(({ box }, i) => {
      for (const [x, z] of MAIN[i]!.points) most = Math.max(most, box[0] - x, x - box[2], box[1] - z, z - box[3]);
    });
    expect(most).toBeLessThanOrEqual(BOX_SLACK);
    expect(most).toBeGreaterThan(-0.01);
    // A tool's net made from the whole city (`own`): the same fields, each route's own box.
    setTrafficSource({ own: true });
    const own = trafficNet().rows;
    expect(own.map(rowOf)).toEqual(MAIN.map(rowOf));
    expect(own.every((r, i) => r.box.every((v, k) => Math.abs(v - TRAFFIC_ROWS[i]!.box[k]!) <= 0.01))).toBe(true);
  });

  it("drives the vehicles and the patrols round the quay over its traffic ring as over the whole city, reading no route not whole", async () => {
    const { net, ring, reads, watch } = ringNet(NABRZEZE);
    expect(MAIN.filter((_, i) => !ring.whole(i)).length).toBeGreaterThan(30);
    setTrafficSource({ net });
    vi.resetModules();
    const got = trafficAt((await import("../src")) as typeof city, NABRZEZE, 200, watch);
    // And every patrol away from her where its timetable puts it (the police's choice of a unit): of the table's rows alone.
    const patrol = (await import("../src/world/police-patrol")) as typeof Patrol;
    const on = patrol.patrolBeats().map((b) => patrol.patrolOn(5, b.unit, { seconds: 40_000 }));
    expect(reads).toEqual([]);
    expect(on.filter((p) => !ring.whole(p.route)).length).toBeGreaterThan(1);
    // Over the whole city: the module graph of this file, loaded over every tile.
    const want = trafficAt(city, NABRZEZE, 200);
    expect(got).toEqual(want);
    expect(want.filter((v) => !v.patrol).length).toBeGreaterThan(5);
    expect(want.some((v) => v.patrol)).toBe(true);
  });
});

/*
 * The world's setup over the traffic's ring (ADR-0115 B3c6d1): the simulation's ground reads a chunk when a lookup first
 * comes to it, the crowd's lanes are laid per chunk, the barriers ask by the lanes of the chunks near them and a lane's
 * fields come from the table's rows. So the world set up round the quay, the crowd and the traffic at full, reads no
 * route not whole, no traffic tile off the ring and no ground of a chunk off the content's tiles, from the start (the
 * traps are set before the modules load) and in its first steps, and puts the same people, cars and barriers as over
 * the whole city. The rest of the setup's reads off the tiles (W-3's catalog, Alchemia's nav, the crowd's spots, the
 * game's places, the furniture) is B3c6d1b's.
 */

/** A game of seed 3, the crowd and the traffic at full, she set up at `at` in the module graph loaded now: each entity after `steps` steps. */
const worldAt = async (at: { x: number; z: number }, steps: number, start: () => void = () => {}) => {
  vi.resetModules();
  const m0 = (await import("../src/content/district-m0")) as typeof M0;
  const sim = (await import("../src")) as typeof city;
  // Her spawn in this module graph alone (loaded afresh above), so the world is set up round `at`.
  Object.assign(m0.PLAYER_SPAWN, { position: sim.ground(at.x, at.z, 0.05) });
  start();
  const s = sim.Simulation.create({ seed: 3, crowd: "high", traffic: "high" });
  for (let k = 0; k < steps; k++) s.step();
  return [...s.world].map((e) => ({ id: e.id, keys: Object.keys(e).sort().join(), x: e.position?.x, z: e.position?.z })).sort((a, b) => a.id - b.id);
};

describe("the world's setup over the traffic's ring (ADR-0115 B3c6d1)", () => {
  it("sets the world up round the quay reading no route not whole and no traffic tile off the ring, with what the city puts there", async () => {
    const { net, reads, far, watch } = ringNet(NABRZEZE);
    setTrafficSource({ net });
    // The chunks off the content's tiles round her: the city's, each read of their ground by the simulation's noted.
    const tiles = new Set(mapTilesWithin(INDEX, NABRZEZE.x, NABRZEZE.z, MAP_TILE_DRAW_RADIUS));
    const off = new Set(INDEX.tiles.filter((t) => !tiles.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));
    const grounds: string[] = [];
    const byGround = /sim\/src\/world\/(ground|ground-plan|gentle-ground)\.ts/;
    /** The stack of a read, deep enough to reach the ground through the content's lazy terrain. */
    const stack = () => {
      const limit = Error.stackTraceLimit;
      Error.stackTraceLimit = 200;
      const s = new Error().stack ?? "";
      Error.stackTraceLimit = limit;
      return s;
    };
    const spied = (c: (typeof CITY.chunks)[number]) =>
      new Proxy(c, { get: (t, key, rc) => ((key === "terrain" || key === "decks") && byGround.test(stack()) && grounds.push(c.id), Reflect.get(t, key, rc) as unknown) });
    setLublinTables({ ...CITY, chunks: CITY.chunks.map((c) => (off.has(c.id) ? spied(c) : c)) });
    const got = await worldAt(NABRZEZE, 20, watch);
    expect(off.size).toBeGreaterThan(5);
    expect(reads).toEqual([]);
    expect([...new Set(far)]).toEqual([]);
    expect([...new Set(grounds)]).toEqual([]);
    setLublinTables(CITY);
    setTrafficSource(SOURCE);
    const want = await worldAt(NABRZEZE, 20);
    expect(got).toEqual(want);
    expect(want.filter((e) => e.keys.includes("vehicle")).length).toBeGreaterThan(5);
    expect(want.filter((e) => e.keys.includes("passerby")).length).toBeGreaterThan(4);
  });

  it("sets the world up east of the quay over the tiles' registry, its ghosts shut from the start, reading none of them, as the city (B3c6d1b)", async () => {
    // The streamer's catalog takes W-3's ids by its baked count and the city's level graph Alchemia's and W-3's heights
    // from the table: so the world set up east of the quay, and its first steps, read no chunk whose tile is not in.
    const { net, reads: routes, far, watch } = ringNet(QUAY);
    setTrafficSource({ net });
    const { reads } = shutRound(QUAY);
    const got = await worldAt(QUAY, 20, watch);
    expect(reads.length + routes.length + far.length).toBe(0);
    setLublinTables(CITY);
    setTrafficSource(SOURCE);
    expect(got).toEqual(await worldAt(QUAY, 20));
    expect(got.some((e) => e.keys.includes("player"))).toBe(true);
  });

  it("reads a lane's use and its own way of the table's rows, at the pieces in the quay's traffic ring whose routes are not whole", async () => {
    const { net, ring, reads, watch } = ringNet(NABRZEZE);
    setTrafficSource({ net });
    vi.resetModules();
    const fit = (await import("../src/content/parked-fit")) as { byLane: typeof byLane };
    const walk = (await import("../src/content/crowd")) as { onCarLane: typeof onCarLane };
    watch();
    const ids = new TrafficRing(INDEX, TABLE).traffic(NABRZEZE.x, NABRZEZE.z, mapTilesWithin(INDEX, NABRZEZE.x, NABRZEZE.z, MAP_TILE_DRAW_RADIUS), () => false, 0);
    const routeOf = new Map(MAIN.map((r, i) => [r.id, i]));
    const cut = ids.flatMap((id) => (LAYERS.get(id) as TrafficTile).pieces).filter((p) => !ring.whole(routeOf.get(p.route)!));
    expect(cut.length).toBeGreaterThan(2);
    for (const p of cut)
      for (const [x, z] of p.points) {
        fit.byLane(x + 0.7, z + 0.7, 2.4);
        walk.onCarLane(x + 0.7, z + 0.7);
      }
    expect(reads).toEqual([]);
  });
});

/*
 * The traffic's ring ahead of the player (ADR-0115 B3c6d2, k1583 D6): each tile it asks for comes `FETCH.seconds` late,
 * as a fetch at the content's allowance does, while she drives at `FETCH.carSpeed` or walks. Its own part
 * (`TrafficRing.traffic`, the call's part of the ring takes nearly the whole map today, so it is left out here) reaches
 * `LOAD_AHEAD` past the traffic's range, so every route a vehicle reads is whole by then: no ghost is read (each throws
 * naming its tile), no vehicle is taken off the street in her sight, and at every step each route within the traffic's
 * range of her, on along its `then` and with the routes the patrol cars turn off it into, is whole (k1608 W1a: what
 * `LOAD_AHEAD` 0 breaks on every drive). One drive's vehicles round her are the city's too.
 */

/** A drive: her way through the map and her speed (m/s). */
interface Drive {
  readonly path: readonly Pt[];
  readonly speed: number;
}
/** Podzamcze north to south, to the Old Town's west edge (k1608 W1b): the tiles of Śródmieście's east come in on the way. */
const DRIVE: Drive = { path: [[512, 700], [512, 100]], speed: FETCH.carSpeed };
/** The drives of k1608 W1a: through Krakowskie Przedmieście, Krakowskie to the Old Town, Podzamcze to the Old Town by car, and a stretch of Podzamcze on foot. */
const DRIVES: readonly (readonly [string, Drive])[] = [
  ["through Krakowskie Przedmieście by car", { path: [[-180, 70], [450, 70], [450, -250]], speed: FETCH.carSpeed }],
  // From the west: the Old Town's ring takes in all Krakowskie's tiles since the Czechówka valley joins their streets (ADR-0114 E5).
  ["from Krakowskie Przedmieście to the Old Town by car", { path: [[-180, -150], [740, -150]], speed: FETCH.carSpeed }],
  ["from Podzamcze to the Old Town by car", { path: [[1100, 700], [540, 300], [600, -20]], speed: FETCH.carSpeed }],
  ["along Podzamcze on foot", { path: [[512, 500], [512, 400]], speed: 5 }],
];

/** Her place `d` m along `path`, and her heading. */
const along = (path: readonly Pt[], d: number): { x: number; z: number; yaw: number } => {
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l || i === path.length - 1) return { x: a[0] + (b[0] - a[0]) * Math.min(1, d / l), z: a[1] + (b[1] - a[1]) * Math.min(1, d / l), yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    d -= l;
  }
  throw new Error("off the drive");
};

/**
 * A game of seed 3 at full traffic in the module graph loaded now, set up where the drive starts, she driving it from
 * ten, `tiles` told where she is before each step: every 30 steps, each vehicle within `SEEN_SHARE` of the traffic's
 * range of her.
 */
const driveThrough = async ({ path, speed }: Drive, tiles: (x: number, z: number, step: number) => void = () => {}) => {
  vi.resetModules();
  const m0 = (await import("../src/content/district-m0")) as typeof M0;
  const sim = (await import("../src")) as typeof city;
  Object.assign(m0.PLAYER_SPAWN, { position: sim.ground(path[0]![0], path[0]![1], 0.05) });
  const s = sim.Simulation.create({ seed: 3, crowd: "off", traffic: "high" });
  const p = s.player()!;
  const total = path.slice(1).reduce((sum, b, i) => sum + Math.hypot(b[0] - path[i]![0], b[1] - path[i]![1]), 0);
  s.enqueue({ type: "wait", minutes: (600 - Math.floor((s.clock.seconds % 86400) / 60) + 1440) % 1440 });
  const seen: string[] = [];
  for (let k = 1; k <= Math.ceil((total / speed) * 60); k++) {
    const at = along(path, (k * speed) / 60);
    p.position = sim.ground(at.x, at.z, 0.05);
    p.yaw = at.yaw;
    tiles(at.x, at.z, k);
    s.step();
    if (k % 30 !== 0) continue;
    const near = [...s.world].filter((e) => e.vehicle && Math.hypot(e.position.x - at.x, e.position.z - at.z) < TRAFFIC_RANGE.high.radius * SEEN_SHARE);
    seen.push(`${k}: ${near.map((e) => `${e.id}@${e.vehicle!.route}:${e.vehicle!.s.toFixed(3)}`).sort().join(" ")}`);
  }
  return seen;
};

/**
 * The traffic's own ring along a drive, its tiles a fetch late: the net to drive over, the tiles that came, and each
 * route within the traffic's range of her (on along its `then`, with its `links`) not whole at a step, which must be none.
 */
const lateRing = (drive: Drive) => {
  const ring = new TrafficRing(INDEX, TABLE);
  const content = (x: number, z: number) => mapTilesWithin(INDEX, x, z, MAP_TILE_LOAD_RADIUS);
  const [x0, z0] = drive.path[0]!;
  const net = over(ring.traffic(x0, z0, content(x0, z0)));
  const late: { id: string; at: number }[] = [];
  const came: string[] = [];
  const short = new Set<string>();
  const tiles = (x: number, z: number, step: number) => {
    for (const id of ring.traffic(x, z, content(x, z), (i) => net.whole(i))) if (net.ask(id)) late.push({ id, at: step + FETCH.seconds * 60 });
    for (const t of late.filter((t) => t.at <= step)) {
      net.enter(t.id, LAYERS.get(t.id));
      came.push(t.id);
    }
    late.splice(0, late.length, ...late.filter((t) => t.at > step));
    // Within the vehicles' range now: whole, on to the last route it runs into, and every route a patrol car turns off one into.
    ring.rows.forEach((r, i) => {
      if (offBox(r.box, x, z) > TRAFFIC_RANGE.high.radius + BOX_SLACK) return;
      const on = new Set<number>();
      for (let k: number | undefined = i; k !== undefined && !on.has(k); k = ring.rows[k]!.then?.route) on.add(k);
      for (const k of on) for (const j of [k, ...(ring.rows[k]!.links ?? [])]) if (!net.whole(j)) short.add(ring.rows[j]!.id);
    });
  };
  return { net, came, short, tiles };
};

describe("the traffic's ring ahead of the player (ADR-0115 B3c6d2)", () => {
  /** Her drive at 50 m/s with the tiles a fetch late, driven once for the two tests below. */
  const atFifty = (() => {
    let once: Promise<{ ring: ReturnType<typeof lateRing>; got: string[] }> | undefined;
    const drive = async () => {
      const ring = lateRing(DRIVE);
      setTrafficSource({ net: ring.net });
      return { ring, got: await driveThrough(DRIVE, ring.tiles) };
    };
    return () => (once ??= drive());
  })();

  it("brings each route in whole before a vehicle reads it, its tiles a fetch late, she driving at 50 m/s (k1583 D6)", async () => {
    const { net, came, short } = (await atFifty()).ring;
    // Tiles came in on the way, a fetch late, and ghosts stayed (each would throw read).
    expect(came.length).toBeGreaterThan(1);
    expect([...short]).toEqual([]);
    expect(MAIN.filter((_, i) => !net.whole(i)).length).toBeGreaterThan(10);
  });

  it("has the vehicles round her the city's on that drive (k1583 D6)", async () => {
    const { got } = await atFifty();
    setTrafficSource(SOURCE);
    const want = await driveThrough(DRIVE);
    expect(got).toEqual(want);
    expect(want.filter((l) => l.split(" ").length > 5).length).toBeGreaterThan(10);
  });

  it.each(DRIVES)("brings each route in whole before she is in its range and no vehicle reads a ghost, its tiles a fetch late, she driving %s (k1608 W1a)", async (_name, drive) => {
    const { net, came, short, tiles } = lateRing(drive);
    setTrafficSource({ net });
    const got = await driveThrough(drive, tiles);
    expect(came.length).toBeGreaterThan(1);
    expect([...short].slice(0, 3)).toEqual([]);
    expect(MAIN.filter((_, i) => !net.whole(i)).length).toBeGreaterThan(10);
    expect(got.filter((l) => l.split(" ").length > 2).length).toBeGreaterThan(got.length / 2);
  });
});
