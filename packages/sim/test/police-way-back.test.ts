import { afterEach, describe, expect, it, vi } from "vitest";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { routeLoops } from "../src/content/traffic-rows";
import { type LaneEdge, LaneGraph } from "../src/content/lane-graph";
import { makeLaneGraph } from "../src/content/lane-graph-make";
import { clearOfParked } from "../src/content/parked-cars";
import type { Pt } from "../src/content/lublin/road-chains";
import * as cityLanes from "../src/world/police-lanes";
import type * as Calls from "../src/systems/police-dispatch";
import { patrolBeats } from "../src/world/police-patrol";

/*
 * Causes of a unit with no way back to its beat (G-1429, k1608 W2): a beat's point no way reaches (Plac Zamkowy's start,
 * a turn round at a dead end with no link into it), and a lane beside the unit with no way to the beat tried before the
 * beat's own lane it stands on. Either makes the way back's search read the whole ellipse of its cut.
 */

const SOURCE = trafficSource();
afterEach(() => {
  setTrafficSource(SOURCE);
  vi.resetModules();
});

describe("the way back to a unit's beat (G-1429)", () => {
  it("reaches the start of every beat driven round and round: a turn round at a dead end goes on from its end into its start", () => {
    const g = makeLaneGraph(TRAFFIC_ROUTES, clearOfParked);
    const into = new Set(g.out.flatMap((es) => es.map((e) => e.to)));
    const loops = patrolBeats().filter((b) => routeLoops(TRAFFIC_ROUTES[b.route]!));
    const shut = loops.flatMap((b) => (into.has(g.nodes.findIndex((n) => n.route === b.route && n.s === 0)) ? [] : [TRAFFIC_ROUTES[b.route]!.id]));
    // Plac Zamkowy's by the castle had no link into its start (G-1429).
    expect(loops.some((b) => TRAFFIC_ROUTES[b.route]!.street === "Plac Zamkowy")).toBe(true);
    expect(shut).toEqual([]);
  });

  it("sets off along the beat's own lane it stands by first, never searching from a nearer lane with no way to it", async () => {
    // The beat (route 0) 3 m off where the unit stands; route 1 under it runs on into a long street (2) and another (3), never to the beat.
    const lane = (id: string, points: Pt[]) => ({ id, street: id, use: "cars" as const, points, length: Math.hypot(points[1]![0] - points[0]![0], points[1]![1] - points[0]![1]), speed: 10, vehicles: 1, stops: [] });
    const routes = [lane("beat", [[3, -100], [3, 200]]), lane("by", [[0, -5], [0, 10]]), lane("on", [[0, 10], [0, 3000]]), lane("far", [[0, 3000], [0, 6000]])];
    const rows = routes.map((r) => ({ ...r, box: [Math.min(r.points[0]![0], r.points[1]![0]), Math.min(r.points[0]![1], r.points[1]![1]), Math.max(r.points[0]![0], r.points[1]![0]), Math.max(r.points[0]![1], r.points[1]![1])] as const }));
    const along = (to: number, r: (typeof routes)[number]): LaneEdge => ({ to, cost: r.length / r.speed, length: r.length, arc: null });
    const jump = (to: number): LaneEdge => ({ to, cost: 0, length: 0, arc: null });
    const nodes = [0, 0, 1, 1, 2, 2, 3, 3].map((route, k) => ({ route, s: k % 2 === 0 ? 0 : routes[route]!.length }));
    const out = [[along(1, routes[0]!)], [], [along(3, routes[1]!)], [jump(4)], [along(5, routes[2]!)], [jump(6)], [along(7, routes[3]!)], []];
    const graph = new LaneGraph({ nodes, out, rows, whole: () => true, missing: () => "", version: 0 });
    const read = new Set<number>();
    const g = new Proxy(graph, {
      get: (t, k) => {
        if (k === "node") return (n: number) => (read.add(nodes[n]!.route), t.node(n));
        const own = Reflect.get(t, k, t) as unknown;
        return typeof own === "function" ? (own as (...a: unknown[]) => unknown).bind(t) : own;
      },
    });
    setTrafficSource({ net: { routes, rows, whole: () => true, districts: ["kanal", null, null, null], loops: [false, false, false, false], graph: g, tilesNear: () => [] } });
    vi.resetModules();
    const calls = (await import("../src/systems/police-dispatch")) as typeof Calls;
    const path = cityLanes.lanePath([[0, -10], [0, 0]], [10, 10]);
    read.clear();
    const back = calls.wayBack({ unit: 0, path }, { x: 0, z: 0 });
    expect(back?.cost).toBe(0);
    expect([...read]).toEqual([0]);
  });
});
