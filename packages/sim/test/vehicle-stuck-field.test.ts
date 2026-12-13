import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import { floorUnder } from "../src/world/vehicle/body-ground";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

/*
 * A car its driver drives on a field of blocks 0.4 m wide, wider than its turn's search reaches, with no
 * spot where its wheels stand on the ground and its floor clear of the blocks (G-1267): its floor on the
 * blocks' tops, its wheels in the gaps, its tyres' grip less than its floor's scrape. Once its floor no
 * longer went into the blocks (G-1254) nor was it turned where it stood (G-1263), it stood there for good
 * (18 runs of 18); on main it got away in 5-6 of them, and only through those two.
 */

const DT = 1 / 60;

/** The blocks `h` m high, `pitch` m apart each way, shifted (`ox`, `oz`) m. */
const field = (h: number, pitch: number, ox: number, oz: number): CarGround => {
  const cell = (v: number): boolean => Math.abs((((v % pitch) + pitch) % pitch) - pitch / 2) < 0.2;
  return { heightAt: (x, z) => (cell(x + ox) && cell(z + oz) ? h : 0) };
};

/**
 * The verifier's probe of E1 (v1681): `model` at throttle 0.6 for 15 s, steered 0.3 one way, then the
 * other, then the brake (reverse at a standstill) for 15 s. How far it ended from its start (m, level),
 * its turns within 1 m and 6 s of the one before (turned where it was turned), how deep its floor went into
 * a block (`floorUnder`) and the most a step moved it off its velocity's move (m), past its first second
 * (set down on the blocks) and outside its turns.
 */
const driven = (model: VehicleModel, g: CarGround): { away: number; again: number; deep: number; jump: number } => {
  const spec = vehicleSpec(model);
  const car = newCar(model, 0, 0, 0, 0);
  for (const w of car.wheels) w.compression = staticSag(spec);
  let again = 0;
  let deep = 0;
  let jump = 0;
  let last: { x: number; z: number; i: number } | null = null;
  for (let i = 0; i < 60 * 30; i++) {
    const input: DriveInput = i < 60 * 15 ? { throttle: 0.6, brake: 0, steer: i < 60 * 7.5 ? 0.3 : -0.3, handbrake: false } : { throttle: 0, brake: 1, steer: 0, handbrake: false };
    const turning = car.righting !== undefined;
    const [p, v] = [{ ...car.pos }, { ...car.vel }];
    driveCar(car, input, g, DT);
    if (!turning && car.righting) {
      if (last && i - last.i < 60 * 6 && Math.hypot(car.pos.x - last.x, car.pos.z - last.z) < 1) again++;
      last = { x: car.pos.x, z: car.pos.z, i };
    }
    if (turning || car.righting || i < 60) continue;
    jump = Math.max(jump, Math.hypot(car.pos.x - p.x - v.x * DT, car.pos.y - p.y - v.y * DT, car.pos.z - p.z - v.z * DT));
    deep = Math.max(deep, floorUnder(model, spec, car, g));
  }
  return { away: Math.hypot(car.pos.x, car.pos.z), again, deep, jump };
};

/** Of its runs, the share it may end within 2 m of its start in: main's (12-13 of 18), through G-1254 and G-1263. */
const STUCK = 2 / 3;

describe("a driven car on a field of blocks with no spot within its turn's reach (G-1267)", () => {
  // The seeds: the field shifted under it, those of G-1263 round 3; the models those of G-1209 round 2.
  // The probe's 18 runs (six models) in the report; nine here, under the test's time.
  it.each([
    [0.3, 1.2],
    [0.35, 1.5],
  ])("on %f m blocks %f m apart it crawls away in most runs, its floor out of the blocks, never turned where it was turned", (h, pitch) => {
    const runs = (["sedan", "hatchback", "van"] as VehicleModel[]).flatMap((model) =>
      [
        [0, 0],
        [0.1, 0.1],
        [0.4, 0.2],
      ].map(([ox, oz]) => driven(model, field(h, pitch, ox!, oz!))),
    );
    const told = runs.map((r) => `${r.away.toFixed(1)} m, ${r.again} again, floor ${r.deep.toFixed(3)}, jump ${r.jump.toFixed(3)}`).join("; ");
    expect(runs.filter((r) => r.away < 2).length, told).toBeLessThanOrEqual(STUCK * runs.length);
    expect(Math.max(...runs.map((r) => r.again)), told).toBe(0);
    // The thresholds of G-1254 (`vehicle-floor-blocks.test.ts`): its floor 3 cm in a block at the median, no step's push past 5 cm.
    expect([...runs.map((r) => r.deep)].sort((a, b) => a - b)[Math.floor(runs.length / 2)], told).toBeLessThanOrEqual(0.03);
    expect(Math.max(...runs.map((r) => r.jump)), told).toBeLessThanOrEqual(0.05);
  });
});

/**
 * `model` on ground rising 15% along z (`blocks`: with the 1.5 m field's 0.35 m blocks on it, its wheels
 * hanging in the gaps, so no hold of a car set down on its wheels keeps it, `setDown`), on its wheels or
 * its roof, its turns given up (two that left it lying, as a saved game may hold them) and its driver at
 * `input` for 2.5 s, less than its wait: how far it moved (m, level).
 */
const onTheSlope = (model: VehicleModel, roof: boolean, blocks: boolean, input: DriveInput): number => {
  const cell = (v: number): boolean => Math.abs((((v % 1.5) + 1.5) % 1.5) - 0.75) < 0.2;
  const g: CarGround = { heightAt: (x, z) => 0.15 * z + (blocks && cell(x) && cell(z) ? 0.35 : 0) };
  const car = newCar(model, 0, roof ? 1.5 : 0.35, 0, 0);
  if (roof) car.q = { w: 0, x: 0, y: 0, z: 1 };
  for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
  // Settled first, its driver's hands off the pedals, then given up.
  for (let i = 0; i < 60; i++) driveCar(car, { throttle: 0, brake: 0, steer: 0, handbrake: false }, g, DT);
  car.rightings = { n: 2, stood: 0 };
  const from = { ...car.pos };
  for (let i = 0; i < 150; i++) driveCar(car, input, g, DT);
  return Math.hypot(car.pos.x - from.x, car.pos.z - from.z);
};

describe("a car that gave up its turns back on a 15% slope (G-1267)", () => {
  const HANDS_OFF: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  // Its floor's scrape holds it on the slope (0.15 under `SCRAPE` 0.5): unscraped, it slid down it.
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s beached on blocks with its driver's hands off the pedals does not slide down on its floor", (model) => {
    expect(onTheSlope(model, false, true, HANDS_OFF)).toBeLessThan(0.1);
  });
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s on its roof with its driver at the throttle does not slide down on its roof", (model) => {
    expect(onTheSlope(model, true, false, { ...HANDS_OFF, throttle: 0.6 })).toBeLessThan(0.1);
  });
});
