import { type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import { type Depth, deepestIn } from "./car-rules-drive";

/*
 * G-1179: a car at full throttle by a ledge 2.5-3.7 m tall went under its lower floor (the verifier's probe of
 * #1492: 92 runs of 1152, NaN in 6). Driven back along its lower level into the foot of the face, a wheel by the
 * face took the face's level normal and the car sank under the floor, then on through it. Gone on main (the
 * floor's points in every row, G-1195 #1542, and the body's contacts after it): these are runs that broke on
 * 29940ee0 (its centre 0.7-1559 m under the lower floor, or NaN), all 9 red before #1542 and 2 still at it,
 * measured as `vehicle-rules` measures the body (its floor's and roof's points in the solid, a kerb's 0.25 m).
 */

/** The most a point of the body may be in the ground (m), as `vehicle-rules` 1. Main: 0.035. */
const GROUND_DEEP = 0.25;
const DT = 1 / 60;
const FULL = { throttle: 1, brake: 0, steer: 0, handbrake: false } as const;

/** A ledge `drop` m down past the line `x cos a + z sin a = edge` (a = `deg`): its upper level at 0, its lower at -drop. */
const ledge = (drop: number, deg: number, edge: number): { ground: CarGround; depth: Depth } => {
  const a = (deg * Math.PI) / 180;
  const past = (x: number, z: number): number => x * Math.cos(a) + z * Math.sin(a) - edge;
  return {
    ground: { heightAt: (x, z) => (past(x, z) > 0 ? -drop : 0) },
    // Under the upper level the nearer of its top and its face, under the lower its floor.
    depth: (x, y, z) => Math.max(0, past(x, z) > 0 ? -drop - y : Math.min(-y, -past(x, z))),
  };
};

/** The deepest the car's body goes in the ground over `seconds` at full throttle; Infinity once its state is not finite. */
const deepestRun = (car: CarState, ground: CarGround, depth: Depth, seconds: number): number => {
  let deepest = 0;
  for (let i = 0; i < seconds * 60; i++) {
    driveCar(car, FULL, ground, DT);
    if (![car.pos.x, car.pos.y, car.pos.z, car.q.w, car.vel.y].every(Number.isFinite)) return Infinity;
    deepest = Math.max(deepest, deepestIn(depth, car));
  }
  return deepest;
};

describe("G-1179: a car at full throttle by a tall ledge stays over its lower floor", () => {
  // Off the upper level: the car at the origin heading `yaw` off +z, the ledge's edge `edge` m off it along `deg` (90 ahead, 0 aside), 40 s.
  const OFF: readonly [VehicleModel, number, number, number, number][] = [
    ["sedan", 45, 0, 2.46, 0.62],
    ["sedan", 30, 0.4, 3.08, 0.08],
    ["sedan", 90, 0.4, 3.08, 1.16],
    ["sedan", 75, 0.4, 3.08, 0.08],
  ];
  it.each(OFF)("%s off the ledge at %s° yaw %s, %s m down, edge %s m: its body over the floor and finite for 40 s", (model, deg, yaw, drop, edge) => {
    const { ground, depth } = ledge(drop, deg, edge);
    expect(deepestRun(newCar(model, 0, 0, 0, yaw), ground, depth, 40)).toBeLessThan(GROUND_DEEP);
  });

  // Back at the face: on the lower level, its front `off` m from the face, heading at it `deg` off square at `speed` m/s, 6 s.
  const BACK: readonly [VehicleModel, number, number, number, number][] = [
    ["sedan", 3.1, 7, 33, 1],
    ["hatchback", 3.1, 10, 15, 1],
    ["hatchback", 3.7, 3, 15, 1],
    ["hatchback", 3.7, 15, 15, 1],
    ["datsun", 3.7, 3, 33, 2.5],
  ];
  it.each(BACK)("%s %s m down into the face's foot %s° off square at %s m/s from %s m: its body over the floor", (model, drop, deg, speed, off) => {
    const { ground, depth } = ledge(drop, 90, 0);
    const yaw = Math.PI - (deg * Math.PI) / 180;
    const car = newCar(model, 0, -drop, off + vehicleSpec(model).half.z, yaw);
    car.vel = v3(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed);
    expect(deepestRun(car, ground, depth, 6)).toBeLessThan(GROUND_DEEP);
  });
});
