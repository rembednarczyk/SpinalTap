import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import { toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/suspension";

/*
 * A car driven nose first off a ledge (G-1198 round 2): slowly, its front wheels go over the edge and
 * its floor comes to rest on it, its centre of mass behind it, its rear tyres under too little of its
 * weight to pull it off (high-centred); faster, it bridges the step, its nose on the lower floor. Once
 * the edge no longer went into its floor, it stayed there for good and nobody could drive it away.
 */

const DT = 1 / 60;
const HELD: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
const EDGE = 3;

/** It stands on its four wheels, upright, not turning. */
const standing = (car: CarState): boolean => car.wheels.every((w) => w.contact !== null) && toWorld(car.q, v3(0, 1, 0)).y > 0.95 && !car.righting;

/** How far it gets (m, level) in 4 s at full throttle or in reverse (the brake held at a standstill), the farther. */
const away = (car: CarState, g: CarGround): number =>
  Math.max(
    ...[{ ...HELD, throttle: 1 }, { ...HELD, brake: 1 }].map((input) => {
      const c = structuredClone(car);
      for (let i = 0; i < 60 * 4; i++) driveCar(c, input, g, DT);
      return Math.hypot(c.pos.x - car.pos.x, c.pos.z - car.pos.z);
    }),
  );

describe("a car driven nose first off a ledge (G-1198 round 2)", () => {
  it.each([1.5, 3])("off a %f m ledge, it stands on its wheels within 16 s and drives away", (drop) => {
    const g: CarGround = { heightAt: (_x, z) => (z > EDGE ? -drop : 0) };
    for (const yaw of [0, 0.15, -0.3]) {
      for (const model of ["sedan", "hatchback", "van"] as VehicleModel[]) {
        for (const throttle of [0.2, 0.5, 0.8]) {
          const car = newCar(model, 0, 0, 0, yaw);
          for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
          for (let i = 0; i < 60 * 16; i++) driveCar(car, i < 60 ? { ...HELD, throttle } : HELD, g, DT);
          const at = `${model}, heading ${yaw}, throttle ${throttle}`;
          expect(standing(car), at).toBe(true);
          expect(away(car, g), at).toBeGreaterThan(3);
        }
      }
    }
  });
});
