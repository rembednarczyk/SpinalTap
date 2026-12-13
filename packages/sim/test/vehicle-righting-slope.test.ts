import { type CarSnapshot, type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import { staticSag } from "../src/world/vehicle/body";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { UP, fromYaw, qmul, toWorld } from "../src/world/vehicle/frame";
import { PLAYER_CAR_ID_BASE, carsSnapshot, restoreCars } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

/*
 * A car on its roof by the foot of a 30% slope, facing up it, its driver on a light throttle (G-1273; the
 * van on main turned twice in 14 s at both edges). Turned onto its wheels on the level, it drove to the
 * slope, which the throttle does not climb, and stopped with its front wheels on the slope and the tail of
 * its floor on the level behind (the van's overhang, its nose up 15°): the floor bore 28% of its weight,
 * so its driver "got nowhere under a pedal" (`pushedInVain`), and it was turned 1 m up the slope, rolled
 * back and stopped there again. Its wheels pushed it less than the slope pulled it back: its floor held
 * it, it did not stop it. One turn is the most, and it stands.
 *
 * And a delivery van on full throttle by the foot of a 40% slope: its tail on the level, its floor took
 * the load of its rear tyres, which spun (1400% slip) short of the slope's pull. Its floor stops it, so it
 * is turned up the slope and drives on up it; read as held by the slope, it stood spinning its wheels at
 * the foot till its tyres' grip fell under its floor's scrape (`highCentred`), 2.5 m on in 14 s, not 5.6.
 */

const DT = 1 / 60;
const GAS: DriveInput = { throttle: 0.3, brake: 0, steer: 0, handbrake: false };
const MODELS: VehicleModel[] = ["sedan", "hatchback", "van", "delivery"];
/** Where the slope begins from the car's centre along its length (m): the van turned twice at both. */
const EDGES = [0, 0.6];

/** A `model` on its roof by the foot of a slope of `grade` rising at `edge` ahead of it, and the slope. */
const onItsRoof = (model: VehicleModel, edge: number, grade: number): { car: CarState; g: CarGround } => {
  const g: CarGround = { heightAt: (x) => grade * Math.max(0, x - edge) };
  const yaw = Math.PI / 2;
  const car = newCar(model, 0, 1.5, 0, yaw);
  car.q = qmul(fromYaw(yaw), { w: 0, x: 0, y: 0, z: 1 });
  for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
  return { car, g };
};

/** How many times it is turned onto its wheels in 14 s on its roof by the foot of a 30% slope rising at `edge` ahead of it, and its up at the end. */
const turnsBy = (model: VehicleModel, edge: number, grade = 0.3, input = GAS): { edge: number; turns: number; up: number; x: number } => {
  const { car, g } = onItsRoof(model, edge, grade);
  let turns = 0;
  for (let i = 0; i < 14 / DT; i++) {
    const turning = car.righting !== undefined;
    driveCar(car, input, g, DT);
    if (!turning && car.righting) turns++;
  }
  return { edge, turns, up: toWorld(car.q, UP).y, x: car.pos.x };
};

describe("a car on its roof by the foot of a 30% slope, on a light throttle up it (G-1273)", () => {
  for (const model of MODELS) {
    it(`${model}: turned onto its wheels once, and stands`, () => {
      const runs = EDGES.map((edge) => turnsBy(model, edge));
      expect(runs.filter((r) => r.turns !== 1)).toEqual([]);
      for (const r of runs) expect(r.up).toBeGreaterThan(0.9);
    });
  }
});

describe("a delivery van on its roof by the foot of a 40% slope, on full throttle up it (G-1273)", () => {
  it("its rear tyres spinning under its floor's load, it is turned up the slope and drives on up it", () => {
    const run = turnsBy("delivery", 0.6, 0.4, { ...GAS, throttle: 1 });
    expect(run.x).toBeGreaterThan(4);
    expect(run.up).toBeGreaterThan(0.9);
  });
});

/**
 * `car` saved as a game saves it (`carsSnapshot`, through JSON) and loaded back (`restoreCars`), its
 * wheels' kept points of contact copied over (not in the save, G-1234), as G-1267's test does.
 */
const reloaded = (car: CarState): CarState => {
  const e = { id: PLAYER_CAR_ID_BASE, view: { kind: "vehicle", model: car.model, tint: 0 }, car } as unknown as Entity;
  const session = { driving: null, carAct: null };
  const from = { with: () => ({ entities: [e] }) } as unknown as Parameters<typeof carsSnapshot>[0];
  const json = JSON.parse(JSON.stringify(carsSnapshot(from, session))) as CarSnapshot[];
  const added: Entity[] = [];
  restoreCars({ add: (x: Entity) => (added.push(x), x) } as unknown as Parameters<typeof restoreCars>[0], session, null, json);
  const back = added[0]!.car!;
  back.wheels.forEach((w, i) => (w.contact = car.wheels[i]!.contact));
  return back;
};

describe("a game saved while a car crawls by the foot of a steep slope (G-1273)", () => {
  // Its crawl (`crawlsAlong`) read its tyres' forces and slips of the substep before, which the save
  // does not hold: loaded, it crawled where the saved one did not (21 of 2520 saves of the verifier's
  // probe v1716, up to 9 mm apart in 1 s). Saved every 3 steps over the steps whose saves came apart.
  it.each([
    ["sedan", 0.5, 0.3, 627, 636],
    ["sedan", 0.4, 0.2, 669, 705],
    ["van", 0.4, 0.2, 693, 711],
  ] as [VehicleModel, number, number, number, number][])("a %s loaded goes on as the saved one does (slope %f, throttle %f)", (model, grade, throttle, from, to) => {
    const { car, g } = onItsRoof(model, 0, grade);
    const input = { ...GAS, throttle };
    const apart: string[] = [];
    for (let i = 0; i < to; i++) {
      if (i >= from && i % 3 === 0 && !car.righting) {
        const [saved, loaded] = [structuredClone(car), reloaded(car)];
        for (let k = 0; k < 60; k++) {
          driveCar(saved, input, g, DT);
          driveCar(loaded, input, g, DT);
        }
        const d = Math.hypot(saved.pos.x - loaded.pos.x, saved.pos.y - loaded.pos.y, saved.pos.z - loaded.pos.z);
        if (d > 1e-9) apart.push(`step ${i}: ${d.toExponential(2)} m`);
      }
      driveCar(car, input, g, DT);
    }
    expect(apart).toEqual([]);
  });
});
