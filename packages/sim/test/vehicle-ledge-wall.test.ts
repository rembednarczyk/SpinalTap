import { type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { UP, toWorld } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

/*
 * G-1180: a car at full throttle along the face of a ledge, its side at the face, rolled over and over
 * (the verifier's trace of #1492: a datsun off a 2.46 m ledge at 45° rolled every 50 m or so along its foot).
 * Gone on main: these are runs that rolled on b9ace2be (#1492), 2 to 23 times, one of them to NaN.
 */

const DT = 1 / 60;
const FULL = { throttle: 1, brake: 0, steer: 0, handbrake: false } as const;
/** It rolled over: its roof's up under this (a side's 73°), having stood over `STOOD` since its last roll. */
const ROLLED = 0.3;
const STOOD = 0.8;

/** How often the car rolls over in `seconds` at full throttle; Infinity once its state is not finite. */
const rolls = (car: CarState, ground: CarGround, seconds: number): number => {
  let n = 0;
  let stood = true;
  for (let i = 0; i < seconds * 60; i++) {
    driveCar(car, FULL, ground, DT);
    if (![car.pos.x, car.pos.y, car.pos.z, car.q.w].every(Number.isFinite)) return Infinity;
    const up = toWorld(car.q, UP).y;
    if (stood && up < ROLLED) n++;
    stood = up < ROLLED ? false : stood || up > STOOD;
  }
  return n;
};

describe("G-1180: a car at full throttle along a ledge's face does not roll over", () => {
  // On the lower level by the face (along x at z = 0, the upper level at z < 0), its side `gap` m off it,
  // heading along it toed `toe`° in, from rest, 30 s.
  const ALONG: readonly [VehicleModel, number, number, number][] = [
    ["datsun", 2.46, 0.8, 2],
    ["datsun", 3.7, 0.8, 0],
    ["hatchback", 2.46, 0.8, 0],
    ["hatchback", 3.7, 0.8, 2],
    ["hatchback", 3.7, 0.3, 5],
    ["sedan", 3.7, 0.8, 5],
  ];
  it.each(ALONG)("%s by a %s m face, its side %s m off it, toed in %s°: no roll in 30 s", (model, drop, gap, toe) => {
    const ground: CarGround = { heightAt: (_x, z) => (z < 0 ? 0 : -drop) };
    const car = newCar(model, 0, -drop, vehicleSpec(model).half.x + gap, Math.PI / 2 + (toe * Math.PI) / 180);
    expect(rolls(car, ground, 30)).toBe(0);
  });

  // Off the upper level: heading `yaw` off +z, the edge `edge` m off it along `deg`, 120 s; the fall may roll it once.
  const OFF: readonly [VehicleModel, number, number, number, number][] = [
    ["datsun", 45, 0, 2.46, 0.62],
    ["datsun", 45, 0, 3.08, 0.35],
    ["hatchback", 30, 0.4, 3.08, 0.89],
    ["van", 90, 0.4, 3.08, 0.35],
  ];
  it.each(OFF)("%s off a ledge at %s° yaw %s, %s m down, edge %s m: at most the fall's roll in 120 s", (model, deg, yaw, drop, edge) => {
    const a = (deg * Math.PI) / 180;
    const ground: CarGround = { heightAt: (x, z) => (x * Math.cos(a) + z * Math.sin(a) > edge ? -drop : 0) };
    expect(rolls(newCar(model, 0, 0, 0, yaw), ground, 120)).toBeLessThanOrEqual(1);
  });
});
