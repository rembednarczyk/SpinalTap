import { describe, expect, it } from "vitest";
import { type Entity, Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { bodyMeetsCar } from "../src/systems/traffic-bodies";
import { roomBeforeStanding } from "../src/systems/traffic-player-cars";
import type { Vehicle } from "../src/systems/traffic-yield";
import { embody } from "../src/systems/police-unit-body";
import { lanePath } from "../src/world/police-lanes";
import { patrolBeats, patrolId } from "../src/world/police-patrol";
import { crewSeats } from "../src/world/police-seats";
import { PARKED_INPUT, type PoliceUnit } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { v3 } from "../src/world/vehicle/frame";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import type { CarState } from "../src/world/vehicle/state";
import { carAt, teleportPlayer } from "./helpers";
import { hitsOf } from "./crash-pace-scene";
import { ctxOf, hunted, tenOClock } from "./police-crew-scene";

/*
 * One of the traffic coming into Turystyczna round the sharp corner at its lane's end there, and a car standing beside that lane
 * (G-2151): its nose swings out by its half length, past the lane's width it looked along. It ran into a unit that stood there
 * to let it by at 10.6 m/s (18 kJ), and so into any car with physics.
 */

const JOINS = 95;
const LANE = TRAFFIC_ROUTES[JOINS]!;
/** The corner, along the lane (m), and where the unit stood by it: its middle and heading. */
const CORNER = 281.9;
const STOOD = { x: 2460.4, z: 244.9, yaw: 2.32 };
/** A hit from this many joules on is one: a touch below it leaves no mark. */
const TOUCH = 200;

/** A sedan with physics standing there, or `on` m off along its heading and `up` m higher, at `v` m/s along it. */
const sedan = (sim: Simulation, { on = 0, up = 0, v = 0, damage = 0 } = {}): Entity & { car: CarState } => {
  const g = ground(STOOD.x + Math.sin(STOOD.yaw) * on, STOOD.z + Math.cos(STOOD.yaw) * on, 0);
  const at = { ...g, y: g.y + up };
  const car = carAt(sim, "sedan", g.x, g.z, STOOD.yaw);
  Object.assign(car, { damage, vel: v3(Math.sin(STOOD.yaw) * v, 0, Math.cos(STOOD.yaw) * v) });
  return sim.world.add({ id: nextCarId(sim.world), position: at, prevPosition: at, yaw: STOOD.yaw, prevYaw: STOOD.yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Entity & { car: CarState };
};

/** A unit of Tessen's parked there at a call, its crew in it or `dead`. */
const unit = (sim: Simulation, dead = false): PoliceUnit => {
  const points = [30, 20, 10, 0].map((d) => [STOOD.x - Math.sin(STOOD.yaw) * d, STOOD.z - Math.cos(STOOD.yaw) * d] as const);
  const path = lanePath(points, points.map(() => 10));
  const { unit } = patrolBeats()[0]!;
  const u: PoliceUnit = { unit, id: patrolId(unit), call: { at: { x: STOOD.x, y: 0, z: STOOD.z }, kind: "secure", seconds: 600 }, stage: "engage", path, along: path.length, left: 600, stuck: 0, ghost: 0, unseen: 0, aside: 0, blocked: 0, input: PARKED_INPUT, crew: [], seats: crewSeats(dead ? 0 : 2), acts: [] };
  sim.session.police.units.push(u);
  embody(ctxOf(sim), u, 0);
  return u;
};

const OTHERS = {
  "her car left there": (sim: Simulation) => sedan(sim).id,
  "a wrecked one": (sim: Simulation) => sedan(sim, { damage: 1 }).id,
  "a unit parked on its call": (sim: Simulation) => unit(sim).id,
  "one its crew left for good": (sim: Simulation) => unit(sim, true).id,
};

describe("the traffic round a sharp corner, a car standing beside its lane (G-2151)", () => {
  it.each(Object.entries(OTHERS))("stops short of %s", (_, put) => {
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 4 }, undefined, "off", "low");
    const p = lanePose(LANE, CORNER - 20, -12);
    teleportPlayer(sim, ground(p.x, p.z, 0.05), 0);
    sim.step();
    const id = put(sim);
    const hits = hitsOf(sim);
    // Held up longer it would jump back onto its timetable.
    for (let i = 0; i < 7.5 * 60; i++) sim.step();
    expect(hits.filter((h) => (h.vehicleId === id || h.other === id) && h.energy > TOUCH)).toEqual([]);
    const first = (sim.world.with("vehicle").entities as Vehicle[]).filter((v) => v.vehicle.route === JOINS && v.vehicle.s < CORNER).sort((a, b) => b.vehicle.s - a.vehicle.s)[0]!;
    expect(first.vehicle.v).toBe(0);
    expect(CORNER - first.vehicle.s).toBeLessThan(4);
  });
});

/** A sedan this far on along its heading stands across more of the lane (m): the vehicle meets it sooner. */
const NEAR = 2;

describe("a vehicle's body against a car standing beside its lane (G-2151)", () => {
  /** A sedan of the traffic `back` m short of the corner, off the traffic's own list. */
  const comes = (sim: Simulation, back: number): Vehicle => {
    const pose = lanePose(LANE, CORNER - back);
    const at = { x: pose.x, y: ground(STOOD.x, STOOD.z, 0).y, z: pose.z };
    return { id: 1, position: at, prevPosition: at, yaw: pose.yaw, prevYaw: pose.yaw, velocity: { x: 0, y: 0, z: 0 }, vehicle: { route: JOINS, index: 0, guest: false, half: { l: 2.23, w: 0.92 }, s: CORNER - back, v: 10, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage: 0 } } as unknown as Vehicle;
  };
  const most = (back: number, reach: number, over: Parameters<typeof sedan>[1] = {}, heat = false): number => {
    const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
    sedan(sim, over);
    if (heat) hunted(sim, { x: 0, y: 0, z: 0 });
    return roomBeforeStanding(ctxOf(sim), comes(sim, back), reach, 6);
  };

  it("brakes to stop a metre short of where its nose would swing into it, as far on as it reads", () => {
    const v = comes(Simulation.fromSnapshot(tenOClock(), undefined, "off", "off"), 12);
    const at = bodyMeetsCar(v, 25, { ...STOOD, half: { l: 2.3, w: 0.95 } })!;
    expect(at).toBeGreaterThan(11);
    expect(at).toBeLessThan(12.5);
    expect(most(12, 25)).toBeCloseTo(Math.sqrt(12 * (at - 1)), 0);
    expect(most(12, 9)).toBe(Infinity);
    expect(most(0.9, 25)).toBe(0);
    // Its nose in it already, it drives on out of there.
    expect(bodyMeetsCar(comes(Simulation.fromSnapshot(tenOClock(), undefined, "off", "off"), 0.3), 25, { ...STOOD, half: { l: 2.3, w: 0.95 } })).toBeNull();
  });

  it("reads one near the end of its reach, 40 m on", () => {
    expect(most(40, 41)).toBeGreaterThan(15);
    expect(most(40, 41)).toBeLessThan(Infinity);
    expect(most(40, 38)).toBe(Infinity);
  });

  it("of two standing there it stops short of the one it would meet first, whichever stood there first", () => {
    const both = (...on: readonly number[]): number => {
      const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
      for (const at of on) sedan(sim, { on: at });
      return roomBeforeStanding(ctxOf(sim), comes(sim, 12), 25, 6);
    };
    const [near, far] = [both(NEAR), both(0)];
    expect(far - near).toBeGreaterThan(0.5);
    expect(far).toBeLessThan(Infinity);
    expect([both(NEAR, 0), both(0, NEAR)]).toEqual([near, near]);
  });

  it("reads one coming to rest, under 3 m/s, where it will stand; one driving, on another level or clear of its nose, not", () => {
    // 0.7 m short of its place, rolling on to it: at 2.9 m/s it comes to rest 0.7 m on.
    expect(most(12, 25, { on: -0.7 })).toBe(Infinity);
    expect(most(12, 25, { on: -0.7, v: 2.9 })).toBeLessThan(Infinity);
    expect(most(12, 25, { on: -1.5, v: 2.9 })).toBe(Infinity);
    expect(most(12, 25, { v: 2.9 })).toBeLessThan(Infinity);
    expect(most(12, 25, { v: 3.1 })).toBe(Infinity);
    expect(most(12, 25, { up: 1.9 })).toBeLessThan(Infinity);
    expect(most(12, 25, { up: 2.1 })).toBe(Infinity);
  });

  it("a unit of Tessen's on its hunt it reads as ever, her car then too", () => {
    const by = (heat: boolean): number => {
      const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
      unit(sim);
      if (heat) hunted(sim, { x: 0, y: 0, z: 0 });
      return roomBeforeStanding(ctxOf(sim), comes(sim, 12), 25, 6);
    };
    expect([by(false) < Infinity, by(true)]).toEqual([true, Infinity]);
    expect(most(12, 25, {}, true)).toBeLessThan(Infinity);
  });
});
