import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import { floorUnder } from "../src/world/vehicle/body-ground";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

/*
 * The wheel's spin solved to its root with the tyre's force at the new slip (`wheel-spin.ts`, G-1268), against
 * the force on the slope the spin was stepped on (the first fix): it let a wheel spun up in the air shed its spin
 * ten times too slowly on landing, and it sent more cars over their bonnets in the probe's ditches and deeper into
 * its field of blocks (`pnpm car:probe ditch,field`).
 */

const DT = 1 / 60;
const flat: CarGround = { heightAt: () => 0 };
const GAS: DriveInput = { throttle: 1, brake: 0, steer: 0, handbrake: false };

/** `model` settled on its springs, `y` m over the ground. */
const placed = (model: VehicleModel, y: number, x = 0, yaw = 0): CarState => {
  const spec = vehicleSpec(model);
  const car = newCar(model, x, y, 0, yaw);
  for (const w of car.wheels) w.compression = staticSag(spec);
  return car;
};

describe("a car landing on wheels spun up in the air (G-1268)", () => {
  // Dropped 0.6 m on full throttle, its driven wheels spin at some 20 m/s as it lands at a standstill. They shed
  // that spin in a few substeps, and it pulls away as it does from a standstill on its wheels: 2.3-2.6 m/s half a
  // second on. Read off the curve at the new slip with no spin given for it (main), the body took up to 17 kN
  // (5.6-6.5 m/s); on the stepped slope's force the spin went ten times too slowly (1.0-1.1 m/s).
  it.each(["sedan", "hatchback", "van", "delivery"] as VehicleModel[])("a %s pulls away as from a standstill", (model) => {
    const landing = placed(model, 0.6);
    let i = 0;
    for (; i < 120 && landing.wheels.every((w) => w.contact === null); i++) driveCar(landing, GAS, flat, DT);
    const standing = placed(model, 0);
    for (let k = 0; k < 60; k++) driveCar(standing, { ...GAS, throttle: 0, handbrake: true }, flat, DT);
    for (let k = 0; k < 30; k++) {
      driveCar(landing, GAS, flat, DT);
      driveCar(standing, GAS, flat, DT);
    }
    const [a, b] = [landing.vel.z, standing.vel.z];
    expect(Math.abs(a - b), `landed ${a.toFixed(2)} m/s, from a standstill ${b.toFixed(2)} m/s`).toBeLessThanOrEqual(0.5);
  });
});

/** The probe's ditch (`dipGround`): steep sides and a flat bottom, `depth` deep and `len` long, 10 m ahead. */
const ditch = (depth: number, len: number): CarGround => ({
  heightAt: (_x, z) => (z < 10 || z > 10 + len ? 0 : -depth * Math.min(1, 3 * Math.sin(((z - 10) / len) * Math.PI))),
});

describe("a car through a ditch at speed (G-1268, `car:probe ditch`)", () => {
  // The probe's runs the stepped slope's force sent over their bonnets (up -1): on main and with the spin solved
  // to its root their least up is 0.70-0.83. Seeds: the probe's (`SEEDS`), a shift and a skew.
  it.each([
    ["hatchback", 0.6, 7, 20, 0.013, 0.02],
    ["hatchback", 0.6, 7, 20, 0.013, -0.02],
    ["datsun", 0.6, 8, 25, 0.021, 0.011],
    ["datsun", 0.6, 8, 25, 0.007, 0.015],
  ] as const)("a %s through a %f m ditch %f m long at %f m/s stays on its wheels", (model, depth, len, speed, dx, yaw) => {
    const spec = vehicleSpec(model);
    const car = placed(model, 0, dx, yaw);
    const ahead = toWorld(car.q, v3(0, 0, 1));
    car.vel = v3(ahead.x * speed, 0, ahead.z * speed);
    for (const w of car.wheels) w.omega = speed / spec.wheelRadius;
    let least = 1;
    for (let i = 0; i < 240; i++) {
      driveCar(car, { ...GAS, throttle: 0.5 }, ditch(depth, len), DT);
      least = Math.min(least, toWorld(car.q, v3(0, 1, 0)).y);
    }
    expect(least).toBeGreaterThanOrEqual(0.5);
  });
});

/** The probe's field (`fieldGround`): blocks 0.3 m high, 0.4 m square on a 1.5 m grid, shifted. */
const field = (ox: number, oz: number): CarGround => {
  const cell = (v: number): boolean => Math.abs((((v % 1.5) + 1.5) % 1.5) - 0.75) < 0.2;
  return { heightAt: (x, z) => (cell(x + ox) && cell(z + oz) ? 0.3 : 0) };
};

describe("a car driven over a field of blocks (G-1268, `car:probe field`)", () => {
  // The probe's runs whose floor the stepped slope's force sent deepest into a block: 2.4-2.5 cm, 1.2-1.9 cm on
  // main and with the spin solved to its root. At throttle 0.3 for 18 s, as the probe drives them.
  it.each([
    ["sedan", 0.1, 0],
    ["hatchback", 0.05, 0.9],
  ] as const)("a %s's floor at offset %f, %f goes no deeper than 2 cm into a block", (model, ox, oz) => {
    const spec = vehicleSpec(model);
    const g = field(ox, oz);
    const car = placed(model, 0);
    let deep = 0;
    for (let i = 0; i < 18 * 60; i++) {
      driveCar(car, { ...GAS, throttle: 0.3 }, g, DT);
      deep = Math.max(deep, floorUnder(model, spec, car, g));
    }
    expect(deep).toBeLessThanOrEqual(0.02);
  });
});
