import { type DriveInput, type VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import { v3 } from "../src/world/vehicle/frame";
import { newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/car-ground";

/*
 * A tyre's slip angle off the ground (G-1183): the relaxed slip angle is the tread's sideways
 * deflection over the relaxation length, and a wheel in the air carries no load, so no deflection.
 * Kept from the slide or the fall before, it pushed the car set down still and with no throttle
 * sideways at up to 1.2 m/s, some 0.9 m (a sedan, 1.4 rad), as G-1158's car set back on its wheels.
 */

const DT = 1 / 60;
const FLAT: CarGround = { heightAt: () => 0 };
/** Someone at its wheel, off the pedals; `null` nobody (parked, on the handbrake). */
const HELD: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
/** The most a car dropped straight down onto the flat may drift on it (m) and still move after (m/s). */
const DRIFT = 0.05;
const STILL = 0.02;

/** A `model` settled on the flat, lifted `lift` m with its wheels' slip angles `alpha`, dropped and left for 4 s. */
const dropped = (model: VehicleModel, alpha: readonly number[], lift: number, input: DriveInput | null) => {
  const car = newCar(model, 0, 0, 0, 0);
  for (let t = 0; t < 2; t += DT) driveCar(car, HELD, FLAT, DT);
  car.wheels.forEach((w, i) => (w.alpha = alpha[i]!));
  const from = { ...car.pos };
  car.pos = v3(from.x, from.y + lift, from.z);
  let fastest = 0;
  for (let t = 0; t < 4; t += DT) {
    driveCar(car, input, FLAT, DT);
    fastest = Math.max(fastest, Math.hypot(car.vel.x, car.vel.z));
  }
  return { drift: Math.hypot(car.pos.x - from.x, car.pos.z - from.z), fastest, end: Math.hypot(car.vel.x, car.vel.z) };
};

describe("a tyre's slip angle in the air (G-1183)", () => {
  it.each([
    ["sedan", [1.4, 1.4, 1.4, 1.4], HELD],
    ["sedan", [1.4, 1.4, 1.4, 1.4], null],
    ["hatchback", [1, 1, 1, 1], HELD],
    ["datsun", [1.4, 1.4, 1.4, 1.4], null],
    ["van", [-0.8, -0.8, 0, 0], HELD],
    ["van", [0.3, 0.3, 0.3, 0.3], null],
  ] as const)("a %s dropped 0.4 m straight down with slip angles %o kept from before (input %o) stands where it lands", (model, alpha, input) => {
    const r = dropped(model, alpha, 0.4, input);
    expect(r.drift, `fastest ${r.fastest.toFixed(3)} m/s`).toBeLessThan(DRIFT);
    expect(r.end).toBeLessThan(STILL);
  });
});
