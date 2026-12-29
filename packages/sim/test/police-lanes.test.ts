import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { onCarriageway } from "../src/content/traffic-junctions";
import { laneGraph, laneRoute, nearestLanePoint, startsToward } from "../src/world/police-lanes";
import { makeLaneGraph } from "../src/content/lane-graph-make";
import { clearOfParked } from "../src/content/parked-cars";
import { patrolBeats } from "../src/world/police-patrol";

/*
 * The lane graph of Tessen's cars on calls (ADR-0116 §4, stage 5a): the traffic's routes linked where
 * they meet by arcs on the carriageway; A* over it finds the quickest way (as Dijkstra's does), from a
 * point of a route to a point of another; the search back finds where a unit can come in from.
 */

const at = (p: { route: number; s: number }) => pointAt(TRAFFIC_ROUTES[p.route]!.points, p.s);

describe("the lane graph of Tessen's cars on calls (ADR-0116 stage 5a)", () => {
  it("links the routes where they meet, on the carriageway; every beat has ways out and in", () => {
    const g = makeLaneGraph(TRAFFIC_ROUTES, clearOfParked);
    const along = (route: number) => g.nodes.flatMap((n, k) => (n.route === route ? [k] : []));
    const links = g.out.flatMap((es, n) => es.filter((e) => e.arc).map((e) => ({ from: g.nodes[n]!, to: g.nodes[e.to]!, arc: e.arc! })));
    expect(links.length).toBeGreaterThan(200);
    for (const l of links) {
      expect(l.from.route).not.toBe(l.to.route);
      expect(onCarriageway(l.arc)).toBe(true);
      // The arc leaves its route where it lies and joins the other where it lies.
      expect(Math.hypot(l.arc[0]![0] - at(l.from).x, l.arc[0]![1] - at(l.from).z)).toBeLessThan(1e-6);
      const end = l.arc[l.arc.length - 1]!;
      expect(Math.hypot(end[0] - at(l.to).x, end[1] - at(l.to).z)).toBeLessThan(1e-6);
    }
    for (const b of patrolBeats()) {
      const ids = new Set(along(b.route));
      const out = links.filter((l) => l.from.route === b.route).length;
      const into = links.filter((l) => l.to.route === b.route).length;
      expect(Math.min(out, into)).toBeGreaterThan(0);
      expect(ids.size).toBeGreaterThan(1);
    }
  });

  it("A* finds the quickest way, as Dijkstra's does, from point to point, the same twice", () => {
    const g = laneGraph();
    const beats = patrolBeats();
    let found = 0;
    for (const a of beats)
      for (const b of beats) {
        const from = { route: a.route, s: 10 };
        const to = { route: b.route, s: TRAFFIC_ROUTES[b.route]!.length / 2 };
        const way = laneRoute(from, to);
        const plain = laneRoute(from, to, 0);
        expect(way === null).toBe(plain === null);
        if (!way || !plain) continue;
        found++;
        expect(way.cost).toBeCloseTo(plain.cost, 6);
        expect(laneRoute(from, to)).toEqual(way);
        const [p, q] = [way.points[0]!, way.points[way.points.length - 1]!];
        expect(Math.hypot(p[0] - at(from).x, p[1] - at(from).z)).toBeLessThan(1e-6);
        expect(Math.hypot(q[0] - at(to).x, q[1] - at(to).z)).toBeLessThan(1e-6);
        expect(way.length).toBeGreaterThanOrEqual(Math.hypot(q[0] - p[0], q[1] - p[1]));
        expect(way.cost).toBeGreaterThanOrEqual(way.length / g.top - 1e-9);
        // No jump along the way: its points are the routes' and the arcs', none further apart than a route's longest piece.
        for (let k = 1; k < way.points.length; k++) expect(way.cum[k]! - way.cum[k - 1]!).toBeLessThan(120);
      }
    // The two beats of Podzamcze and of the Nabrzeże reach each other both ways (the map's car streets lie in a few areas apart, ADR-0050).
    for (const district of ["targ", "doki"] as const) {
      const [a, b] = beats.filter((x) => x.district === district);
      const mid = (x: typeof a, share: number) => ({ route: x!.route, s: TRAFFIC_ROUTES[x!.route]!.length * share });
      expect(laneRoute(mid(a, 0.5), mid(b, 0.9))).not.toBeNull();
      expect(laneRoute(mid(b, 0.5), mid(a, 0.9))).not.toBeNull();
    }
    expect(found).toBeGreaterThan(beats.length);
  });

  it("the search back finds where a unit comes in from: the way from there to the goal as long as it says", () => {
    const b = patrolBeats().find((x) => TRAFFIC_ROUTES[x.route]!.street === "Turystyczna")!;
    const goal = { route: b.route, s: 400 };
    const starts = startsToward(goal, 120, 260);
    expect(starts.length).toBeGreaterThan(0);
    for (const s of starts.slice(0, 12)) {
      const way = laneRoute(s.at, goal);
      expect(way).not.toBeNull();
      // The search back reckons the shortest way; A* the quickest, never shorter.
      expect(s.length).toBeGreaterThanOrEqual(120);
      expect(s.length).toBeLessThanOrEqual(260);
      expect(way!.length).toBeGreaterThanOrEqual(s.length - 1e-6);
    }
    const near = nearestLanePoint(at(goal).x + 3, at(goal).z);
    expect(near!.d).toBeLessThanOrEqual(3);
  });
});
