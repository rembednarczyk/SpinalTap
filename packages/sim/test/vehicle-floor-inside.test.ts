import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import { floorUnder } from "../src/world/vehicle/body-ground";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { toWorld, v3 } from "../src/world/vehicle/frame";
import { newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

/*
 * The floor's points between its sides, in the rows between its front, middle and back rows (ADR-0120
 * E1, `INSIDE` in `body-ground.ts`): they meet the ground only where it rises over the row's lower end
 * by more than 5 cm. Each in the contacts, they rolled cars over in a ditch that main drove through
 * (`pnpm car:probe ditch`: 16 -> 88 on their side); left out where the ground rises between the sides,
 * a bump under the floor went into it unseen (G-1254).
 */

const DT = 1 / 60;
const HELD: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

/** The middle of three (a seed's median, CLAUDE.md: a threshold of a simulation over three seeds). */
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[1]!;

/** A ditch across the way 10 m ahead (steep sides, a flat bottom), `depth` deep and `len` long, as `car:probe ditch`'s. */
const ditch = (depth: number, len: number): CarGround => ({
  heightAt: (_x, z) => (z < 10 || z > 10 + len ? 0 : -depth * Math.min(1, 3 * Math.sin(((z - 10) / len) * Math.PI))),
});

/** `model` from `speed` m/s straight at `g`, `dx` m off its middle and `yaw` rad askew, 4 s at half throttle: its least up. */
const leastUp = (model: VehicleModel, g: CarGround, speed: number, [dx, yaw]: readonly [number, number]): number => {
  const spec = vehicleSpec(model);
  const car = newCar(model, dx, 0, 0, yaw);
  for (const w of car.wheels) {
    w.compression = staticSag(spec);
    w.omega = speed / spec.wheelRadius;
  }
  const ahead = toWorld(car.q, v3(0, 0, 1));
  car.vel = v3(ahead.x * speed, 0, ahead.z * speed);
  let least = 1;
  for (let i = 0; i < 60 * 4; i++) {
    driveCar(car, { ...HELD, throttle: 0.5 }, g, DT);
    least = Math.min(least, toWorld(car.q, v3(0, 1, 0)).y);
  }
  return least;
};

describe("the floor's points between its sides over a ditch (ADR-0120 E1)", () => {
  // The probe's straight start and its first mirror pair. Every point of the floor in the contacts, the
  // sedan rolled onto its side from all 9 of the probe's starts, the delivery van from 6; with `INSIDE`
  // at 0, the ditch's rim crossed askew let them back in and both rolled again.
  const SEEDS = [
    [0, 0],
    [0.013, 0.02],
    [-0.013, -0.02],
  ] as const;

  it.each([
    ["sedan", 0.45, 8, 25],
    ["delivery", 0.6, 7, 25],
  ] as const)("a %s drives through a %f m ditch %f m long at %f m/s on its wheels", (model, depth, len, speed) => {
    const ups = SEEDS.map((seed) => leastUp(model, ditch(depth, len), speed, seed));
    expect(median(ups), `least up ${ups.map((u) => u.toFixed(2)).join(", ")}`).toBeGreaterThanOrEqual(0.5);
  });
});

describe("a bump under the floor of a car dropped onto it (ADR-0120 E1, G-1254)", () => {
  // Its floor's sides on the ground as it lands, a 0.12 m bump under its middle between its front and
  // middle rows rises 0.12 m over them: with `INSIDE` 0.15 it went 6.6-7.7 cm into the floor (0.7-2.3 cm).
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s's floor goes no deeper than 3 cm into it", (model) => {
    const spec = vehicleSpec(model);
    const g: CarGround = { heightAt: (x, z) => (Math.abs(x) < 0.2 && Math.abs(z - 1.1) < 0.2 ? 0.12 : 0) };
    const runs = [1, 2, 3].map((drop) => {
      const car = newCar(model, 0, drop, 0, 0);
      for (const w of car.wheels) w.compression = staticSag(spec);
      let deep = -1;
      for (let i = 0; i < 120; i++) {
        driveCar(car, HELD, g, DT);
        deep = Math.max(deep, floorUnder(model, spec, car, g));
      }
      return deep;
    });
    expect(median(runs), `floor ${runs.map((d) => d.toFixed(3)).join(", ")} m`).toBeLessThanOrEqual(0.03);
  });
});

describe("a car dropped nose first onto level ground (ADR-0120 E1)", () => {
  // Its front row lands across the ground at once, its points between its sides as deep as its sides'.
  // `INSIDE` asked of the front, middle and back rows as well, its sides' points alone held its nose:
  // its floor went 1.7-2.1 cm into the ground (median of three drops; 0.2-0.3 cm with them).
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s's floor goes no deeper than 1 cm into it", (model) => {
    const spec = vehicleSpec(model);
    const flat: CarGround = { heightAt: () => 0 };
    const nose = { w: Math.cos(0.25), x: Math.sin(0.25), y: 0, z: 0 };
    const runs = [1.5, 2, 2.5].map((drop) => {
      const car = newCar(model, 0, drop, 0, 0);
      for (const w of car.wheels) w.compression = staticSag(spec);
      car.q = nose;
      let deep = -1;
      for (let i = 0; i < 120; i++) {
        driveCar(car, HELD, flat, DT);
        deep = Math.max(deep, floorUnder(model, spec, car, flat));
      }
      return deep;
    });
    expect(median(runs), `floor ${runs.map((d) => d.toFixed(3)).join(", ")} m`).toBeLessThanOrEqual(0.01);
  });
});
