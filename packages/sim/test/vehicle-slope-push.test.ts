import { type VehicleModel } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { v3 } from "../src/world/vehicle/frame";
import { newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

/*
 * A parked car (nobody at the wheel: on the handbrake) on a 20-25% slope facing up it, pushed tail first
 * down it (G-1112). On c181616c the sedan pushed at 3 m/s down a 20% slope rolled on, sank through the
 * ground after some 19 s, fell 1.5 km and ended in NaN (its spin up to 1e252); a 25% slope did so from
 * 0.3 m/s. The handbrake stops it within metres, and it sleeps where it stopped, on the ground.
 */

const DT = 1 / 60;
/** Seconds the car is watched after the push: the sedan on c181616c sank at about 19 s. */
const WATCH = 25;
/** The least height of the car's centre over the ground (m): the sedan stands at about 0.6. */
const ABOVE = 0.3;

type Run = { model: VehicleModel; grade: number; push: number };
const RUNS: Run[] = [
  { model: "sedan", grade: 0.2, push: 3 },
  { model: "sedan", grade: 0.2, push: 8 },
  { model: "sedan", grade: 0.25, push: 0.3 },
  { model: "sedan", grade: 0.25, push: 5 },
  { model: "hatchback", grade: 0.25, push: 3 },
  { model: "van", grade: 0.25, push: 3 },
];

/** The first step after the push with the car not finite or under `ABOVE` over the ground, and where it is at the end. */
const pushDown = ({ model, grade, push }: Run): { bad: string | null; asleep: boolean; z: number } => {
  const g: CarGround = { heightAt: (_x, z) => grade * z };
  const car = newCar(model, 0, 0, 0, 0);
  for (let i = 0; i < 2 / DT; i++) driveCar(car, null, g, DT);
  car.asleep = false;
  car.vel = v3(0, -grade * push, -push);
  for (let i = 0; i < WATCH / DT; i++) {
    driveCar(car, null, g, DT);
    const state = [car.pos.x, car.pos.y, car.pos.z, car.ang.x, car.ang.y, car.ang.z];
    const above = car.pos.y - g.heightAt(car.pos.x, car.pos.z);
    if (!state.every(Number.isFinite) || !(above > ABOVE)) return { bad: `step ${i}: above ${above.toFixed(2)} spin ${car.ang.x},${car.ang.y},${car.ang.z}`, asleep: car.asleep, z: car.pos.z };
  }
  return { bad: null, asleep: car.asleep, z: car.pos.z };
};

describe("a parked car pushed tail first down a 20-25% slope (G-1112)", () => {
  for (const run of RUNS)
    it(`${run.model} on ${run.grade * 100}% at ${run.push} m/s: stays finite and over the ground, and stops asleep within 20 m`, () => {
      const { bad, asleep, z } = pushDown(run);
      expect(bad).toBeNull();
      expect(asleep).toBe(true);
      expect(z).toBeGreaterThan(-20);
    });
});
