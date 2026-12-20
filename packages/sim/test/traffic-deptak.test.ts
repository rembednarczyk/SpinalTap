import { afterEach, describe, expect, it, vi } from "vitest";
import { TRAFFIC_ROUTES, cityRoutes, junctionRoutes, pointAt, projectOn, trafficLanes } from "../src/content/traffic";
import { DEPTAK_MOUTH, deptakMouthRoutes } from "../src/content/traffic-deptak";
import { laneDrops } from "../src/content/traffic-drops";
import { onRoad } from "../src/content/lublin/roads";
import { hm } from "@seki/core";
import { Simulation, ground } from "../src";
import type * as Sim from "../src";
import { teleportPlayer } from "./helpers";
import { trafficNet } from "../src/content/traffic-source";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
// The net made from the whole city here (ADR-0115 B3c5c2): the game reads `TRAFFIC_ROUTES` from the map tiles.
const CITY_ROUTES = cityRoutes();
const JUNCTION_ROUTES = junctionRoutes();
const TRAFFIC_LANES = trafficLanes();

/** The cars at the deptak's south mouth (ADR-0074, T-324): Bajkowskiego turns south, Lubartowska north turns round. */

/** The deptak's axis, Lubartowska w216497220 from Bajkowskiego to Olejna. */
const DEPTAK = [
  [442.9, -9.9],
  [447.2, 16.4],
  [454.9, 42.8],
] as const;
const bajkowskiego = (r: (typeof CITY_ROUTES)[number]) => r.id.split(">")[0]!.includes("Bajkowskiego#") && r.use === "cars";
const end = (r: (typeof CITY_ROUTES)[number]) => pointAt(r.points, r.length);
/** The node of Królewska, Podwale and Wyszyńskiego (w154962964's north end). */
const NODE = { x: 612.9, z: -220.1 } as const;

const SOURCE = trafficSource();
afterEach(() => {
  setTrafficSource(SOURCE);
  vi.resetModules();
});

describe("the cars at the deptak's south mouth (T-324)", () => {
  it("drive no car route along the deptak's old carriageway", () => {
    for (const r of TRAFFIC_ROUTES.filter((x) => x.use === "cars"))
      for (let s = 0; s <= r.length; s += 1) {
        const p = pointAt(r.points, s);
        const q = projectOn(DEPTAK, p.x, p.z);
        expect(q.s > 0.5 && q.s < 54 && q.d < 4.5, `${r.id} ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(false);
      }
  });

  it("turn Bajkowskiego's both lanes south, the left one onto the right one first, and on along Królewska down Wyszyńskiego (G-1752)", () => {
    expect(CITY_ROUTES.filter((r) => r.ring)).toEqual([]);
    const [right, left] = CITY_ROUTES.filter(bajkowskiego).sort((a, b) => pointAt(a.points, 0).z - pointAt(b.points, 0).z);
    expect(Math.hypot(end(right!).x - end(left!).x, end(right!).z - end(left!).z)).toBeLessThan(1e-6);
    for (const r of [right!, left!]) {
      // Through the node of Królewska and Podwale, on south down Wyszyńskiego past the Old Town's edge (z -240).
      expect(projectOn(r.points, NODE.x, NODE.z).d, r.id).toBeLessThan(4);
      expect(end(r).z, r.id).toBeLessThan(-240);
      // South down Lubartowska w40050981 past z -40, never north of the junction.
      const by = projectOn(r.points, 440.5, -40);
      expect(by.d).toBeLessThan(2);
      expect(pointAt(r.points, by.s).tz).toBeLessThan(-0.9);
      expect(r.points.every(([x, z]) => x < DEPTAK_MOUTH.x - 8 || z < DEPTAK_MOUTH.z + 1), r.id).toBe(true);
      // Every arc and turn on the carriageway.
      for (const [a, b] of [...(r.arcs ?? []), ...(r.turns ?? [])])
        for (let s = a; s <= b; s += 0.25) expect(onRoad(pointAt(r.points, s).x, pointAt(r.points, s).z), `${r.id} ${s}`).toBe(true);
    }
    // The left lane's route on the right lane's line before the right lane's turn, on its own line 25 m before (the ramp's cars join it there).
    const lane = (id: string) => TRAFFIC_LANES.find((l) => l.id === id)!;
    const [rightLane, leftLane] = [lane(right!.id.split(">")[0]!), lane(left!.id.split("~")[0]!)];
    const turnX = pointAt(right!.points, right!.arcs!.find(([a]) => pointAt(right!.points, a).x > DEPTAK_MOUTH.x - 12)![0]).x;
    const at = (dx: number) => pointAt(left!.points, projectOn(left!.points, turnX - dx, DEPTAK_MOUTH.z).s);
    expect(projectOn(rightLane.points, at(2).x, at(2).z).d).toBeLessThan(0.05);
    expect(projectOn(leftLane.points, at(20).x, at(20).z).d).toBeLessThan(0.05);
  });

  it("turn Lubartowska's lane northwards round by Bajkowskiego onto its lane southwards, on the road", () => {
    const byMouth = (r: (typeof CITY_ROUTES)[number]) =>
      (r.turns ?? []).filter(([a, b]) => Math.hypot(pointAt(r.points, (a + b) / 2).x - DEPTAK_MOUTH.x, pointAt(r.points, (a + b) / 2).z - DEPTAK_MOUTH.z) < 15);
    // Turned round there: from north to south.
    const round = (r: (typeof CITY_ROUTES)[number]) => byMouth(r).filter(([a, b]) => pointAt(r.points, a).tz > 0.9 && pointAt(r.points, b).tz < -0.9);
    const turned = CITY_ROUTES.filter((r) => r.use === "cars" && round(r).length > 0);
    expect(turned).toHaveLength(1);
    const north = turned[0]!;
    // From Wyszyńskiego north along Królewska, round, and back south down Wyszyńskiego (G-1752); since Zamojska's cells
    // (20.12) from Zamojska on, Wyszyńskiego's way on south.
    expect(north.id.startsWith("Zamojska#zamojska-0-0.2:b>Prymasa Stefana Wyszyńskiego#")).toBe(true);
    expect(end(north).z).toBeLessThan(-240);
    const near = north.turns!.filter(([a, b]) => Math.hypot(pointAt(north.points, (a + b) / 2).x - DEPTAK_MOUTH.x, pointAt(north.points, (a + b) / 2).z - DEPTAK_MOUTH.z) < 15);
    expect(near).toHaveLength(1);
    const [a, b] = near[0]!;
    expect(pointAt(north.points, a).tz).toBeGreaterThan(0.9);
    expect(pointAt(north.points, b).tz).toBeLessThan(-0.9);
    for (let s = a; s <= b; s += 0.25) expect(onRoad(pointAt(north.points, s).x, pointAt(north.points, s).z)).toBe(true);
  });

  it("keep the city's other routes in their places, none added, the same every time", () => {
    // The city's routes are these with the lane drops (G-989) in place.
    const mouth = deptakMouthRoutes(JUNCTION_ROUTES, TRAFFIC_LANES);
    expect(laneDrops(mouth)).toEqual(CITY_ROUTES);
    expect(mouth).toHaveLength(JUNCTION_ROUTES.length);
    const changed = JUNCTION_ROUTES.flatMap((r, i) => (mouth[i] === r ? [] : [r.id]));
    expect(changed).toHaveLength(3);
    // Bajkowskiego's two lanes and Lubartowska's lane north, ended by the junction.
    expect(changed.filter((id) => id.split(">")[0]!.includes("Bajkowskiego#"))).toHaveLength(2);
    expect(changed.filter((id) => /Lubartowska#[^>]*:f$/.test(id))).toHaveLength(1);
  });

  it("drives a vehicle on from its lane's end in view into the route it merges into, not standing in its way (G-1008)", () => {
    // Since the ring south of the deptak is gone (G-1752, step 2): Andersa's lane merging into Mełgiewska's (`traffic-merges.ts`).
    const into = mergedInto();
    const feeders = TRAFFIC_ROUTES.flatMap((r, i) => (r.then?.route === into ? [i] : []));
    expect(feeders.map((i) => TRAFFIC_ROUTES[i]!.street)).toEqual(["Aleja Władysława Andersa"]);
    const { sim, arrived, at } = toTheSeam(Simulation, ground);
    for (let t = 0; t < 60 * 4; t++) sim.step();
    const v = [...sim.world].find((e) => e.id === arrived)!;
    // On along the route it merges into as a guest, well past the merge: not held on its lane's end.
    expect(v.vehicle!.route, `arrived at step ${at}`).toBe(into);
    expect(v.vehicle!.guest).toBe(true);
    expect(v.vehicle!.s).toBeGreaterThan(TRAFFIC_ROUTES[feeders[0]!]!.then!.s + 8);
  });

  it("never takes a vehicle reaching its lane's end in view off the street, even when the route it runs on into is not whole (ADR-0115 B3c6d2, k1583 D6)", async () => {
    // The city's net, but the route merged into not whole (its tiles out, over part of the map's).
    const full = trafficNet();
    const into = mergedInto();
    const whole = (i: number) => i !== into && full.whole(i);
    setTrafficSource({ net: { routes: full.routes, rows: full.rows, whole, districts: full.districts, loops: full.loops, graph: full.graph, tilesNear: (x, z, r) => full.tilesNear(x, z, r) } });
    vi.resetModules();
    const over = (await import("../src")) as typeof Sim;
    const { sim, arrived, at } = toTheSeam(over.Simulation, over.ground);
    for (let t = 0; t < 60 * 4; t++) sim.step();
    // On along the route merged into as a guest, as over the whole city: the traffic's ring holds the route it runs on into whole
    // `LOAD_AHEAD` before her (B3c6d2), and one not whole is read as such, a ghost's error naming it in the game, never
    // a vehicle gone in her view at a junction where the street goes on (G-1008).
    const v = [...sim.world].find((e) => e.id === arrived);
    expect(v?.vehicle?.route, `arrived at step ${at}`).toBe(into);
    expect(v!.vehicle!.guest).toBe(true);
  });
});

/** The route Andersa's lane merges into, run on into from its lane's end (`TrafficRoute.then`). */
const mergedInto = (): number => TRAFFIC_ROUTES.find((r) => r.then && r.street === "Aleja Władysława Andersa")!.then!.route;

/**
 * Seed 4 at eight, Seki off the carriageway 8 m left of where a lane runs on into the route it merges into, looking at it,
 * in the module graph of `Sim`: steps until a vehicle of that lane reaches its end there (step 696 of the first fifteen seconds),
 * its id and the step.
 */
const toTheSeam = (Sim: typeof Simulation, groundAt: typeof ground): { sim: Simulation; arrived: number; at: number } => {
  const into = mergedInto();
  const feeders = TRAFFIC_ROUTES.flatMap((r, i) => (r.then?.route === into ? [i] : []));
  const sim = Sim.create({ seed: 4, crowd: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  const seam = pointAt(TRAFFIC_ROUTES[into]!.points, TRAFFIC_ROUTES[feeders[0]!]!.then!.s);
  // Off the carriageway to the seam's left, 8 m on at least: a player standing on it is a body in
  // the route's way, and its vehicles slow for it.
  let off = 8;
  while (onRoad(seam.x - seam.tz * off, seam.z + seam.tx * off)) off += 0.5;
  const eye = { x: seam.x - seam.tz * off, z: seam.z + seam.tx * off };
  teleportPlayer(sim, groundAt(eye.x, eye.z), Math.atan2(seam.x - eye.x, seam.z - eye.z));
  let arrived: number | null = null;
  let at = 0;
  for (let t = 0; t < 60 * 15 && arrived === null; t++) {
    sim.step();
    for (const v of sim.world) {
      if (v.vehicle && feeders.includes(v.vehicle.route) && v.vehicle.s > TRAFFIC_ROUTES[v.vehicle.route]!.length - 0.5) [arrived, at] = [v.id, t];
    }
  }
  expect(arrived).not.toBeNull();
  return { sim, arrived: arrived!, at };
};
