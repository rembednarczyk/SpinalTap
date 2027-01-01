import { bodySpec, driverSeat } from "@seki/core";
import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { type Entity, Simulation } from "../src";
import { ground } from "../src/content/lublin/terrain";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { BODY_RADIUS } from "../src/content/walker-size";
import { embody } from "../src/systems/police-unit-body";
import { detourStep, nearBuilds } from "../src/systems/ai/steering";
import type { SimContext } from "../src/world/context";
import { FLAT_GROUND } from "../src/world/ground";
import { solidIndexOf } from "../src/world/solid-index";
import { doorsAhead, placesAhead } from "../src/world/police-crew";
import { crewDoor, doorNow, doorOf, inBy } from "../src/world/police-doors";
import { laneRoute } from "../src/world/police-lanes";
import { patrolId } from "../src/world/police-patrol";
import { crewSeats } from "../src/world/police-seats";
import { PARKED_INPUT } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { EXIT_OUT } from "../src/world/vehicle/door-approach";
import { teleportPlayer } from "./helpers";
import { called, carOf, crewOf, ctxOf, load, saveOf, stage, tenOClock, unitOf, until } from "./police-crew-scene";

/*
 * A patrol car that stops with a fence at the doors of one side (G-2345): who sat there was put out in it and stood there,
 * 12-13 m from the call, for as long as the unit did. He gets out behind the other on the open side, and back in there.
 */
const byFence = (route: number, s: number, t: number, side: number): Simulation => {
  const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 1 }, undefined, "off", "off");
  const lane = TRAFFIC_ROUTES[route]!;
  const [a, place] = [lanePose(lane, s - 6, 0), lanePose(lane, t, side)];
  teleportPlayer(sim, ground(a.x - 30 * a.tx, a.z - 30 * a.tz, 0.05), Math.atan2(-a.tx, -a.tz));
  for (let i = 0; i < 40; i++) sim.step();
  const path = laneRoute({ route, s: s - 6 }, { route, s })!;
  sim.session.police.units.push({ unit: 0, id: patrolId(0), call: { at: ground(place.x, place.z), kind: "secure", seconds: 14 }, stage: "respond", path, along: 1, left: 0, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(), acts: [] } as never);
  embody(ctxOf(sim), unitOf(sim)!, 0);
  return sim;
};
/** How far to the right of their car's middle each of its crew stands, and how far ahead of it. */
const places = (sim: Simulation): [number, number][] => {
  const { position: c, yaw } = carOf(sim)!;
  return crewOf(sim).map(({ position: p }) => [(p.x - c.x) * Math.cos(yaw) - (p.z - c.z) * Math.sin(yaw), (p.x - c.x) * Math.sin(yaw) + (p.z - c.z) * Math.cos(yaw)]);
};
const apart = (sim: Simulation): number => {
  const [a, b] = crewOf(sim).map((e) => e.position);
  return Math.hypot(a!.x - b!.x, a!.z - b!.z);
};

describe("the crew of a car with a fence at one side's doors", () => {
  it.each([[30, 96.6, 64.21, 7.26], [82, 75.34, 62.01, 5.68]])("gets out on the open side, gets to the call and back in on route %i", (route, s, t, side) => {
    const sim = byFence(route, s, t, side);
    expect(until(sim, () => crewOf(sim).length === 2, 30)).toBe(true);
    const out = places(sim);
    // Both on the driver's side, clear of each other and both by the car's side.
    for (const [x, z] of out) {
      expect(x).toBeLessThan(-bodySpec("tessen-hover").half.x - BODY_RADIUS);
      expect(Math.abs(z)).toBeLessThan(bodySpec("tessen-hover").half.z);
    }
    expect(apart(sim)).toBeGreaterThan(2 * BODY_RADIUS + 0.05);
    // The clip starts from a seat as far back of the front one: each at the same distance from his own.
    const fromSeat = crewOf(sim).map((e) => Math.hypot(e.carPose!.seat.x - e.position.x, e.carPose!.seat.z - e.position.z));
    for (const d of fromSeat) expect(d).toBeCloseTo(EXIT_OUT, 1);
    // A game loaded with both in their clips goes on with the same.
    const twin = load(saveOf(sim));
    for (let i = 0; i < 30; i++) {
      sim.step();
      twin.step();
    }
    expect(places(twin)).toEqual(places(sim));
    expect(apart(sim)).toBeGreaterThan(2 * BODY_RADIUS + 0.05);
    expect(until(sim, () => stage(sim) === "engage", 10)).toBe(true);
    const { at } = unitOf(sim)!.call;
    const off = () => crewOf(sim).map((e) => Math.hypot(e.position.x - at.x, e.position.z - at.z));
    expect(until(sim, () => off().every((d) => d < 1.5), 12)).toBe(true);
    expect(until(sim, () => stage(sim) === "remount", 30)).toBe(true);
    // In again by the same side, long before the car gives up on one (`CREW_WAIT`).
    const sides = new Set<boolean>();
    const inside = () => {
      for (const a of unitOf(sim)?.acts ?? []) sides.add(a.right);
      return [...sim.world.with("security")].length === 0;
    };
    expect(until(sim, inside, 20)).toBe(true);
    expect([...sides]).toEqual([false]);
  });
});

describe("the ways back to the car's doors", () => {
  it("are made while the crew stands by the call, each to his own, and then looked at every 15 steps (G-2344)", () => {
    const sim = called(1);
    expect(until(sim, () => stage(sim) === "engage")).toBe(true);
    const [u, car, ctx] = [unitOf(sim)!, carOf(sim)!, ctxOf(sim)];
    const asked = (tick: number): number => {
      const { stats } = solidIndexOf(sim.world);
      const before = stats.queries;
      doorsAhead({ ...ctx, tick }, u, car);
      return stats.queries - before;
    };
    // From a tick far on, past any look of the steps before.
    const from = ctx.tick + 1000;
    const units = () => nearBuilds(sim.world).units;
    let t = from;
    for (let was = -1; units() !== was || t === from; t++) {
      was = units();
      asked(t);
      expect(t - from).toBeLessThan(400);
    }
    expect(asked(from + 1000)).toBeGreaterThan(0);
    expect(asked(from + 1014)).toBe(0);
    expect(asked(from + 1015)).toBeGreaterThan(0);
    // The car somewhere else has other doors: looked for at once.
    const { position } = car;
    for (const [d, looks] of [[0.07, false], [0.13, true]] as const) {
      car.position = { ...position, x: position.x + d };
      expect(asked(from + 1016) > 0, `${d} m off`).toBe(looks);
    }
    car.position = position;
    // His way in, asked for when he is called back, makes nothing any more.
    const made = units();
    crewOf(sim).forEach((e, i) => detourStep(sim.world, e.position, { ...inBy(car, doorNow(ctx, car, i)), y: u.call.at.y }));
    expect(units()).toBe(made);
  });
});

describe("the crew's places by the call", () => {
  it("are looked for before the car's doors open, and with all made every 15 steps (G-2344)", () => {
    const sim = called(1);
    expect(until(sim, () => stage(sim) === "arrive")).toBe(true);
    const [u, { position, yaw }, ctx] = [unitOf(sim)!, carOf(sim)!, ctxOf(sim)];
    const asked = (tick: number): number => {
      const before = solidIndexOf(sim.world).stats.queries;
      placesAhead({ ...ctx, tick }, u, { x: position.x, z: position.z, yaw }, position.y);
      return solidIndexOf(sim.world).stats.queries - before;
    };
    const from = ctx.tick + 1000;
    for (let t = from; t < from + 400; t++) asked(t);
    expect([asked(from + 1000) > 0, asked(from + 1014), asked(from + 1015) > 0]).toEqual([true, 0, true]);
  });
});

describe("the door a crew member uses", () => {
  const wall = (x0: number, x1: number, extra: Partial<Entity> = {}): Partial<Entity> => ({ id: 1 + Math.round(x0 * 100), position: { x: (x0 + x1) / 2, y: 1, z: 0 }, solid: { min: { x: x0, y: 0, z: -4 }, max: { x: x1, y: 2, z: 4 } } as never, ...extra });
  const car = { x: 10, z: 0, yaw: 0 };
  const doors = (...walls: Partial<Entity>[]) => {
    const world = new World<Entity>();
    for (const w of walls) world.add(w as Entity);
    const ctx = { world, streamer: { ground: FLAT_GROUND } } as unknown as SimContext;
    return [0, 1].map((seat) => crewDoor(ctx, car, 0.4, seat));
  };
  const [left, right] = [{ right: false, back: 0 }, { right: true, back: 0 }];
  /** Where the clip leaves the man of the right seat: this far from the car's middle (m). */
  const OUT = EXIT_OUT - driverSeat(bodySpec("tessen-hover")).x;
  it("is his seat's with room for a body there, else the one behind the other's", () => {
    expect(doors()).toEqual([left, right]);
    expect(doors(wall(10 + OUT + 0.4, 14))).toEqual([left, right]);
    const [driver, other] = doors(wall(10 + OUT + 0.36, 14));
    expect(driver).toEqual(left);
    expect(other!.right).toBe(false);
    expect(other!.back).toBeGreaterThan(2 * BODY_RADIUS);
    // The driver's as well, a fence or a parked car on the left.
    for (const extra of [{}, { parkedCar: {} as never }]) expect(doors(wall(6, 10 - OUT - 0.36, extra))).toEqual([{ right: true, back: other!.back }, right]);
  });
  it("is not past a thin fence between it and the car, and his own with both sides shut", () => {
    expect(doors(wall(10 + OUT - 0.45, 10 + OUT - 0.4))[1]!.right).toBe(false);
    expect(doors(wall(10 + OUT - 0.1, 14), wall(6, 10 - OUT + 0.1))).toEqual([left, right]);
  });
  it("lies by the car's side, as far back as it is", () => {
    const half = bodySpec("tessen-hover").half.x;
    const near = (x: number, z: number) => ({ x: expect.closeTo(x, 6), z: expect.closeTo(z, 6) });
    expect(doorOf(car, left)).toEqual(near(10 - half - 0.5, 0));
    expect(doorOf({ ...car, yaw: Math.PI / 2 }, { right: true, back: 0.9 })).toEqual(near(10 - 0.9, -half - 0.5));
  });
});
