import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TURN_SPEED, pointAt, projectOn } from "../src/content/traffic";
import { ownEnd } from "../src/content/traffic-lane";
import { lanePose, vehicleCount } from "../src/world/traffic";
import { patrolBeats, patrolId } from "../src/world/police-patrol";
import { teleportPlayer } from "./helpers";

/**
 * Cars turning out of their lane's end into another street in her sight (G-2288): they turn and drive on, giving way to
 * whoever drives along that street (art. 25 ust. 1 PoRD). Two cars are put by the corner, the rest of the traffic taken away.
 */

type Car = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
const cars = (sim: Simulation): Car[] => [...sim.world].filter((e): e is Car => e.vehicle !== undefined);
const routeOf = (street: string, x: number, z: number): number =>
  TRAFFIC_ROUTES.findIndex((r) => r.use === "cars" && r.street === street && ((p) => Math.hypot(p.x - x, p.z - z) < 3)(pointAt(r.points, ownEnd(r))));

/** Słowikowskiego's into Szkolna, to the right; Sądowa's into Chopina, to the left across the lane coming the other way. */
const RIGHT = { from: routeOf("Księdza Michała Słowikowskiego", 881.3, 631.9), her: { x: 870.6, z: 648 } };
const LEFT = { from: routeOf("Sądowa", -397.6, -244.8), her: { x: -384, z: -247 } };
const thenOf = (route: number) => TRAFFIC_ROUTES[route]!.then!;

/** The morning with her at `her` looking at (x, z), the city's own cars about her. */
const morning = (seed: number, her: { x: number; z: number }, at: { x: number; z: number }): Simulation => {
  const sim = Simulation.create({ seed, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  teleportPlayer(sim, ground(her.x, her.z), Math.atan2(at.x - her.x, at.z - her.z));
  for (let i = 0; i < 12; i++) sim.step();
  return sim;
};

/** One put on `route` at `s` driving at `v`, kept by the hour's count, a guest: it jumps back onto no timetable. */
const put = (sim: Simulation, c: Car, route: number, s: number, v: number): void => {
  const p = lanePose(TRAFFIC_ROUTES[route]!, s);
  Object.assign(c.vehicle, { route, s, v, index: 0, aside: 0, guest: true, panic: null });
  [c.position, c.yaw] = [{ ...c.position, x: p.x, z: p.z }, p.yaw];
  expect(vehicleCount(sim.seed, route, "high", sim.clock)).toBeGreaterThan(0);
};

/**
 * The one turning starts `back` m before its turn at its pace, the other comes along `along` its `gap` m before where they
 * meet: the slowest each drove, and where the other was when the first came onto the street it turns into.
 */
const meet = (corner: typeof RIGHT, along: number, meetAt: number, gap: number, seconds = 14, seed = 3) => {
  const lane = TRAFFIC_ROUTES[corner.from]!;
  const turn = ownEnd(lane);
  const sim = morning(seed, corner.her, pointAt(lane.points, turn));
  const [a, b] = cars(sim).filter((c) => !c.vehicle.patrol) as [Car, Car];
  put(sim, a, corner.from, turn - 12, TURN_SPEED);
  put(sim, b, along, meetAt - gap, TRAFFIC_ROUTES[along]!.speed);
  let [slowA, slowB, past, turned] = [Infinity, Infinity, Number.NaN, Number.NaN];
  for (let t = 0; t < 60 * seconds; t++) {
    for (const c of cars(sim)) if (c !== a && c !== b) sim.world.remove(c);
    sim.step();
    if (a.vehicle.route === corner.from) slowA = Math.min(slowA, a.vehicle.v);
    if (Number.isNaN(turned) && b.vehicle.route === along && b.vehicle.s < meetAt + 10) slowB = Math.min(slowB, b.vehicle.v);
    if (Number.isNaN(past) && b.vehicle.s > meetAt) past = t / 60;
    if (Number.isNaN(turned) && a.vehicle.route !== corner.from) turned = t / 60;
  }
  return { slowA, slowB, past, turned, pace: TRAFFIC_ROUTES[along]!.speed };
};

describe("a car turning out of its lane's end in her sight (G-2288)", () => {
  it.each([3, 7, 11])("turns from Słowikowskiego into Szkolna and drives on along it, seed %i", (seed) => {
    const { turned, slowA } = meet(RIGHT, thenOf(RIGHT.from).route, thenOf(RIGHT.from).s, 200, 10, seed);
    expect(turned, "on Szkolna after (s)").toBeLessThan(8);
    expect(slowA, "never stood").toBeGreaterThan(1);
  });

  it("waits for one coming along Szkolna, which keeps its pace", () => {
    const { slowA, slowB, past, turned, pace } = meet(RIGHT, thenOf(RIGHT.from).route, thenOf(RIGHT.from).s, 32);
    expect(slowB, "the one on Szkolna").toBeGreaterThan(pace * 0.8);
    expect(slowA, "the one turning").toBeLessThan(1);
    expect(turned, "turned after the other passed").toBeGreaterThan(past);
  });

  it("does not wait for one still far down the street", () => {
    const { slowA, turned, past } = meet(RIGHT, thenOf(RIGHT.from).route, thenOf(RIGHT.from).s, 75);
    expect(slowA).toBeGreaterThan(1);
    expect(turned).toBeLessThan(past);
  });

  it("turning left from Sądowa gives way to one in the lane it crosses", () => {
    const lane = TRAFFIC_ROUTES[LEFT.from]!;
    const end = pointAt(lane.points, ownEnd(lane));
    const crossed = TRAFFIC_ROUTES.findIndex((r, i) => r.use === "cars" && i !== thenOf(LEFT.from).route && i !== LEFT.from && projectOn(r.points, end.x, end.z).d < 6);
    const at = projectOn(TRAFFIC_ROUTES[crossed]!.points, end.x, end.z).s;
    expect(at).toBeGreaterThan(40);
    const { slowB, turned, past, pace } = meet(LEFT, crossed, at, 32);
    expect(slowB).toBeGreaterThan(pace * 0.8);
    expect(turned).toBeGreaterThan(past);
  });

  it("a patrol whose beat ends there drives on along Szkolna too", () => {
    const beat = patrolBeats().find((b) => b.route === RIGHT.from)!;
    expect(beat).toBeDefined();
    const lane = TRAFFIC_ROUTES[RIGHT.from]!;
    const sim = morning(3, RIGHT.her, pointAt(lane.points, ownEnd(lane)));
    const seat = cars(sim).find((c) => c.vehicle.patrol?.unit === beat.unit) ?? cars(sim)[0]!;
    if (seat.id !== patrolId(beat.unit)) {
      // Not about yet: another car stands in for it, under its id's watch.
      Object.assign(seat.vehicle, { patrol: { unit: beat.unit, seen: 0, sees: false, follow: 0, rest: 0, cap: Infinity } });
    }
    put(sim, seat, RIGHT.from, ownEnd(lane) - 12, TURN_SPEED);
    Object.assign(seat.vehicle, { index: beat.unit });
    for (let t = 0; t < 60 * 8 && seat.vehicle.route === RIGHT.from; t++) {
      for (const c of cars(sim)) if (c !== seat) sim.world.remove(c);
      sim.step();
    }
    expect(seat.vehicle.route).toBe(lane.then!.route);
    expect(seat.vehicle.v).toBeGreaterThan(1);
  });
});
