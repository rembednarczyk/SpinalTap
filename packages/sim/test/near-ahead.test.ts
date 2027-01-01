import type { Vec3 } from "@seki/core";
import { beforeAll, describe, expect, it } from "vitest";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { type Way, aStep, nearAhead } from "../src/systems/ai/near-ahead";
import { NEAR_WINDOW, memoOf } from "../src/systems/ai/nav-field";
import { nearBuilds, walkLength } from "../src/systems/ai/steering";
import { embody } from "../src/systems/police-unit-body";
import { laneRoute } from "../src/world/police-lanes";
import { patrolId } from "../src/world/police-patrol";
import { crewSeats } from "../src/world/police-seats";
import { PARKED_INPUT } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { teleportPlayer } from "./helpers";
import { carOf, crewOf, ctxOf, tenOClock, unitOf } from "./police-crew-scene";

/*
 * The fields of walks known ahead, made a slice a step (G-2322): the first search of a patrol car's crew's ways on foot
 * in a place nobody had walked near took up to 180 ms of one step.
 */

const beside = (route: number, s: number, side: number): Vec3 => {
  const p = lanePose(TRAFFIC_ROUTES[route]!, s, side);
  return ground(p.x, p.z, 0.05);
};
const HERE = ground(-302.8, -226, 0.05);
const there = (): Vec3 => beside(118, 48, 6);

const byLane118 = (): Simulation => {
  const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
  teleportPlayer(sim, HERE, 0);
  for (let i = 0; i < 60; i++) sim.step();
  const memo = memoOf(sim.world, NEAR_WINDOW);
  memo.rasters.clear();
  memo.fields.clear();
  return sim;
};
/** What a step spends (cells), and the ways kept being made. */
const [WORK, KEPT] = [2000, 8];
/** A slice ends with a row of the raster: this much over at most. */
const ROWS = 2 * NEAR_WINDOW.cells;

describe("a walk's field made ahead", () => {
  let sim: Simulation;
  beforeAll(() => void (sim = byLane118()));
  const units = (): number => nearBuilds(sim.world).units;
  /** Steps till it is made, and the most of one. */
  const make = (way: Way, steps = 999): { steps: number; most: number } => {
    let most = 0;
    for (let n = 1; n <= steps; n++) {
      const before = units();
      const done = nearAhead(sim.world, way, aStep());
      most = Math.max(most, units() - before);
      if (done) return { steps: n, most };
    }
    return { steps: Infinity, most };
  };

  it("takes many steps of a slice each, and then the search takes none and gives what it gives at once", () => {
    const { steps, most } = make([HERE, there()]);
    expect(steps).toBeGreaterThan(20);
    expect(steps).toBeLessThan(80);
    expect(most).toBeGreaterThanOrEqual(WORK);
    expect(most).toBeLessThanOrEqual(WORK + ROWS);
    const before = units();
    const length = walkLength(sim.world, HERE, there());
    expect(units()).toBe(before);
    expect(length).toBeGreaterThan(50);
    expect(length).toBe(walkLength(byLane118().world, HERE, there()));
    expect(make([HERE, there()]).steps).toBe(1);
  });

  it("is none where he walks straight, unless asked for anyway, nor past the window nor to another floor", () => {
    const clear = beside(118, 72, 6);
    const before = units();
    for (const goal of [clear, beside(118, 30, 6), { ...there(), y: there().y + 1.5 }]) expect(nearAhead(sim.world, [HERE, goal], aStep())).toBe(true);
    expect(units()).toBe(before);
    expect(nearAhead(sim.world, [HERE, clear], aStep(), true)).toBe(false);
    expect(units()).toBeGreaterThan(before);
  });

  it("does nothing with the step's work spent, and goes on from there the next", () => {
    const goal = { ...there(), x: there().x + 3 };
    const spend = aStep();
    spend.left = 0;
    const before = units();
    expect(nearAhead(sim.world, [HERE, goal], spend)).toBe(false);
    expect(units()).toBe(before);
  });

  it("is kept for the last few ways asked for, one asked for again among them", () => {
    const goals = Array.from({ length: KEPT + 1 }, (_, k): Vec3 => ({ ...there(), x: there().x - 8, z: there().z - 1 - k }));
    const alone = make([HERE, { ...goals[0]!, z: goals[0]!.z + 1 }]).steps;
    expect(alone).toBeGreaterThan(5);
    for (const g of goals.slice(0, KEPT)) make([HERE, g], 3);
    // The first again, so the second is the oldest when one more comes.
    make([HERE, goals[0]!], 1);
    make([HERE, goals[KEPT]!], 1);
    const [kept, dropped] = [make([HERE, goals[0]!]).steps, make([HERE, goals[1]!]).steps];
    const whole = make([HERE, { ...goals[KEPT]!, z: goals[KEPT]!.z - 1 }]).steps;
    expect(whole - kept).toBeGreaterThan(2);
    expect(whole - dropped).toBeLessThan(2);
  });
});

/** A car on its last `back` m to `s` m along lane `route`, called to `side` m beside it at `t` m. */
const parking = (route: number, s: number, t: number, side: number, back: number) => {
  const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 1 }, undefined, "off", "off");
  const lane = TRAFFIC_ROUTES[route]!;
  const [a, place] = [lanePose(lane, s - back, 0), lanePose(lane, t, side)];
  teleportPlayer(sim, ground(a.x - 30 * a.tx, a.z - 30 * a.tz, 0.05), Math.atan2(-a.tx, -a.tz));
  for (let i = 0; i < 40; i++) sim.step();
  const path = laneRoute({ route, s: s - back }, { route, s })!;
  sim.session.police.units.push({ unit: 0, id: patrolId(0), call: { at: ground(place.x, place.z), kind: "secure", seconds: 6 }, stage: "respond", path, along: 1, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] } as never);
  embody(ctxOf(sim), unitOf(sim)!, 0);
  return { sim };
};

describe("the crew's ways on foot", () => {
  it("are looked for from 30 m before it parks, not before", () => {
    const { sim } = parking(63, 54.48, 34.53, -8.4, 50);
    let left = Infinity;
    for (let i = 0; i < 60 * 30 && left === Infinity; i++) {
      const [u, before] = [unitOf(sim)!, nearBuilds(sim.world).units];
      const at = u.path.length - u.along;
      sim.step();
      if (nearBuilds(sim.world).units > before) left = at;
    }
    expect(left).toBeLessThanOrEqual(30.5);
    expect(left).toBeGreaterThan(28);
  });

  it.each([[54, 44.24, 30.68, 9.81], [44, 31.06, 62, 5.6], [63, 34.48, 14.53, -8.4]])("from a car parking on route %i are searched a slice a step", (route, s, t, side) => {
    const { sim } = parking(route, s, t, side, 20);
    const most: Record<string, number> = {};
    let [out, work] = [0, 0];
    for (let i = 0; i < 60 * 30 && unitOf(sim) && carOf(sim); i++) {
      const before = nearBuilds(sim.world).units;
      sim.step();
      const [d, on] = [nearBuilds(sim.world).units - before, unitOf(sim)?.stage ?? "gone"];
      most[on] = Math.max(most[on] ?? 0, d);
      work += d;
      out = Math.max(out, crewOf(sim).length);
    }
    expect(out).toBe(2);
    expect(work).toBeGreaterThan(50_000);
    for (const d of Object.values(most)) expect(d).toBeLessThan(30_000);
  });
});
