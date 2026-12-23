import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CITY_DISTRICT_IDS, MAP_TILE_DRAW_RADIUS, MAP_TILE_SIZE, MAP_TRAFFIC_ROUTES_FILE, bodySpec, mapTilesWithin } from "@seki/core";
import type * as Patrol from "../src/world/police-patrol";
import { patrolAt, patrolBeats, patrolId, patrolOn } from "../src/world/police-patrol";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { TrafficLayers, TrafficRing } from "../src/content/lublin/traffic-layers";
import type * as Traffic from "../src/content/traffic";
import { TRAFFIC_RANGE, TRAFFIC_ROUTES, pointAt, projectOn } from "../src/content/traffic";
import { trafficRoutes } from "../src/content/traffic-net";
import { routeDistrict, routeLoops } from "../src/content/traffic-rows";
import { type LaneEdge, LaneGraph, type LanePoint, drivable, offBox } from "../src/content/lane-graph";
import type { Pt } from "../src/content/lublin/road-chains";
import * as cityLanes from "../src/world/police-lanes";
import * as cityAnswer from "../src/systems/police-answer";
import * as cityDispatch from "../src/systems/police-dispatch";
import type { SimContext } from "../src/world/context";
import type { LanePath } from "../src/world/police-lanes";
import { pullOver } from "../src/world/police-kerb";
import { CALL_REACH, CUT_SLACK, EDGE_SLACK, MAX_UNITS, NEAR_UNIT, SEEN_SHARE, WAY_BACK, backCost, nearCost, searchRoutes, speedsOf, unitRoutes } from "../src/content/police-reach";
import { poseOn } from "../src/world/police-driver";
import { type MainGraph, mainGraph, mainSearches } from "./fixtures/police-lanes-main";
import { INDEX, NABRZEZE, QUAY, START, load, read, round } from "./fixtures/tile-registry";

/*
 * Tessen's patrols over part of the map tiles (ADR-0115 B3c5c4, W1): the beats are the city's whichever tiles are in,
 * each lane's district and loop from the table of routes, never from the streets of the chunks in nor the lane's
 * points, and a patrol away from the player is where its timetable puts it, its lane and the measure along it, read
 * from the table alone. Over the tiles round the quay (the fewest in, its beats' lanes mostly ghosts), as over the city.
 */

const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const CITY = lublinTables();
const SOURCE = trafficSource();
const SEEDS = [1, 7, 20_771];
const CLOCKS = [0, 9.5 * 3600, 23 * 3600 + 1234.5].map((seconds) => ({ seconds }));
/** The net made from the whole city (main's), the beats and the patrols' places over it. */
const CITY_ROUTES = trafficRoutes();
const MAIN = patrolBeats();
const MAIN_ON = MAIN.flatMap((b) => SEEDS.flatMap((seed) => CLOCKS.map((clock) => ({ route: patrolAt(seed, b.unit, clock).route, s: patrolAt(seed, b.unit, clock).s }))));

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(SOURCE);
  vi.resetModules();
});

describe("the patrols over part of the map tiles (ADR-0115 B3c5c4)", () => {
  it("keeps the city's beats over the tiles round the quay, their districts and loops from the table, and each patrol on its timetable with no tile read (W1)", async () => {
    const registry = round(QUAY);
    setLublinTables(registry.tables);
    const ids = new TrafficRing(INDEX, TABLE).traffic(QUAY.x, QUAY.z, registry.tilesIn(), () => false, 0);
    const net = new TrafficLayers(INDEX, TABLE, new Map(ids.map((id) => [id, load(id, "traffic")] as const)));
    setTrafficSource({ net });
    vi.resetModules();
    const patrol = (await import("../src/world/police-patrol")) as typeof Patrol;
    const traffic = (await import("../src/content/traffic")) as typeof Traffic;
    // What a beat takes of each lane, the table's: equal to the city's streets and points.
    expect([traffic.TRAFFIC_DISTRICTS, traffic.TRAFFIC_LOOPS]).toEqual([CITY_ROUTES.map(routeDistrict), CITY_ROUTES.map(routeLoops)]);
    expect(traffic.TRAFFIC_LOOPS.filter(Boolean).length).toBeGreaterThan(2);
    expect(patrol.patrolBeats()).toEqual(MAIN);
    expect(MAIN.length).toBeGreaterThan(4);
    // Most beats lie on tiles not in: their lanes are ghosts, whose points no beat nor timetable reads.
    const ghosts = MAIN.filter((b) => !net.reader.whole(b.route));
    expect(ghosts.length).toBeGreaterThan(MAIN.length / 2);
    expect(MAIN.flatMap((b) => SEEDS.flatMap((seed) => CLOCKS.map((clock) => patrol.patrolOn(seed, b.unit, clock))))).toEqual(MAIN_ON);
    // The pose is the lane's points: on a ghost an error naming it, never a place.
    expect(() => patrol.patrolAt(SEEDS[0]!, ghosts[0]!.unit, CLOCKS[0]!)).toThrow(/^route .*: its tiles .* are not loaded, points read$/);
  });
});

/*
 * The patrol cars' graph and searches over the map tiles (ADR-0115 B3c6b): the graph is the tiles' nodes and edges
 * (`LANE_GRAPH`), each read the whole city's or an error naming what is not loaded, and the searches (A*, the search
 * back, the nearest lane, the choice of a unit) read only through it and through whole routes. Over the whole city they
 * answer as main did over the graph made from the routes (`fixtures/police-lanes-main.ts`); over the traffic's ring round
 * a point each answers as main or throws naming a tile, a node or a route not loaded, never another answer.
 */

const LAYERS = new Map(INDEX.tiles.map((t) => [t.id, load(t.id, "traffic")] as const));
const NOT_LOADED = /^(route .*: its tiles .* are not loaded, .* read|node \d+ of the patrol cars' graph: its tile is not loaded)$/;
const CALL_SEEDS = [1, 20_771];
const CALL_CLOCKS = [{ seconds: 9.5 * 3600 }, { seconds: 23 * 3600 + 1234.5 }];

let G: MainGraph;
let LANES_MAIN: ReturnType<typeof mainSearches>;
beforeAll(() => {
  G = mainGraph(TRAFFIC_ROUTES);
  LANES_MAIN = mainSearches(TRAFFIC_ROUTES, G);
});

type Lanes = typeof cityLanes;
const cityCalls = { ...cityAnswer, ...cityDispatch };
type Calls = typeof cityCalls;
/** Who answers and the ways back, of the modules loaded now (`vi.resetModules`). */
const loadCalls = async (): Promise<Calls> => ({ ...(await import("../src/systems/police-answer")), ...(await import("../src/systems/police-dispatch")) });
const point = (p: LanePoint) => pointAt(TRAFFIC_ROUTES[p.route]!.points, p.s);
const off = (p: LanePoint, at: { x: number; z: number }) => Math.hypot(point(p).x - at.x, point(p).z - at.z);

/** Whether `got` gives `want` (true) or throws naming what is not loaded (false); any other error or answer fails. */
const asMain = (got: () => unknown, want: () => unknown): boolean => {
  let value: unknown;
  try {
    value = got();
  } catch (e) {
    expect((e as Error).message).toMatch(NOT_LOADED);
    return false;
  }
  expect(value).toEqual(want());
  return true;
};
const tally = (counts: Record<string, number>, key: string, ok: boolean): void => {
  const k = ok ? key : `${key}Named`;
  counts[k] = (counts[k] ?? 0) + 1;
};

/** Every node, its edges out and in, every route's nodes: the city's, or an error naming what is not loaded; how many of each. */
const readGraph = (g: LaneGraph): Record<string, number> => {
  const read: Record<string, number> = {};
  G.nodes.forEach((p, n) => {
    tally(read, "node", asMain(() => ({ route: g.node(n).route, s: g.node(n).s, out: g.out(n) }), () => ({ ...p, out: G.out[n] })));
    tally(read, "into", asMain(() => g.into(n), () => G.into[n]));
  });
  for (const route of G.routes) tally(read, "along", asMain(() => g.along(route), () => G.along.get(route)));
  expect([g.routes, g.top]).toEqual([G.routes, G.top]);
  return read;
};

/** A context as the choice of a unit reads it: no vehicle in the world, the seed, the day's clock. */
const ctxOf = (seed: number, clock: { seconds: number }, vehicles: readonly unknown[] = []) => ({ seed, state: { domain: { clock } }, world: { with: () => ({ entities: vehicles }) } }) as unknown as SimContext;

/** The searches of a module graph, and main's over the whole city, between the `count` nodes nearest `at`, and at calls near it. */
const compare = (lanes: Lanes, calls: Calls, at: { x: number; z: number }, count: number) => {
  const counts: Record<string, number> = { routes: 0, routesNamed: 0, back: 0, backNamed: 0, calls: 0, callsNamed: 0, far: 0, farNamed: 0 };
  const points = [...G.nodes].sort((a, b) => off(a, at) - off(b, at)).slice(0, count);
  for (const a of points) for (const b of points) tally(counts, "routes", asMain(() => lanes.laneRoute(a, b), () => LANES_MAIN.laneRoute(a, b)));
  for (const b of points) tally(counts, "back", asMain(() => lanes.startsToward(b, 120, 260), () => LANES_MAIN.startsToward(b, 120, 260)));
  // From every beat, wherever it lies, to the nodes near the point: far off over part of the tiles, an error naming what is not loaded.
  for (const beat of patrolBeats()) for (const b of points.slice(0, 4)) tally(counts, "far", asMain(() => lanes.laneRoute({ route: beat.route, s: 10 }, b), () => LANES_MAIN.laneRoute({ route: beat.route, s: 10 }, b)));
  const free = patrolBeats().map((b) => b.unit);
  for (let k = 0; k < 6; k++) {
    const call = { x: at.x + 40 * Math.cos(k * 1.1), z: at.z + 40 * Math.sin(k * 1.1) };
    // The nearest lane and those within reach of the call: read from the routes near it, always loaded round the player.
    expect(lanes.nearestLanePoint(call.x, call.z)).toEqual(LANES_MAIN.nearestLanePoint(call.x, call.z));
    expect(lanes.lanePointsNear(call.x, call.z, 6)).toEqual(LANES_MAIN.lanePointsNear(call.x, call.z, 6));
    expect(lanes.lanePointsNear(call.x, call.z, 80)).toEqual(LANES_MAIN.lanePointsNear(call.x, call.z, 80));
    const goal = LANES_MAIN.nearestLanePoint(call.x, call.z)!;
    for (const seed of CALL_SEEDS)
      for (const clock of CALL_CLOCKS) {
        const got = () => {
          const a = calls.answerCall(ctxOf(seed, clock), null, { at: { ...call, y: 0 }, kind: "secure", seconds: 60 }, goal, free);
          return a && { unit: a.unit, path: a.path };
        };
        tally(counts, "calls", asMain(got, () => LANES_MAIN.answer(call, { route: goal.route, s: goal.s }, free.map((unit) => ({ unit, at: patrolOn(seed, unit, clock) })))));
      }
  }
  return counts;
};

describe("the patrol cars' graph and searches over the map tiles (ADR-0115 B3c6b)", () => {
  it("answers over the whole city's tiles as main over the graph made from the routes", () => {
    // Between the nodes near the start and near the quay, far apart: no error, the city's answers.
    for (const at of [START, NABRZEZE]) {
      const counts = compare(cityLanes, cityCalls, at, 12);
      expect(counts).toEqual({ routes: 144, routesNamed: 0, back: 12, backNamed: 0, calls: 24, callsNamed: 0, far: 4 * patrolBeats().length, farNamed: 0 });
    }
    // What the box filter of `nearestPatrol` takes of a way (v1581): it starts at the patrol's point, ends within the
    // join's millimetre of the goal's, and is as long as its line, the jumps of edges of no length (a lane's end on into
    // its `then`, round a ring) straight pieces of it; so never shorter than its ends' line less `NEAR_SLACK`.
    const ways = G.routes.filter((_, k) => k % 4 === 0).flatMap((route) => G.nodes.filter((_, n) => n % 23 === 0).map((to) => ({ from: { route, s: 5 }, to })));
    let found = 0;
    for (const { from, to } of ways) {
      const way = cityLanes.laneRoute(from, to);
      if (!way) continue;
      const [first, last] = [way.points[0]!, way.points[way.points.length - 1]!];
      expect([first[0], first[1]]).toEqual([point(from).x, point(from).z]);
      expect(Math.hypot(last[0] - point(to).x, last[1] - point(to).z)).toBeLessThan(cityLanes.JOIN_GAP);
      expect(way.length).toBe(way.points.slice(1).reduce((sum, p, k) => sum + Math.hypot(p[0] - way.points[k]![0], p[1] - way.points[k]![1]), 0));
      expect(way.length).toBeGreaterThanOrEqual(offBox(cityLanes.laneGraph().box(from.route), point(to).x, point(to).z) - cityCalls.NEAR_SLACK);
      found++;
    }
    expect(found).toBeGreaterThan(50);
  });

  it("passes over no patrol near enough: the one whose lane's box lies furthest from a goal it reaches within 400 m answers", () => {
    // Of each beat's start and every node, main's way 400 m long at most (`NEAR_UNIT`) whose beat's box lies furthest off.
    let far: { unit: number; at: LanePoint; goal: LanePoint; off: number } | null = null;
    for (const beat of patrolBeats()) {
      const at = { route: beat.route, s: 0 };
      for (const goal of G.nodes) {
        const off = offBox(cityLanes.laneGraph().box(beat.route), point(goal).x, point(goal).z);
        if (off <= (far?.off ?? 100)) continue;
        const way = LANES_MAIN.laneRoute(at, goal);
        if (way && way.length <= 400) far = { unit: beat.unit, at, goal, off };
      }
    }
    // Further than a filter much tighter than `NEAR_UNIT` would let through (160 m on today's map: the 287 m of
    // Staszica's beat went with it to Kapucyńska, ADR-0114 E5).
    expect(far!.off).toBeGreaterThan(150);
    const { unit, at, goal } = far!;
    const call = { x: point(goal).x, z: point(goal).z };
    const live = [{ id: patrolId(unit), vehicle: at }];
    const got = cityCalls.answerCall(ctxOf(1, CALL_CLOCKS[0]!, live), null, { at: { ...call, y: 0 }, kind: "secure", seconds: 60 }, goal, [unit]);
    expect(got && { unit: got.unit, path: got.path, live: got.live }).toEqual({ ...LANES_MAIN.answer(call, goal, [{ unit, at }]), live: live[0] });
  });

  it("over tiles in no ring (every other of the index), reads the graph as main or names what is not loaded", () => {
    const ids = INDEX.tiles.filter((_, k) => k % 2 === 0).map((t) => t.id);
    const net = new TrafficLayers(INDEX, TABLE, new Map(ids.map((id) => [id, LAYERS.get(id)!] as const)));
    const read = readGraph(net.graph);
    // Nodes in whose edges in come from a node out: the edges into them are an error, never fewer of them.
    expect(read.into).toBeGreaterThan(0);
    expect(read.intoNamed).toBeGreaterThan(read.nodeNamed ?? 0);
    for (const t of INDEX.tiles) if (!net.has(t.id)) net.enter(t.id, LAYERS.get(t.id));
    expect(readGraph(net.graph)).toEqual({ node: G.nodes.length, into: G.nodes.length, along: G.routes.length });
  });

  it("names the edges into a node from a route turning into its own, short of the tile of the edge's start", () => {
    // Routes a (nodes 0, 1) and c (node 3) whole; route b, turning into a (`links`), short of the tile of its node 2 with an edge into 1.
    const row = (id: string, links?: number[]) => ({ id, use: "cars" as const, speed: 10, box: [0, 0, 1, 1] as const, links });
    const edge = (to: number) => [{ to, cost: 1, length: 10, arc: null }];
    const nodes = [{ route: 0, s: 0 }, { route: 0, s: 10 }, undefined, { route: 2, s: 0 }];
    const source = { nodes, out: [edge(1), [], undefined, []], rows: [row("a"), row("b", [0]), row("c")], version: 0 };
    const g = new LaneGraph({ ...source, whole: (i: number) => i !== 1, missing: () => "its tile 9_9 is" });
    expect(g.into(3)).toEqual([]);
    expect(() => g.into(1)).toThrow("route b: its tile 9_9 is not loaded, the edges into node 1 read");
    expect(g.along(0)).toEqual([0, 1]);
    expect(() => g.along(1)).toThrow("route b: its tile 9_9 is not loaded, its nodes read");
  });

  it("breaks a tie of the open list for the lower node id, as main: of two ways as quick, the one through the lower node (v1581)", async () => {
    // Route a to node 0, two links as quick from it to nodes 1 and 2 at one point (one through x 0.5, one through -0.5),
    // and two as quick from those to node 3 on route d: the search pops nodes 1 and 2 at one estimate, the lower first.
    const lane = (id: string, points: Pt[]) => ({ id, street: id, use: "cars" as const, points, length: Math.hypot(points[1]![0] - points[0]![0], points[1]![1] - points[0]![1]), speed: 10, vehicles: 1, stops: [] });
    const routes = [lane("a", [[0, 0], [0, 10]]), lane("b", [[0, 12], [1, 20]]), lane("c", [[0, 12], [-1, 20]]), lane("d", [[0, 24], [0, 40]])];
    const rows = routes.map((r) => ({ ...r, box: [-1, 0, 1, 40] as const }));
    const link = (to: number, side: number, from: Pt, at: Pt): LaneEdge[] => [{ to, cost: 1, length: 2, arc: [from, [side, (from[1] + at[1]) / 2], at] }];
    // The higher node's link first: pushed first, so an open list keeping the order pushed (no tie broken) pops it first.
    const out = [[...link(2, -0.5, [0, 10], [0, 12]), ...link(1, 0.5, [0, 10], [0, 12])], link(3, 0.5, [0, 12], [0, 24]), link(3, -0.5, [0, 12], [0, 24]), []];
    const graph = new LaneGraph({ nodes: [0, 1, 2, 3].map((route) => ({ route, s: 0 })), out, rows, whole: () => true, missing: () => "", version: 0 });
    setTrafficSource({ net: { routes, rows, whole: () => true, districts: routes.map(() => null), loops: routes.map(() => false), graph, tilesNear: () => [] } });
    vi.resetModules();
    const lanes = (await import("../src/world/police-lanes")) as Lanes;
    const way = lanes.laneRoute({ route: 0, s: 0 }, { route: 3, s: 5 })!;
    expect(way.points).toEqual([[0, 0], [0, 10], [0.5, 11], [0, 12], [0.5, 18], [0, 24], [0, 29]]);
    expect(lanes.laneRoute({ route: 0, s: 0 }, { route: 3, s: 5 }, 0)!.points).toEqual(way.points);
  });

  it.each([
    ["the start", START],
    ["the quay", NABRZEZE],
    ["east of the quay", QUAY],
  ])("over the traffic's ring round %s, reads the graph and searches it as main, or names what is not loaded", async (_name, at) => {
    const content = mapTilesWithin(INDEX, at.x, at.z, MAP_TILE_DRAW_RADIUS);
    const ids = new TrafficRing(INDEX, TABLE).traffic(at.x, at.z, content, () => false, 0);
    const net = new TrafficLayers(INDEX, TABLE, new Map(ids.map((id) => [id, LAYERS.get(id)!] as const)));
    setTrafficSource({ net });
    vi.resetModules();
    const lanes = (await import("../src/world/police-lanes")) as Lanes;
    const calls = await loadCalls();
    const g: LaneGraph = lanes.laneGraph();
    expect(g).toBe(net.graph);
    const read = readGraph(g);
    expect(read.node).toBeGreaterThan(100);
    expect(read.nodeNamed).toBeGreaterThan(100);
    const counts = compare(lanes, calls, at, 16);
    // Near the point, where the player is and the calls come, every search answers as main: the ring holds what they read.
    expect(counts).toMatchObject({ routes: 256, routesNamed: 0, back: 16, backNamed: 0, calls: 24, callsNamed: 0 });
    // From the beats far off, some ways cross tiles not in: an error naming one, as the graph's reads above.
    expect(counts.far! + counts.farNamed!).toBe(4 * patrolBeats().length);
    expect(counts.farNamed).toBeGreaterThan(0);
    // The rest of the tiles come in: the same graph, read again, is the city's whole.
    for (const t of INDEX.tiles) if (!net.has(t.id)) net.enter(t.id, LAYERS.get(t.id));
    expect(readGraph(g)).toEqual({ node: G.nodes.length, into: G.nodes.length, along: G.routes.length });
  });
});


/*
 * The call's ring (ADR-0115 B3c6d2, k1581 D1–D5): the A* of a call is cut by cost (`nearCost`), never by length, and
 * answers as uncut; the traffic's ring holds every route a call near the player reads (`searchRoutes`, `unitRoutes`),
 * from the table alone. Over the whole city, behind spies noting each route read (its points, its nodes, the edges into
 * one of them), a call at every point of the grid reads only routes of the ring round it; over the city short of one tile
 * a call reads, it throws naming it, never answers otherwise (D3).
 */

const RING = new TrafficRing(INDEX, TABLE);
const GEOMETRY = new Set<PropertyKey>(["points", "stops", "turns", "arcs"]);
/** For each route, the routes with an edge into one of its nodes: itself and those turning into it (`LaneGraph.into`). */
const INTO = RING.rows.map((_, j) => [j, ...RING.rows.flatMap((r, i) => (r.links?.includes(j) ? [i] : []))]);
const HALF = bodySpec("tessen-hover").half.x;
const CALL_AT = (x: number, z: number) => ({ at: { x, y: 0, z }, kind: "secure" as const, seconds: 60 });
const end = (p: LanePath) => ({ x: p.points[p.points.length - 1]![0], z: p.points[p.points.length - 1]![1] });
/**
 * Main's way back (`wayBack` at 271b1d5a): from the lanes by where the unit stands that run its way, uncut; the lane its
 * goal lies ahead on first, as `wayFrom` orders them since G-1429 (variant D, user's decision 18.12).
 */
const mainWayBack = (lanes: Lanes, unit: number, path: LanePath, here: { x: number; z: number }): LanePath | null => {
  const route = patrolBeats()[unit]!.route;
  const to = { route, s: projectOn(TRAFFIC_ROUTES[route]!.points, here.x, here.z).s };
  const facing = poseOn(path, path.length);
  const near = lanes.lanePointsNear(here.x, here.z, 6);
  const ahead = (o: { route: number; s: number }): boolean => o.route === to.route && o.s <= to.s;
  for (const from of [...near.filter(ahead), ...near.filter((o) => !ahead(o))]) {
    const r = TRAFFIC_ROUTES[from.route]!;
    const [a, b] = [pointAt(r.points, from.s), pointAt(r.points, Math.min(r.length, from.s + 1))];
    if ((b.x - a.x) * facing.tx + (b.z - a.z) * facing.tz <= 0) continue;
    const way = LANES_MAIN.laneRoute({ route: from.route, s: from.s }, to);
    if (way) return way;
  }
  return null;
};
/** Half the span of the A*'s ellipse round a goal (m): no node it expands lies further from it (`searchRoutes`, k1581 D1). */
const SPAN = (nearCost(speedsOf(RING.rows).least) * speedsOf(RING.rows).top + NEAR_UNIT + CUT_SLACK) / 2;
/** How far (x, z) lies from a box's farthest corner. */
const farCorner = (b: readonly [number, number, number, number], x: number, z: number): number => Math.hypot(Math.max(x - b[0], b[2] - x), Math.max(z - b[1], b[3] - z));

/** The grid of W4 (every 64 m over the map's chunks, `traffic-layers.test.ts`) where a lane lies within a call's reach. */
const callPoints = (): [number, number][] => {
  const all = INDEX.tiles.flatMap((t) => t.chunks.map((c) => c.bounds));
  const out: [number, number][] = [];
  for (let x = Math.floor(Math.min(...all.map((b) => b.minX)) / 64) * 64; x <= Math.max(...all.map((b) => b.maxX)); x += MAP_TILE_SIZE / 4)
    for (let z = Math.floor(Math.min(...all.map((b) => b.minZ)) / 64) * 64; z <= Math.max(...all.map((b) => b.maxZ)); z += MAP_TILE_SIZE / 4)
      if (all.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ)) out.push([x, z]);
  return out;
};

/** The whole city's net behind spies: each route whose geometry, nodes or edges a search reads, noted in `read`. */
const spiedNet = (net: TrafficLayers, read: Set<number>) => {
  const routes = net.routes.map((r, i) => new Proxy(r, { get: (t, k, rc) => (GEOMETRY.has(k) && read.add(i), Reflect.get(t, k, rc) as unknown) }));
  const graph = new Proxy(net.graph, {
    get: (t, k) => {
      if (k === "node" || k === "out") return (n: number) => (read.add(G.nodes[n]!.route), k === "node" ? t.node(n) : t.out(n));
      if (k === "along") return (r: number) => (read.add(r), t.along(r));
      if (k === "into") return (n: number) => (INTO[G.nodes[n]!.route]!.forEach((j) => read.add(j)), t.into(n));
      const own = Reflect.get(t, k, t) as unknown;
      return typeof own === "function" ? (own as (...a: unknown[]) => unknown).bind(t) : own;
    },
  });
  return { routes, rows: net.rows, whole: () => true, districts: net.districts, loops: net.loops, graph, tilesNear: (x: number, z: number, r: number) => net.tilesNear(x, z, r) };
};

describe("the call's ring (ADR-0115 B3c6d2)", () => {
  it("cuts the A* by cost, never by length: of a quick way past `NEAR_UNIT` and a slow short one, the quick one, as uncut (k1581 D2)", async () => {
    // From route a's fork to d: round along the fast lane (14 m/s, 420 m) or the slow lane straight (4 m/s, 300 m).
    const lane = (id: string, points: Pt[], speed: number) => ({ id, street: id, use: "cars" as const, points, length: points.slice(1).reduce((s, p, k) => s + Math.hypot(p[0] - points[k]![0], p[1] - points[k]![1]), 0), speed, vehicles: 1, stops: [] });
    const routes = [lane("a", [[0, 0], [0, 10]], 14), lane("fast", [[0, 10], [200, 60], [0, 310]], 14), lane("slow", [[0, 10], [0, 310]], 4), lane("d", [[0, 310], [0, 350]], 14)];
    const rows = routes.map((r) => ({ ...r, box: [0, 0, 200, 350] as const }));
    const by = (to: number, r: (typeof routes)[number]): LaneEdge => ({ to, cost: r.length / r.speed, length: r.length, arc: r.points });
    const out = [[by(1, routes[0]!)], [by(2, routes[1]!), by(2, routes[2]!)], [by(3, routes[3]!)], []];
    const nodes = [{ route: 0, s: 0 }, { route: 0, s: 10 }, { route: 3, s: 0 }, { route: 3, s: 40 }];
    const graph = new LaneGraph({ nodes, out, rows, whole: () => true, missing: () => "", version: 0 });
    setTrafficSource({ net: { routes, rows, whole: () => true, districts: routes.map(() => null), loops: routes.map(() => false), graph, tilesNear: () => [] } });
    vi.resetModules();
    const lanes = (await import("../src/world/police-lanes")) as Lanes;
    const [from, to] = [{ route: 0, s: 0 }, { route: 3, s: 5 }];
    const most = nearCost(graph.least);
    const way = lanes.laneRoute(from, to, 1, most)!;
    // The quick way, longer than `NEAR_UNIT`, as uncut: no patrol answers by it, as on main; a cut by length would find the slow one.
    expect(way).toEqual(lanes.laneRoute(from, to));
    expect(way.length).toBeGreaterThan(NEAR_UNIT);
    // A way dearer than the cut: none.
    expect(lanes.laneRoute(from, to, 1, way.cost - 1e-9)).toBeNull();
  });

  it("holds the heuristic consistent and the cut sound: no edge's nodes lie further apart than its length nor its cost at the fastest speed, nor costs more than its length at the slowest (k1581 D2)", () => {
    const g = cityLanes.laneGraph();
    expect([g.top, g.least]).toEqual([speedsOf(RING.rows).top, speedsOf(RING.rows).least]);
    const bad: string[] = [];
    G.out.forEach((es, n) =>
      es.forEach((e) => {
        const [a, b] = [point(G.nodes[n]!), point(G.nodes[e.to]!)];
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d > e.length + EDGE_SLACK || e.cost * g.top < d - EDGE_SLACK || e.cost * g.least > e.length * (1 + 1e-12)) bad.push(`${n} > ${e.to}`);
      }),
    );
    expect(bad).toEqual([]);
  });

  it("reads only the routes of the ring round her, `CALL_REACH` off a call at every point of the grid: each near patrol's A*, the search back, the choice of a unit and each unit's way back and beat on (k1581 D1, D2, D4, D5; k1608 W1c)", async () => {
    const read = new Set<number>();
    setTrafficSource({ net: spiedNet(new TrafficLayers(INDEX, TABLE, LAYERS), read) });
    vi.resetModules();
    const lanes = (await import("../src/world/police-lanes")) as Lanes;
    const calls = await loadCalls();
    const patrol = (await import("../src/world/police-patrol")) as typeof Patrol;
    const beats = patrol.patrolBeats();
    expect(RING.beats).toEqual(beats);
    const taken = (): Set<number> => {
      const out = new Set(read);
      read.clear();
      return out;
    };
    const outside: string[] = [];
    const counts = { calls: 0, patrols: 0, longer: 0, comingIn: 0, backs: 0, main: 0 };
    const least = cityLanes.laneGraph().least;
    callPoints().forEach(([x, z], k) => {
      const near = lanes.nearestLanePoint(x, z);
      if (!near || near.d > CALL_REACH) return;
      const [seed, clock] = [SEEDS[k % 3]!, CLOCKS[k % 3]!];
      const goal = { route: near.route, s: near.s };
      // She stands `CALL_REACH` off the call, the way turned by the point (k1608 W1c): the ring is hers, not the call's.
      const [px, pz] = [x + CALL_REACH * Math.cos((k * Math.PI) / 4 + 0.3), z + CALL_REACH * Math.sin((k * Math.PI) / 4 + 0.3)];
      // Route by route (the ring holds their tiles): what each search reads, of those the ring names.
      const search = searchRoutes(RING.rows, px, pz, 0, () => false);
      const both = new Set([...search, ...unitRoutes(RING.rows, beats, px, pz, 0, () => false)]);
      // The ring the loader asks for (`wanted`, used by `toEnter` and `openMapTiles(at)`) holds every tile of those routes (v1608).
      const wanted = new Set(RING.wanted(px, pz, []));
      for (const t of RING.tilesOf(both)) if (!wanted.has(t)) outside.push(`wanted at ${x},${z}: ${t}`);
      // The bounds by their formulas round the call (k1608 W1c), whatever the searches happen to read: every route of the
      // A*'s ellipse round the goal (and those it turns into), and every beat whose box lies within the farthest corner of
      // the nearest one a unit may come from, two out on calls and those she may see passed over, are in her ring.
      const g = point(goal);
      RING.rows.forEach((r, i) => {
        if (drivable(r) && offBox(r.box, g.x, g.z) <= SPAN) for (const j of [i, ...(r.links ?? [])]) if (!search.has(j)) outside.push(`the A*'s ellipse round the goal of ${x},${z}: ${RING.rows[j]!.id}`);
      });
      const seen = beats.filter((b) => offBox(RING.rows[b.route]!.box, px, pz) <= TRAFFIC_RANGE.high.radius * SEEN_SHARE).length;
      const corners = beats.map((b) => farCorner(RING.rows[b.route]!.box, x, z)).sort((a, b) => a - b);
      const nearest = corners[Math.min(MAX_UNITS - 1 + seen, corners.length - 1)]!;
      for (const b of beats) if (offBox(RING.rows[b.route]!.box, x, z) <= nearest && !both.has(b.route)) outside.push(`a beat a unit may come from to ${x},${z}: ${RING.rows[b.route]!.id}`);
      const check = (what: string, routes: Set<number>) => {
        for (const r of taken()) if (!routes.has(r)) outside.push(`${what} at ${x},${z}: ${RING.rows[r]!.id}`);
      };
      read.clear();
      // Each patrol the filters let through: its A* cut by cost answers as uncut where that is `NEAR_UNIT` long at most.
      const answered: { unit: number; path: LanePath }[] = [];
      for (const b of beats) {
        const at = patrol.patrolOn(seed, b.unit, clock);
        if (offBox(RING.rows[b.route]!.box, point(goal).x, point(goal).z) > NEAR_UNIT + calls.NEAR_SLACK || off(at, point(goal)) > NEAR_UNIT + calls.NEAR_SLACK) continue;
        const way = lanes.laneRoute(at, goal, 1, nearCost(least));
        check("a patrol's A*", search);
        const uncut = LANES_MAIN.laneRoute(at, goal);
        counts.patrols++;
        if (uncut && uncut.length <= NEAR_UNIT) expect(way).toEqual(uncut);
        else counts.longer++;
        if (uncut) expect(uncut.cost * least).toBeLessThanOrEqual(uncut.length + CUT_SLACK);
        if (way && way.length <= NEAR_UNIT) answered.push({ unit: b.unit, path: way });
      }
      // The call with every patrol free, with none (one coming in, the search back), and with the two nearest out on calls
      // and every one she might see within `SEEN_SHARE` of the patrols' radius passed over (`watched`, as if not free).
      const answer = calls.answerCall(ctxOf(seed, clock), null, CALL_AT(x, z), goal, beats.map((b) => b.unit));
      check("the choice of a unit", both);
      calls.answerCall(ctxOf(seed, clock), null, CALL_AT(x, z), goal, []);
      check("the search back", search);
      const byNear = [...beats].sort((a, b) => offBox(RING.rows[a.route]!.box, x, z) - offBox(RING.rows[b.route]!.box, x, z));
      const unseen = byNear.slice(MAX_UNITS - 1).filter((b) => offBox(RING.rows[b.route]!.box, px, pz) > TRAFFIC_RANGE.high.radius * SEEN_SHARE);
      const far = calls.answerCall(ctxOf(seed, clock), null, CALL_AT(x, z), goal, unseen.map((b) => b.unit));
      check("the choice of a unit further off", both);
      counts.calls++;
      if (answer && !answered.some((a) => a.unit === answer.unit)) counts.comingIn++;
      // Each unit's way back from where it stops by the kerb (`pullOver`), and on along its beat from its end (`next`).
      for (const a of [...answered, ...[answer, far].flatMap((u) => (u ? [u] : []))]) {
        const path = pullOver(a.path, HALF);
        read.clear();
        const back = calls.wayBack({ unit: a.unit, path }, end(path));
        if (back) calls.beatOn({ unit: a.unit }, end(back));
        check("a way back and the beat on", both);
        if (back) counts.backs++;
        // Cut at `backCost` (k1608 W2): the way main finds uncut, under the cut's cost.
        const want = mainWayBack(lanes, a.unit, path, end(path));
        expect(back).toEqual(want);
        if (want) expect(want.cost).toBeLessThanOrEqual(backCost(least));
      }
      // Main's choice, at every fourth point (main searches every patrol uncut).
      if (k % 4 === 0) {
        counts.main++;
        const want = LANES_MAIN.answer({ x, z }, goal, beats.map((b) => ({ unit: b.unit, at: patrol.patrolOn(seed, b.unit, clock) })));
        expect(answer && { unit: answer.unit, path: answer.path }).toEqual(want);
      }
    });
    expect(outside.slice(0, 5)).toEqual([]);
    // Calls answered near and by a unit coming in, ways past `NEAR_UNIT` cut, ways back: today 209, 111, 285 and 119.
    expect(counts.calls).toBeGreaterThan(150);
    expect([counts.comingIn, counts.longer, counts.backs, counts.main].every((n) => n > 30)).toBe(true);
    expect(counts.patrols - counts.longer).toBeGreaterThan(30);
  });

  it("holds in her ring the goal of a call `CALL_REACH` off her and the beats a unit may come from to it, by the bounds' formulas (k1608 W1c)", () => {
    // She at the origin, the call 80 m east of her. The nearest lane to the call (the goal's, route 1) lies 79 m further
    // east, past the far corner of the lane nearest her (route 0, 1.6 m), so the goal is `2 · CALL_REACH` and that corner off her.
    const row = (box: readonly [number, number, number, number]) => ({ use: "cars" as const, speed: 10, box });
    const rows = [row([-1.5, -0.5, -0.5, 0.5]), row([159, 0, 160, 1]), row([858, 0, 859, 1]), row([-301, 0, -300, 1]), row([-303, 0, -302, 1]), row([-305, 0, -304, 1]), row([463, 0, 464, 1])];
    const call = { x: CALL_REACH, z: 0 };
    expect(offBox(rows[1]!.box, call.x, call.z)).toBeLessThan(offBox(rows[0]!.box, call.x, call.z));
    // Route 2 lies within the A*'s ellipse round the goal: in the ring round her, though past that corner and the span.
    const { top, least } = speedsOf(rows);
    const span = (nearCost(least) * top + NEAR_UNIT + CUT_SLACK) / 2;
    expect(offBox(rows[2]!.box, 159, 0)).toBeLessThanOrEqual(span);
    expect(offBox(rows[2]!.box, 0, 0)).toBeGreaterThan(farCorner(rows[0]!.box, 0, 0) + span);
    expect(searchRoutes(rows, 0, 0, 0, () => false).has(2)).toBe(true);
    // Beats on routes 3-6, none she may see: with two units out, one comes from a beat within the third nearest far corner
    // of the call, route 6 among them (the nearest to the call), though past the third nearest far corner of her.
    const beats = [3, 4, 5, 6].map((route, unit) => ({ unit, route, district: CITY_DISTRICT_IDS[0]! }));
    const third = (x: number, z: number) => beats.map((b) => farCorner(rows[b.route]!.box, x, z)).sort((a, b) => a - b)[MAX_UNITS - 1]!;
    expect(offBox(rows[6]!.box, call.x, call.z)).toBeLessThanOrEqual(third(call.x, call.z));
    expect(offBox(rows[6]!.box, 0, 0)).toBeGreaterThan(third(0, 0));
    expect(unitRoutes(rows, beats, 0, 0, 0, () => false).has(6)).toBe(true);
  });

  it("holds the dearest way to each beat from anywhere its unit comes to under the way back's cut (k1608 W2)", () => {
    // Backwards from each point of a beat a way may end at (each node of it, reached from the nodes before; its end): the
    // dearest way there from any lane's point its unit may answer a call at (`unitRoutes` holds its beat there: the user's
    // decision of 19.12, the city grown past the cut from end to end with Chopina), an edge short of a node at most.
    const least = cityLanes.laneGraph().least;
    const beats = patrolBeats();
    const comes = G.nodes.map((p) => {
      const at = pointAt(TRAFFIC_ROUTES[p.route]!.points, p.s);
      return unitRoutes(RING.rows, beats, at.x, at.z, 0, () => false);
    });
    let dearest = 0;
    for (const b of beats) {
      const own = G.nodes.flatMap((p, n) => (p.route === b.route ? [n] : []));
      const r = TRAFFIC_ROUTES[b.route]!;
      for (const s of [...own.map((n) => G.nodes[n]!.s), r.length]) {
        const dist = new Float64Array(G.nodes.length).fill(Infinity);
        for (const n of own) if (G.nodes[n]!.s < s || (s === r.length && G.nodes[n]!.s <= s)) dist[n] = (s - G.nodes[n]!.s) / r.speed;
        const todo = new Set(own.filter((n) => Number.isFinite(dist[n]!)));
        while (todo.size > 0) {
          const n = [...todo].reduce((p, q) => (dist[q]! < dist[p]! ? q : p));
          todo.delete(n);
          for (const e of G.into[n]!) {
            if (dist[n]! + e.cost >= dist[e.to]!) continue;
            dist[e.to] = dist[n]! + e.cost;
            todo.add(e.to);
          }
        }
        G.out.forEach((es, n) => comes[n]!.has(b.route) && es.forEach((e) => Number.isFinite(dist[e.to]!) && (dearest = Math.max(dearest, e.cost + dist[e.to]!))));
      }
    }
    // 249 s on the map of 11.12 (994 m at the slowest speed), under `WAY_BACK` with a fifth to spare; 295 s with Niecała
    // (G-1429: from Podzamcze to Szewska, Al. Solidarności driven west turning into Wodopojna across the median).
    expect(dearest).toBeLessThanOrEqual(backCost(least));
    expect(dearest * least).toBeGreaterThan(WAY_BACK / 2);
  });

  it("cuts the way back by cost: from a lane with no way to its beat it reads the ellipse round the two, never the routes it reaches past it (k1608 W2)", async () => {
    // The beat (route 0) apart; route 1 by where the unit stands runs on into a long street (2) and on into another (3).
    const lane = (id: string, points: Pt[]) => ({ id, street: id, use: "cars" as const, points, length: Math.hypot(points[1]![0] - points[0]![0], points[1]![1] - points[0]![1]), speed: 10, vehicles: 1, stops: [] });
    const routes = [lane("beat", [[50, 0], [50, 200]]), lane("by", [[0, -5], [0, 10]]), lane("on", [[0, 10], [0, 3000]]), lane("far", [[0, 3000], [0, 6000]])];
    const rows = routes.map((r) => ({ ...r, box: [Math.min(r.points[0]![0], r.points[1]![0]), Math.min(r.points[0]![1], r.points[1]![1]), Math.max(r.points[0]![0], r.points[1]![0]), Math.max(r.points[0]![1], r.points[1]![1])] as const }));
    const along = (to: number, r: (typeof routes)[number]): LaneEdge => ({ to, cost: r.length / r.speed, length: r.length, arc: null });
    const jump = (to: number): LaneEdge => ({ to, cost: 0, length: 0, arc: null });
    const nodes = [0, 0, 1, 1, 2, 2, 3, 3].map((route, k) => ({ route, s: k % 2 === 0 ? 0 : routes[route]!.length }));
    const out = [[along(1, routes[0]!)], [], [along(3, routes[1]!)], [jump(4)], [along(5, routes[2]!)], [jump(6)], [along(7, routes[3]!)], []];
    const graph = new LaneGraph({ nodes, out, rows, whole: () => true, missing: () => "", version: 0 });
    const read = new Set<number>();
    const spied = routes.map((r, i) => new Proxy(r, { get: (t, k, rc) => (GEOMETRY.has(k) && read.add(i), Reflect.get(t, k, rc) as unknown) }));
    const g = new Proxy(graph, {
      get: (t, k) => {
        if (k === "node") return (n: number) => (read.add(nodes[n]!.route), t.node(n));
        const own = Reflect.get(t, k, t) as unknown;
        return typeof own === "function" ? (own as (...a: unknown[]) => unknown).bind(t) : own;
      },
    });
    setTrafficSource({ net: { routes: spied, rows, whole: () => true, districts: ["kanal", null, null, null], loops: [false, false, false, false], graph: g, tilesNear: () => [] } });
    vi.resetModules();
    const calls = await loadCalls();
    expect((await import("../src/world/police-patrol")).patrolBeats().map((b) => b.route)).toEqual([0]);
    const path = cityLanes.lanePath([[0, -10], [0, 0]], [10, 10]);
    read.clear();
    expect(calls.wayBack({ unit: 0, path }, { x: 0, z: 0 })).toBeNull();
    // The street on reaches past the ellipse (its end 3000 m on, the beat's point 3000 m from it: f 600 s past the cut's 300 s).
    expect(backCost(graph.least)).toBeLessThan(600);
    expect([...read].sort()).toEqual([0, 1, 2]);
  });

  it("names the tile a call reads when the city is short of it, never answers otherwise (k1581 D3)", async () => {
    // What a call by the start reads over the whole city, with every patrol free.
    const read = new Set<number>();
    setTrafficSource({ net: spiedNet(new TrafficLayers(INDEX, TABLE, LAYERS), read) });
    vi.resetModules();
    const spied = await loadCalls();
    const near = cityLanes.nearestLanePoint(START.x, START.z)!;
    const goal = { route: near.route, s: near.s };
    const free = patrolBeats().map((b) => b.unit);
    read.clear();
    const want = spied.answerCall(ctxOf(1, CALL_CLOCKS[0]!), null, CALL_AT(START.x, START.z), goal, free);
    const tiles = [...RING.tilesOf(read)];
    expect(want).not.toBeNull();
    expect(tiles.length).toBeGreaterThan(1);
    // Short of each of those tiles in turn: an error naming what is not loaded, never another answer nor none.
    for (const t of tiles) {
      setTrafficSource({ net: new TrafficLayers(INDEX, TABLE, new Map([...LAYERS].filter(([id]) => id !== t))) });
      vi.resetModules();
      const calls = await loadCalls();
      expect(() => calls.answerCall(ctxOf(1, CALL_CLOCKS[0]!), null, CALL_AT(START.x, START.z), goal, free), t).toThrow(NOT_LOADED);
    }
  });
});
