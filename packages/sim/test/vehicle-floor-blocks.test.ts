import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import { floorUnder } from "../src/world/vehicle/body-ground";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import { blocksGround } from "./car-ground-blocks";

/*
 * A car driven with its wheels over a pair of 0.3 m blocks (G-1254, ADR-0120 E1). Its body read the ground
 * at its rows' ends and, near them, along its sides; a block between its rows (2.25 m apart) under the
 * floor's side or middle went 0.06-0.1 m into its floor unseen, and once a row's end touched it, the whole
 * depth came back as one push of the body: 0.05-0.11 m in a step, its wheels in the air.
 */

const DT = 1 / 60;
const HELD: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

/** The middle of three (a seed's median, CLAUDE.md: a threshold of a simulation over three seeds). */
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[1]!;

/**
 * `model` at `throttle` for 6 s over two 0.3 m blocks 0.4 m square, 6 m ahead, under its floor's sides
 * inside its wheels' track (`off` m outwards of 0.15 m in from it): how deep its floor went into a block
 * (`floorUnder`, its whole outline) and the most its position moved in a step off its velocity's move.
 */
const overTheBlocks = (model: VehicleModel, throttle: number, off: number): { deep: number; jump: number } => {
  const spec = vehicleSpec(model);
  const cx = spec.track / 2 + off - 0.15;
  const g: CarGround = blocksGround([-cx, cx].map((x) => ({ x0: x - 0.2, x1: x + 0.2, z0: 5.8, z1: 6.2, h: 0.3 })));
  const car = newCar(model, 0, 0, 0, 0);
  for (const w of car.wheels) w.compression = staticSag(spec);
  let deep = -1;
  let jump = 0;
  for (let i = 0; i < 60 * 6; i++) {
    const [p, v] = [{ ...car.pos }, { ...car.vel }];
    driveCar(car, { ...HELD, throttle }, g, DT);
    jump = Math.max(jump, Math.hypot(car.pos.x - p.x - v.x * DT, car.pos.y - p.y - v.y * DT, car.pos.z - p.z - v.z * DT));
    deep = Math.max(deep, floorUnder(model, spec, car, g));
  }
  return { deep, jump };
};

/**
 * How deep its floor may go into a block (m), and how far a step may move it off its velocity's move (m).
 * Its floor's contact soft (ADR-0120 E4, a spring of 12 Hz), it runs up onto a block 2.1-2.9 cm deep for
 * a step or two, and out of it within 0.1 s (no deeper than 1 mm held so long): 3 cm (the user's decision
 * of 12.12), under the 5 cm a sunk floor shows (P5). Read once (0.6 m apart), its floor's points let it
 * go 2.9 cm in; the step pushing it out of that is the one past `JUMP` (6.1 cm).
 */
const DEEP = 0.03;
const JUMP = 0.05;

describe("a car driven with its wheels over a pair of 0.3 m blocks (G-1254)", () => {
  // The seeds: the blocks' middles 0.25, 0.15 and 0.05 m inside the wheels' track.
  const OFFS = [-0.1, 0, 0.1];

  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s's floor goes no deeper than 3 cm into them, and no step pushes it more than 5 cm", (model) => {
    for (const throttle of [0.3, 0.6]) {
      const runs = OFFS.map((off) => overTheBlocks(model, throttle, off));
      const told = `throttle ${throttle}: ${runs.map((r) => `floor ${r.deep.toFixed(3)} m, jump ${r.jump.toFixed(3)} m`).join("; ")}`;
      expect(median(runs.map((r) => r.deep)), told).toBeLessThanOrEqual(DEEP);
      // No seed's: a push out of a block it went into unseen is a broken step, not a spread of seeds.
      expect(Math.max(...runs.map((r) => r.jump)), told).toBeLessThanOrEqual(JUMP);
    }
  });
});
