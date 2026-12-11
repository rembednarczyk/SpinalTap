import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { MAP_TILE_DRAW_RADIUS, MAP_TRAFFIC_ROUTES_FILE, mapTilesWithin } from "@seki/core";
import type * as Patrol from "../src/world/police-patrol";
import { patrolAt, patrolBeats, patrolId, patrolOn } from "../src/world/police-patrol";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { TrafficLayers, TrafficRing } from "../src/content/lublin/traffic-layers";
import type * as Traffic from "../src/content/traffic";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { trafficRoutes } from "../src/content/traffic-net";
import { routeDistrict, routeLoops } from "../src/content/traffic-rows";
import { type LaneEdge, LaneGraph, type LanePoint, offBox } from "../src/content/lane-graph";
import type { Pt } from "../src/content/lublin/road-chains";
import * as cityLanes from "../src/world/police-lanes";
import * as cityCalls from "../src/systems/police-call-system";
import type { SimContext } from "../src/world/context";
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
    const ids = new TrafficRing(INDEX, TABLE).wanted(QUAY.x, QUAY.z, registry.tilesIn());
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
type Calls = typeof cityCalls;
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
        if (off <= (far?.off ?? 200)) continue;
        const way = LANES_MAIN.laneRoute(at, goal);
        if (way && way.length <= 400) far = { unit: beat.unit, at, goal, off };
      }
    }
    // Further than a filter much tighter than `NEAR_UNIT` would let through (287 m on today's map).
    expect(far!.off).toBeGreaterThan(250);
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
    const ids = new TrafficRing(INDEX, TABLE).wanted(at.x, at.z, content);
    const net = new TrafficLayers(INDEX, TABLE, new Map(ids.map((id) => [id, LAYERS.get(id)!] as const)));
    setTrafficSource({ net });
    vi.resetModules();
    const lanes = (await import("../src/world/police-lanes")) as Lanes;
    const calls = (await import("../src/systems/police-call-system")) as Calls;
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
