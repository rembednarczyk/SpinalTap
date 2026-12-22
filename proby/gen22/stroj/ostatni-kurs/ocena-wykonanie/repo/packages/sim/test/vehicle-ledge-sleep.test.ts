import type { VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { UP, toWorld } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

/*
 * G-1182: a car over a ledge stayed hung on it: nobody at its wheel, it slept on its belly on the edge, its
 * wheels in the air, or leant some 40° on its side over it, not counted as overturned and so never turned
 * back onto its wheels; at full throttle it hung on the edge for good. Gone on main: these are runs that
 * hung on b9ace2be (#1492), from the reports of G-1158 round 5 and its verification (v1492d).
 */

const DT = 1 / 60;
const FULL = { throttle: 1, brake: 0, steer: 0, handbrake: false } as const;
/** It stands: its roof's up over this (18°), as `vehicle-righting` reads a car back on its wheels. */
const STANDS = 0.95;
/** The longest it may stand still and tilted at full throttle (s): a turn back waits 3 s, the hung car 118 s. */
const HUNG = 30;

const up = (car: CarState): number => toWorld(car.q, UP).y;
const standing = (car: CarState): boolean => up(car) > STANDS && car.wheels.every((w) => w.contact !== null);

describe("G-1182: a car over a ledge does not stay hung on it", () => {
  // Nobody at its wheel, a ledge `drop` m down ahead (its edge `edge` m before its centre) or aside, 20 s.
  const IDLE: readonly [VehicleModel, "front" | "side", number, number][] = [
    ["sedan", "front", 1, 1.2],
    ["sedan", "side", 1, 0.2],
    ["sedan", "side", 1, 0.5],
    ["sedan", "side", 1, 0.8],
    ["hatchback", "front", 1, 1.2],
    ["van", "side", 1.25, 0.5],
    ["datsun", "front", 1.25, 1],
  ];
  it.each(IDLE)("%s with the ledge %s, %s m down, edge %s m: asleep on its wheels in 20 s", (model, kind, drop, edge) => {
    const ground: CarGround = { heightAt: (x, z) => ((kind === "front" ? z : x) > edge ? -drop : 0) };
    const car = newCar(model, 0, 0, 0, 0);
    for (let i = 0; i < 20 * 60; i++) driveCar(car, null, ground, DT);
    expect({ asleep: car.asleep, standing: standing(car) }).toEqual({ asleep: true, standing: true });
  });

  // At full throttle, its edge `edge` m ahead of its centre over a ledge `drop` m down, 120 s.
  const DRIVEN: readonly [VehicleModel, number, number][] = [
    ["sedan", 1.75, 0.15],
    ["sedan", 1.25, 1.15],
    ["van", 1.75, 0.15],
  ];
  it.each(DRIVEN)("%s at full throttle %s m down past an edge %s m ahead: never hung 30 s still and tilted", (model, drop, edge) => {
    const ground: CarGround = { heightAt: (_x, z) => (z > edge ? -drop : 0) };
    const car = newCar(model, 0, 0, 0, 0);
    let hung = 0;
    let longest = 0;
    for (let i = 0; i < 120 * 60; i++) {
      driveCar(car, FULL, ground, DT);
      const still = Math.hypot(car.vel.x, car.vel.y, car.vel.z) < 0.3;
      hung = still && !standing(car) ? hung + DT : 0;
      longest = Math.max(longest, hung);
    }
    expect(longest).toBeLessThan(HUNG);
  });
});
