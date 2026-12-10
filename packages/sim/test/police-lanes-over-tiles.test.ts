import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MAP_TILE_DRAW_RADIUS, MAP_TRAFFIC_ROUTES_FILE, mapTilesWithin } from "@seki/core";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { TrafficLayers, TrafficRing } from "../src/content/lublin/traffic-layers";
import { LaneGraph, type LanePoint, offBox } from "../src/content/lane-graph";
import * as cityLanes from "../src/world/police-lanes";
import * as cityCalls from "../src/systems/police-call-system";
import type { SimContext } from "../src/world/context";
import { patrolBeats, patrolId, patrolOn } from "../src/world/police-patrol";
import { type MainGraph, mainGraph, mainSearches } from "./fixtures/police-lanes-main";
import { INDEX, NABRZEZE, QUAY, START, load, read } from "./fixtures/tile-registry";

/*
 * The patrol cars' graph and searches over the map tiles (ADR-0115 B3c6b): the graph is the tiles' nodes and edges
 * (`LANE_GRAPH`), each read the whole city's or an error naming what is not loaded, and the searches (A*, the search
 * back, the nearest lane, the choice of a unit) read only through it and through whole routes. Over the whole city they
 * answer as main did over the graph made from the routes (`fixtures/police-lanes-main.ts`); over the traffic's ring round
 * a point each answers as main or throws naming a tile, a node or a route not loaded, never another answer.
 */

const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const LAYERS = new Map(INDEX.tiles.map((t) => [t.id, load(t.id, "traffic")] as const));
const SOURCE = trafficSource();
const NOT_LOADED = /^(route .*: its tiles .* are not loaded, .* read|node \d+ of the patrol cars' graph: its tile is not loaded)$/;
const SEEDS = [1, 20_771];
const CLOCKS = [{ seconds: 9.5 * 3600 }, { seconds: 23 * 3600 + 1234.5 }];

let G: MainGraph;
let MAIN: ReturnType<typeof mainSearches>;
beforeAll(() => {
  G = mainGraph(TRAFFIC_ROUTES);
  MAIN = mainSearches(TRAFFIC_ROUTES, G);
});
afterAll(() => {
  setTrafficSource(SOURCE);
  vi.resetModules();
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
  for (const a of points) for (const b of points) tally(counts, "routes", asMain(() => lanes.laneRoute(a, b), () => MAIN.laneRoute(a, b)));
  for (const b of points) tally(counts, "back", asMain(() => lanes.startsToward(b, 120, 260), () => MAIN.startsToward(b, 120, 260)));
  // From every beat, wherever it lies, to the nodes near the point: far off over part of the tiles, an error naming what is not loaded.
  for (const beat of patrolBeats()) for (const b of points.slice(0, 4)) tally(counts, "far", asMain(() => lanes.laneRoute({ route: beat.route, s: 10 }, b), () => MAIN.laneRoute({ route: beat.route, s: 10 }, b)));
  const free = patrolBeats().map((b) => b.unit);
  for (let k = 0; k < 6; k++) {
    const call = { x: at.x + 40 * Math.cos(k * 1.1), z: at.z + 40 * Math.sin(k * 1.1) };
    // The nearest lane and those within reach of the call: read from the routes near it, always loaded round the player.
    expect(lanes.nearestLanePoint(call.x, call.z)).toEqual(MAIN.nearestLanePoint(call.x, call.z));
    expect(lanes.lanePointsNear(call.x, call.z, 6)).toEqual(MAIN.lanePointsNear(call.x, call.z, 6));
    expect(lanes.lanePointsNear(call.x, call.z, 80)).toEqual(MAIN.lanePointsNear(call.x, call.z, 80));
    const goal = MAIN.nearestLanePoint(call.x, call.z)!;
    for (const seed of SEEDS)
      for (const clock of CLOCKS) {
        const got = () => {
          const a = calls.answerCall(ctxOf(seed, clock), null, { at: { ...call, y: 0 }, kind: "secure", seconds: 60 }, goal, free);
          return a && { unit: a.unit, path: a.path };
        };
        tally(counts, "calls", asMain(got, () => MAIN.answer(call, { route: goal.route, s: goal.s }, free.map((unit) => ({ unit, at: patrolOn(seed, unit, clock) })))));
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
    // The jumps of the edges of no length (a lane's end on into its `then`, round a ring) under what `nearestPatrol` allows for.
    let jumps = 0;
    G.out.forEach((es, n) => es.forEach((e) => e.length === 0 && !e.arc && (jumps += Math.hypot(point(G.nodes[n]!).x - point(G.nodes[e.to]!).x, point(G.nodes[n]!).z - point(G.nodes[e.to]!).z))));
    expect(jumps).toBeLessThan(cityCalls.NEAR_JUMPS / 2);
  });

  it("passes over no patrol near enough: the one whose lane's box lies furthest from a goal it reaches within 400 m answers", () => {
    // Of each beat's start and every node, main's way 400 m long at most (`NEAR_UNIT`) whose beat's box lies furthest off.
    let far: { unit: number; at: LanePoint; goal: LanePoint; off: number } | null = null;
    for (const beat of patrolBeats()) {
      const at = { route: beat.route, s: 0 };
      for (const goal of G.nodes) {
        const off = offBox(cityLanes.laneGraph().box(beat.route), point(goal).x, point(goal).z);
        if (off <= (far?.off ?? 200)) continue;
        const way = MAIN.laneRoute(at, goal);
        if (way && way.length <= 400) far = { unit: beat.unit, at, goal, off };
      }
    }
    // Further than a filter much tighter than `NEAR_UNIT` would let through (287 m on today's map).
    expect(far!.off).toBeGreaterThan(250);
    const { unit, at, goal } = far!;
    const call = { x: point(goal).x, z: point(goal).z };
    const live = [{ id: patrolId(unit), vehicle: at }];
    const got = cityCalls.answerCall(ctxOf(1, CLOCKS[0]!, live), null, { at: { ...call, y: 0 }, kind: "secure", seconds: 60 }, goal, [unit]);
    expect(got && { unit: got.unit, path: got.path, live: got.live }).toEqual({ ...MAIN.answer(call, goal, [{ unit, at }]), live: live[0] });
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
