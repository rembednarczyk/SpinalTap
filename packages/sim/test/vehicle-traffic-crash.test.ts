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
 * equal cars head on at 50 km/h each damage hers as a wall at 50 does, and a heavier one head on the more.
 */
type Car = Entity & { car: CarState };
type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const LANE_X = 48;

interface Crash {
  /** Her car's damage after the crash, the energies of its hits with the vehicle, and those of a wall at `kmh`. */
  damage: number;
  hits: number[];
  wall: number;
}

/**
 * Her `sedan` sent north at `kmh` along the floor's east side, a vehicle `model` of the traffic driving at `theirs`
 * km/h `gap` m ahead (north, or head on south with `head`), moved along its heading each step as the traffic drives.
 */
const crash = (kmh: number, model: VehicleModel, theirs: number, gap: number, head: boolean): Crash => {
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
    vehicle: { route: 0, index: 0, guest: false, half, s: 0, v, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null },
  }) as Vehicle;
  const hits: number[] = [];
  sim.bus.on("VehicleHit", (h) => {
    if (h.vehicleId === e.id && h.other === id) hits.push(h.energy);
  });
  for (let i = 0; i < 120; i++) {
    // Kinematic, as the traffic drives (ADR-0050): on along its heading, whatever it hit.
    vehicle.position = { x: vehicle.position.x + Math.sin(yaw) * v * SIM_DT, y: vehicle.position.y, z: vehicle.position.z + Math.cos(yaw) * v * SIM_DT };
    sim.step();
  }
  return { damage: e.car.damage, hits, wall: wallEnergy("sedan", kmh / 3.6) / wreckEnergy("sedan") };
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
    expect(equal.damage).toBeGreaterThan(0.85 * equal.wall);
    expect(equal.damage).toBeLessThan(1.02 * equal.wall);
    // Head on into a 3.2 t delivery van: her share mB / (mA + mB) of ½ μ (100 km/h)², some twice a wall's at 50.
    const van = crash(50, "delivery", 50, 3, true);
    expect(van.damage).toBeGreaterThan(1.6 * equal.damage);
    expect(van.damage).toBeLessThan(2.4 * equal.damage);
  });
});
