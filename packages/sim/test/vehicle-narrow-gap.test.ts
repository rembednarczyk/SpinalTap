import { type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { restHeight } from "../src/world/vehicle/body";
import { toWorld, v3 } from "../src/world/vehicle/frame";
import { newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/car-ground";

/*
 * A car driven straight into a gap a few mm narrower than it between two walls (G-1265, ADR-0120 D3): its
 * front corners come into the walls' ends at once, out opposite ways. Sent up the body as deep as the
 * ground over them, a sedan and a hatchback climbed onto walls 0.6 and 1.2 m high or hung on them nose up.
 */

const DT = 1 / 60;

/** Where a `model` ends after 12 s at `throttle` towards walls `wall` m high, `d` m nearer each other than it is wide, `runUp` m ahead of its front. */
const intoTheGap = (model: VehicleModel, wall: number, d: number, throttle: number, runUp: number): { y: number; up: number } => {
  const spec = vehicleSpec(model);
  const inner = spec.half.x - d / 2;
  const from = spec.half.z + runUp;
  const g: CarGround = { heightAt: (x, z) => (z > from && Math.abs(x) > inner ? wall : 0) };
  const car = newCar(model, 0, 0, 0, 0);
  for (let i = 0; i < 60 * 12; i++) driveCar(car, { throttle, brake: 0, steer: 0, handbrake: false }, g, DT);
  return { y: car.pos.y - restHeight(spec), up: toWorld(car.q, v3(0, 1, 0)).y };
};

/** The probe of v1665: two models, two walls, gaps 2-20 mm narrower; slow from a standstill at the walls, flat out from 14 m. */
const CASES = (["sedan", "hatchback"] as const).flatMap((model) => [0.6, 1.2].map((wall) => [model, wall] as const));
const GAPS = [0.002, 0.005, 0.01, 0.02];
const DRIVES = [
  [0.5, 1.5],
  [1, 14],
] as const;

describe("a car driven into a gap a few mm narrower than it between walls (G-1265)", () => {
  it.each(CASES)("a %s at walls %s m high stays off them and level", (model, wall) => {
    for (const d of GAPS) {
      for (const [throttle, runUp] of DRIVES) {
        const { y, up } = intoTheGap(model, wall, d, throttle, runUp);
        const told = `gap ${d} m narrower, throttle ${throttle}: ${y.toFixed(3)} m over its rest, up ${up.toFixed(3)}`;
        expect(y, told).toBeLessThan(0.1);
        expect(up, told).toBeGreaterThan(0.99);
      }
    }
  });
});
