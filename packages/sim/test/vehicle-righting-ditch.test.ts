import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { UP, fromYaw, qmul, toWorld } from "../src/world/vehicle/frame";
import { newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

/*
 * A car on its roof across a ditch 0.4 m deep and 1 m wide (G-1269, the verification of ADR-0120 E1's
 * side effects; 10 runs of 28 on main), and 0.35 m deep (13 of 28): it is turned onto its wheels once
 * and stands. Set down with its front wheels a few centimetres past the ditch's far edge, they read the
 * edge as a slope (`groundNormal`), their springs rolled it back, they fell in, its floor came to rest on
 * the near edge and it was turned again, 2-3 times in 14 s. One turn is the most: a second means the
 * spot it was set down on did not hold it. Its driver on the brake and the handbrake (the brake reverses
 * it once it stands), as in the verification's probe.
 *
 * And across a bank 0.4 m high and 1 m wide (G-1271; 13 runs of 56 on main, both ways across it) or
 * 0.8 m high and 2 m wide (21 of 56): every turn onto a spot its whole floor stood on swept its body
 * through the bank, and at the search's cap it was set down astride the bank where its floor's rows
 * alone stood (past the 0.8 m bank, its search over, at the nearest spot), the bank under its floor;
 * its springs let it down onto the bank, its wheels at one end in the air, and it was turned again.
 */

const DT = 1 / 60;
const HELD: DriveInput = { throttle: 0, brake: 1, steer: 0, handbrake: true };
const MODELS: VehicleModel[] = ["sedan", "hatchback", "van", "delivery"];
/** The ditch's near edge from the car's centre along its length (m): under its rear, its middle, its front. */
const EDGES = [-1.2, -0.6, -0.3, 0, 0.3, 0.6, 1.2];

/** How many times it is turned onto its wheels in 14 s on its roof across a ditch (`step` < 0) or a bank `wide` at `edge`, heading `yaw`, and its up at the end. */
const turnsAcross = (model: VehicleModel, step: number, edge: number, yaw = Math.PI / 2, wide = 1): { turns: number; up: number } => {
  const g: CarGround = { heightAt: (x) => (x >= edge && x < edge + wide ? step : 0) };
  const spec = vehicleSpec(model);
  const car = newCar(model, 0, 1.5 + Math.max(0, step), 0, yaw);
  car.q = qmul(fromYaw(yaw), { w: 0, x: 0, y: 0, z: 1 });
  for (const w of car.wheels) w.compression = staticSag(spec);
  let turns = 0;
  for (let i = 0; i < 14 / DT; i++) {
    const turning = car.righting !== undefined;
    driveCar(car, HELD, g, DT);
    if (!turning && car.righting) turns++;
  }
  return { turns, up: toWorld(car.q, UP).y };
};

// One test a model and a ditch or a bank (each one's runs some 1 s here, 5-7 s on CI's shards): all of a model's
// in one went past half its time limit there.
describe("a car on its roof across a ditch (G-1269)", () => {
  for (const model of MODELS) {
    for (const depth of [0.4, 0.35]) {
      it(`${model}, ${depth} m deep: turned onto its wheels once at every edge, and stands`, () => {
        const runs = EDGES.map((edge) => ({ edge, ...turnsAcross(model, -depth, edge) }));
        expect(runs.filter((r) => r.turns !== 1)).toEqual([]);
        for (const r of runs) expect(r.up).toBeGreaterThan(0.9);
      });
    }
  }
});

describe("a car on its roof across a bank (G-1271)", () => {
  for (const model of MODELS) {
    for (const { high, wide } of [{ high: 0.4, wide: 1 }, { high: 0.8, wide: 2 }]) {
      it(`${model}, ${high} x ${wide} m: turned onto its wheels once at every edge both ways across it, and stands`, () => {
        const runs = [1, -1].flatMap((way) => EDGES.map((edge) => ({ way, edge, ...turnsAcross(model, high, edge, (way * Math.PI) / 2, wide) })));
        expect(runs.filter((r) => r.turns !== 1)).toEqual([]);
        for (const r of runs) expect(r.up).toBeGreaterThan(0.9);
      });
    }
  }
});
