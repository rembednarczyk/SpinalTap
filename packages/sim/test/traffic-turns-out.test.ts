import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES, TURN_SPEED, pointAt, projectOn } from "../src/content/traffic";
import { ownEnd } from "../src/content/traffic-lane";
import { bodiesMeet, goesFirst, turnsOut } from "../src/systems/traffic-bodies";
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
/** Plac Zamkowy's into Aleja Tysiąclecia, driven at 12.5 m/s. */
const FAST = { from: routeOf("Plac Zamkowy", 743.7, 338.8), her: { x: 735, z: 325 } };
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

  // Before: the one turning stopped with its nose by the street for one just under 31 m off, that one stopped for its
  // nose, and the two stood for some seconds (slowest 0.6 and 0.0 m/s at 56 and 60 m, at Sądowa's 0.6 at 48 m).
  it.each([50, 54, 56, 58])("one %i m down Szkolna keeps its pace past the one that stopped for it", (gap) => {
    const { slowA, slowB, past, turned, pace } = meet(RIGHT, thenOf(RIGHT.from).route, thenOf(RIGHT.from).s, gap);
    expect(slowA).toBeLessThan(0.1);
    expect(slowB).toBeGreaterThan(pace * 0.8);
    expect(turned).toBeGreaterThan(past);
  });

  it("with its nose already in the other's way it goes on and clears the street, the other slowing down behind it", () => {
    const { slowB, past, turned } = meet(RIGHT, thenOf(RIGHT.from).route, thenOf(RIGHT.from).s, 60);
    expect(turned).toBeLessThan(past);
    expect(slowB, "slowed, not stopped").toBeGreaterThan(3);
  });

  it("waits for one 4 s off on a faster street, which keeps its pace: Aleja Tysiąclecia's, 38 m off as it comes to its turn", () => {
    const { slowA, slowB, past, turned, pace } = meet(FAST, thenOf(FAST.from).route, thenOf(FAST.from).s, 74);
    expect(pace).toBeGreaterThan(12);
    expect(slowA).toBeLessThan(0.1);
    expect(slowB).toBeGreaterThan(pace * 0.9);
    expect(turned).toBeGreaterThan(past);
  });

  it("does not wait for one still far down the street", () => {
    const { slowA, turned, past } = meet(RIGHT, thenOf(RIGHT.from).route, thenOf(RIGHT.from).s, 75);
    expect(slowA).toBeGreaterThan(1);
    expect(turned).toBeLessThan(past);
  });

  it.each([32, 48])("turning left from Sądowa gives way to one %i m off in the lane it crosses", (gap) => {
    const lane = TRAFFIC_ROUTES[LEFT.from]!;
    const end = pointAt(lane.points, ownEnd(lane));
    const crossed = TRAFFIC_ROUTES.findIndex((r, i) => r.use === "cars" && i !== thenOf(LEFT.from).route && i !== LEFT.from && projectOn(r.points, end.x, end.z).d < 6);
    const at = projectOn(TRAFFIC_ROUTES[crossed]!.points, end.x, end.z).s;
    expect(at).toBeGreaterThan(40);
    const { slowB, turned, past, pace } = meet(LEFT, crossed, at, gap);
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

describe("who turns out of its lane's end, and who goes first (G-2288)", () => {
  const lane = TRAFFIC_ROUTES[RIGHT.from]!;
  const half = { l: 2.2, w: 0.9, h: 0.75 };
  const at = (id: number, route: number, s: number, v: number): Car => {
    const p = lanePose(TRAFFIC_ROUTES[route]!, s);
    return { id, position: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, vehicle: { route, s, v, aside: 0, index: 0, half } } as unknown as Car;
  };
  const turn = ownEnd(lane);
  const on = thenOf(RIGHT.from);

  it("from where its nose comes onto the turn, and only on the turn its lane ends in", () => {
    expect(turnsOut(at(1, RIGHT.from, turn - 12, 4), 12 - half.l - 0.1)).toBe(false);
    expect(turnsOut(at(1, RIGHT.from, turn - 12, 4), 12 - half.l + 0.1)).toBe(true);
    // Along the street itself, at a turn short of its end, and on the avenue's straight way on: none.
    expect(turnsOut(at(1, on.route, on.s, 8), 10)).toBe(false);
    const early = lane.turns![0]!;
    expect(early[1]).toBeLessThan(turn - 20);
    expect(turnsOut(at(1, RIGHT.from, early[0], 4), 3)).toBe(false);
    const straight = TRAFFIC_ROUTES.findIndex((r) => r.then && r.then.s > 0 && r.turns?.length && r.turns.at(-1)![1] < r.length - 5);
    expect(straight).toBeGreaterThanOrEqual(0);
    expect(turnsOut(at(1, straight, TRAFFIC_ROUTES[straight]!.length - 2, 8), 1)).toBe(false);
  });

  it("gives way, the nearer and the lower id as it is; standing however near, but not with its body in the way", () => {
    const [out, along] = [at(1, RIGHT.from, turn - 1, 2), at(2, on.route, on.s - 20, 8)];
    expect(goesFirst(out, 4, along, 15)).toBe(false);
    expect(goesFirst(along, 15, out, 4)).toBe(true);
    // Read where they meet, not where it is: 5 m before its turn it gives way for there already.
    const comes = at(1, RIGHT.from, turn - 5, 2);
    expect(goesFirst(comes, 5, along, 15)).toBe(false);
    expect(goesFirst(along, 15, comes, 5)).toBe(true);
    const stands = at(1, RIGHT.from, turn + 1, 0);
    expect(goesFirst(stands, 0.9, along, 15)).toBe(false);
    expect(goesFirst(along, 15, stands, 0.9)).toBe(true);
    expect(goesFirst(stands, 0, along, 15)).toBe(true);
    expect(goesFirst(along, 15, stands, 0)).toBe(false);
    // Too late to stop, it goes on.
    const rolls = at(1, RIGHT.from, turn + 1, 2);
    expect(goesFirst(rolls, 0.9, along, 15)).toBe(true);
    expect(goesFirst(along, 15, rolls, 0.9)).toBe(false);
    expect(bodiesMeet(stands, 10, along, 30)).not.toBeNull();
  });
});
