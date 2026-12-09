import { type DriveInput, bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { add, toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/suspension";

/*
 * A car on wheels against a bank steeper than its wheels climb (G-1158): the ground rising some
 * metres over a few, as W-3's basin's bank (1.7 m over 1.5 m). Its wheels' rays see no ground more
 * than half a metre over their mounts, so the body must meet it: the car stops at it or climbs it,
 * never drives into it and falls under the map.
 */

const DT = 1 / 60;
/** The most the floor of the body's box may dip under the ground: the step a car drives over (a kerb, 0.25 m) and a little. */
const KERB = 0.3;

/** Flat ground at 0 up to z = 10, then a bank `rise` m high over `run` m, flat again on top. */
const bank = (rise: number, run: number): CarGround => ({
  heightAt: (_x, z) => (z <= 10 ? 0 : z >= 10 + run ? rise : (rise * (z - 10)) / run),
});

/** The deepest the corners of the body's floor go under the ground (m, negative clear of it). */
const sunk = (car: CarState, g: CarGround): number => {
  const s = bodySpec(car.model);
  let deepest = -Infinity;
  for (const x of [-s.half.x, s.half.x]) {
    for (const z of [-s.half.z, s.half.z]) {
      const p = add(car.pos, toWorld(car.q, v3(x, -s.comHeight, z)));
      deepest = Math.max(deepest, g.heightAt(p.x, p.z, p.y) - p.y);
    }
  }
  return deepest;
};

/** A sedan from a standstill 6 m before the bank's foot on `throttle` for `seconds`: the deepest its body went under the ground, its end. */
const into = (g: CarGround, throttle: number, seconds = 5): { deepest: number; car: CarState } => {
  const car = newCar("sedan", 0, 0, 4, 0);
  const input: DriveInput = { throttle, brake: 0, steer: 0, handbrake: false };
  let deepest = -Infinity;
  for (let t = 0; t < seconds; t += DT) {
    driveCar(car, input, g, DT);
    deepest = Math.max(deepest, sunk(car, g));
  }
  return { deepest, car };
};

describe("a car on wheels against a steep bank (G-1158)", () => {
  it.each([
    ["W-3's basin's bank, 1.7 m over 1.5 m", 1.7, 1.5],
    ["a 3 m bank at 60°", 3, 1.7],
    ["a 1.2 m bank all but sheer", 1.2, 0.2],
  ])("stops at %s or climbs it, never under the ground, at any throttle", (_name, rise, run) => {
    const g = bank(rise, run);
    for (const throttle of [0.6, 0.8, 1]) {
      const { deepest, car } = into(g, throttle);
      expect(deepest, `throttle ${throttle}`).toBeLessThan(KERB);
      // Its centre of mass ends over the ground under it, not under the map.
      expect(car.pos.y, `throttle ${throttle}`).toBeGreaterThan(g.heightAt(car.pos.x, car.pos.z));
    }
  });

  it("still drives up a slope its wheels climb (a 1.6 m bank at 20°)", () => {
    const g = bank(1.6, 4.4);
    const { deepest, car } = into(g, 0.6);
    expect(car.pos.z).toBeGreaterThan(20);
    expect(car.pos.y).toBeGreaterThan(1.6);
    expect(deepest).toBeLessThan(KERB);
  });

  it.each([0.2, 0.3])("tipped off a 3 m step side first (edge %f m off), lies on the floor at its foot, not through it (G-1158 round 4)", (edge) => {
    // Its side over the edge: it rolls off and lands at the step's foot, within a slope's reach of its
    // edge. Read across the step, the floor there sloped 80°: pushed sideways, not up, it fell through.
    const g: CarGround = { heightAt: (x) => (x > edge ? -3 : 0) };
    const car = newCar("sedan", 0, 0, 0, 0);
    let lowest = Infinity;
    // Its centre (lying against the step's face, a corner of its box may reach into the face: the
    // ground's steps are no walls to it, a finding of its own).
    for (let i = 0; i < 60 * 20; i++) {
      driveCar(car, null, g, DT);
      lowest = Math.min(lowest, car.pos.y);
    }
    expect(lowest).toBeGreaterThan(-3);
  });
});
