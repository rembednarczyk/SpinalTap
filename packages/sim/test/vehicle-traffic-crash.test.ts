import { type VehicleModel, bodySpec, wallEnergy, wreckEnergy } from "@seki/core";
import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import { SIM_DT } from "../src/step-rate";
import type { Entity } from "../src/world/components";
import { halfSize } from "../src/world/traffic";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { FLOOR, FLOOR_START, floorAt } from "./fixtures/determinism-floor";
import { teleportPlayer } from "./helpers";

/*
 * A car into a vehicle of the traffic (ADR-0130 stage 2), on the determinism test's floor, east of its buildings: the
 * hit counts the speed relative to the vehicle (its `v` along its heading), and the car takes its share of the
 * crash's energy by the masses of the two bodies, so running into a car driving 45 km/h at 50 does no damage, two
 * equal cars head on at 50 km/h each damage hers as a wall at 50 does, and a heavier one head on the more. Her change
 * of speed is shared alike (the user's decision of 18.12): head on into an equal car she is left about still, not
 * thrown back at 65 km/h as off a wall coming at 50.
 */
type Car = Entity & { car: CarState };
type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const LANE_X = 48;

interface Crash {
  /** Her car's damage after the crash, the energies of its hits with the vehicle, and those of a wall at `kmh`. */
  damage: number;
  hits: number[];
  wall: number;
  /** Her speed (km/h) along her heading, north, at the end of the step of the first hit: below zero, backwards. */
  after: number;
  /** The distance (m) between the two bodies' centres at the end of that step and of each of the 10 after it. */
  gaps: number[];
}

/**
 * Her `sedan` sent north at `kmh` along the floor's east side, a vehicle `model` of the traffic driving at `theirs`
 * km/h `gap` m ahead (north, or head on south with `head`), moved along its heading each step as the traffic drives.
 */
const run = (kmh: number, model: VehicleModel, theirs: number, gap: number, head: boolean): Crash => {
  const sim = Simulation.create({ seed: 7, chunks: FLOOR, crowd: "off", traffic: "off" });
  teleportPlayer(sim, FLOOR_START);
  sim.step();
  const at = floorAt(LANE_X, -50);
  const car = newCar("sedan", at.x, 0, at.z, 0);
  car.vel = { x: 0, y: 0, z: kmh / 3.6 };
  const e = sim.world.add({ id: nextCarId(sim.world), position: { ...at }, prevPosition: { ...at }, yaw: 0, prevYaw: 0, pitch: 0, velocity: { x: 0, y: 0, z: 0 }, view: { kind: "vehicle", model: "sedan", tint: 0 }, car }) as Car;
  const half = halfSize(model);
  const there = floorAt(LANE_X, -50 + bodySpec("sedan").half.z + half.l + gap);
  const yaw = head ? Math.PI : 0;
  const v = theirs / 3.6;
  const id = e.id + 1;
  const vehicle = sim.world.add({
    id,
    position: { ...there },
    prevPosition: { ...there },
    yaw,
    prevYaw: yaw,
    pitch: 0,
    view: { kind: "vehicle", model, tint: 0 },
    velocity: { x: 0, y: 0, z: head ? -v : v },
    vehicle: { route: 0, index: 0, guest: false, half, s: 0, v, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage: 0 },
  }) as Vehicle;
  const hits: number[] = [];
  sim.bus.on("VehicleHit", (h) => {
    if (h.vehicleId === e.id && h.other === id) hits.push(h.energy);
  });
  let after = Number.NaN;
  const gaps: number[] = [];
  for (let i = 0; i < 120; i++) {
    // Kinematic, as the traffic drives (ADR-0050): on along its heading, whatever it hit.
    vehicle.position = { x: vehicle.position.x + Math.sin(yaw) * v * SIM_DT, y: vehicle.position.y, z: vehicle.position.z + Math.cos(yaw) * v * SIM_DT };
    sim.step();
    if (hits.length > 0 && Number.isNaN(after)) after = e.car.vel.z * 3.6;
    if (hits.length > 0 && gaps.length < 11) gaps.push(Math.hypot(vehicle.position.x - e.car.pos.x, vehicle.position.z - e.car.pos.z));
  }
  return { damage: e.car.damage, hits, wall: wallEnergy("sedan", kmh / 3.6) / wreckEnergy("sedan"), after, gaps };
};

/** Each crash run once for the file's tests (a world on the floor some seconds to make). */
const runs = new Map<string, Crash>();
const crash = (kmh: number, model: VehicleModel, theirs: number, gap: number, head: boolean): Crash => {
  const key = [kmh, model, theirs, gap, head].join();
  const done = runs.get(key) ?? run(kmh, model, theirs, gap, head);
  runs.set(key, done);
  return done;
};

describe("a car into a vehicle of the traffic (ADR-0130 stage 2)", () => {
  it("does no damage running at 50 km/h into a car driving 45 km/h, 5 km/h under a hit", () => {
    const rear = crash(50, "sedan", 45, 0.05, false);
    // It touched the car ahead (heard), but at the speed between them, under `HIT_SPEED`.
    expect(rear.hits.length).toBeGreaterThan(0);
    expect(rear.damage).toBe(0);
  });

  it("damages hers head on at 50 + 50 km/h as a wall at 50 does, and the more against a heavier vehicle", () => {
    const equal = crash(50, "sedan", 50, 3, true);
    expect(equal.hits.length).toBeGreaterThan(0);
    // A wall at 50 km/h: (50 / 87.6)², some 0.33; the closing speed is that of the step of the hit, a little under.
    const first = (c: Crash): number => (c.hits[0] ?? 0) / wreckEnergy("sedan");
    expect(first(equal)).toBeGreaterThan(0.85 * equal.wall);
    expect(first(equal)).toBeLessThan(1.02 * equal.wall);
    // The vehicle drives on (kinematic until stage 3) and pushes her still car on: a few hits after, at the speed
    // she has not taken, some a sixth of the crash's.
    expect(equal.damage).toBeLessThan(1.25 * equal.wall);
    // Head on into a 3.2 t delivery van: her share mB / (mA + mB) of ½ μ (100 km/h)², some twice a wall's at 50.
    const van = crash(50, "delivery", 50, 3, true);
    expect(first(van)).toBeGreaterThan(1.6 * first(equal));
    expect(first(van)).toBeLessThan(2.4 * first(equal));
    expect(van.damage).toBeLessThan(1.25 * 2.4 * equal.wall);
  });

  it("changes her speed by the masses: about still off an equal car head on, back slower than 50 km/h off a van", () => {
    // 50 + 50 km/h into a sedan: 1.15 (a wall's bounce) of half the 100 km/h between them, some 7.5 km/h back (it was
    // 65 against the vehicle as a wall, and 7.5 against a vehicle standing before stage 2).
    const equal = crash(50, "sedan", 50, 3, true);
    expect(equal.after).toBeLessThan(-4);
    expect(equal.after).toBeGreaterThan(-11);
    // Into a 3.2 t delivery van: 1.15 of 3.2 / 4.55 of 100 km/h less her 50, some 31 km/h back.
    const van = crash(50, "delivery", 50, 3, true);
    expect(van.after).toBeLessThan(-26);
    expect(van.after).toBeGreaterThan(-37);
    // Running at 50 into a car driving 45: left at a wall's bounce off it, 0.15 of the 5 km/h under its speed (G-1656).
    const rear = crash(50, "sedan", 45, 0.05, false);
    expect(rear.after).toBeGreaterThan(44);
    expect(rear.after).toBeLessThan(50);
    // Never into the vehicle driving on: the bodies no closer in the steps after the hit than the push left them.
    for (const c of [equal, van, rear]) for (const g of c.gaps) expect(g).toBeGreaterThan(c.gaps[0]! - 0.005);
  });

  it("parts the bodies after the hit: running at 60 km/h into a car driving 30, she does not follow it into its back (G-1656)", () => {
    // By the masses alone she would drive on at 60 − 1.15 · 15 km/h, faster than the car ahead, into it again each
    // step; it drives on as it did (kinematic, ADR-0050), so she leaves it at a wall's bounce off it, 0.15 of the
    // 30 km/h between them under its speed (some 25.5 km/h), and they part.
    const rear = crash(60, "sedan", 30, 0.05, false);
    expect(rear.hits).toHaveLength(1);
    expect(rear.after).toBeLessThan(27);
    expect(rear.after).toBeGreaterThan(24);
    expect(rear.gaps.at(-1)!).toBeGreaterThan(rear.gaps[0]! + 0.01);
  });
});

