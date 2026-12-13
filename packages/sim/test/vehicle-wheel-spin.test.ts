import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import { floorUnder } from "../src/world/vehicle/body-ground";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import { spinAfter } from "../src/world/vehicle/wheel-spin";

/*
 * The wheel's spin solved to its root with the tyre's force at the new slip (`wheel-spin.ts`, G-1268), against
 * the force on the slope the spin was stepped on (the first fix): it let a wheel spun up in the air shed its spin
 * ten times too slowly on landing, it sent more cars over their bonnets in the probe's ditches and deeper into its
 * field of blocks (`pnpm car:probe ditch,field`), and its whole spin left a light wheel of a car high-centred on a
 * block racing to the limiter (G-1201, traction control at a crawl in `tyre.ts`).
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

describe("a wheel's spin solved to its root (G-1268, `spinAfter`)", () => {
  // A wheel turning 2 rad/s, its tyre's force 1 kN at most and 500 N·m per m/s of slip, 10 N·m of drive. Its brake
  // holds it still when holding takes no more than it gives (a friction torque, as the old clamp to zero); past
  // that it turns on, the brake's whole torque against it, and the angular impulse balances to the root.
  const tyre = (w: number): number => Math.max(-1000, Math.min(1000, 500 * w * 0.3));
  const at = (brake: number) =>
    spinAfter({ inertia: 1.2, radius: 0.3, dt: 1 / 240, drive: () => 10, drives: [10, 10], brake }, 2, tyre, 1000, 2);
  it("the brake holds it when holding takes no more than it gives, else turns it on against its whole torque", () => {
    const need = 10 - 0.3 * tyre(0) + (1.2 * 2) / (1 / 240);
    expect(at(need * 1.01)).toBe(0);
    const w = at(need * 0.7);
    expect(w).toBeGreaterThan(0);
    const residual = 1.2 * (w - 2) - (1 / 240) * (10 - 0.3 * tyre(w) - need * 0.7);
    expect(Math.abs(residual)).toBeLessThan(1e-8);
  });
});

describe("a car landing on wheels spun up in the air (G-1268)", () => {
  // Dropped 0.6 m on full throttle, its driven wheels spin at some 20 m/s as it lands at a standstill. They shed
  // that spin in a few substeps, and it pulls away as it does from a standstill on its wheels: 2.34-2.40 m/s half a
  // second on, 2.48 from a standstill. Read off the curve at the new slip with no spin given for it (main), the body
  // took up to 17 kN (4.60-4.74 m/s); on the stepped slope's force the spin went ten times too slowly (1.18-1.20).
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
  // The probe's runs the spin solved to its root sends over their bonnets (up -1; on main their least up is
  // 0.70-0.83): out of the far bank nose down at 1.43 rad/s, not 1.30, they land on their noses at 0.70 rad, not
  // 0.64, and go over. On main the far bank's lip held them by a tyre's -41 kN its wheel's spin never gave: the
  // user's decision of 13.12 takes the honest tyre, the probe's ditches 17 cars over -> 22 (on their side 16 -> 12,
  // over their bonnets 1 -> 10). Asked of them still: they leave the far bank on their wheels (the first second).
  // Seeds: the probe's (`SEEDS`), a shift and a skew.
  it.each([
    ["hatchback", 0.6, 7, 20, 0.013, 0.02],
    ["hatchback", 0.6, 7, 20, 0.013, -0.02],
    ["datsun", 0.6, 8, 25, 0.021, 0.011],
    ["datsun", 0.6, 8, 25, 0.007, 0.015],
  ] as const)("a %s through a %f m ditch %f m long at %f m/s leaves its far bank on its wheels", (model, depth, len, speed, dx, yaw) => {
    const spec = vehicleSpec(model);
    const car = placed(model, 0, dx, yaw);
    const ahead = toWorld(car.q, v3(0, 0, 1));
    car.vel = v3(ahead.x * speed, 0, ahead.z * speed);
    for (const w of car.wheels) w.omega = speed / spec.wheelRadius;
    let least = 1;
    for (let i = 0; i < 60; i++) {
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
  // The probe's run whose floor the stepped slope's force sent deepest into a block from the drive's second step
  // (`SET_DOWN`): 2.5 cm, 1.2 cm on main, 1.6 cm with the spin solved to its root. At throttle 0.3 for 18 s, as the
  // probe drives it. The field's deepest step went 2.5 -> 3.1 cm all the same (a hatchback at 0.1, 0 dropping off
  // a block onto its floor at 0.9 m/s, once; steps over 2 cm 5 -> 5): taken with the honest tyre, the user's
  // decision of 13.12.
  // The datsun at 0.1, 0 rocks back at a crawl on the throttle: traction control read the way off that rocking,
  // let go of the drive and the wheel's whole torque rammed its floor 8.9 cm into a block (1.6 cm on main, 1.2 cm
  // with the way taken from the drive at a crawl).
  it.each([
    ["sedan", 0.1, 0],
    ["datsun", 0.1, 0],
  ] as [VehicleModel, number, number][])("a %s's floor at offset %s, %s goes no deeper than 2 cm into a block", (model, ox, oz) => {
    const spec = vehicleSpec(model);
    const g = field(ox, oz);
    const car = placed(model, 0);
    let deep = 0;
    for (let i = 0; i < 18 * 60; i++) {
      driveCar(car, { ...GAS, throttle: 0.3 }, g, DT);
      // From the drive's second step, as the probe counts (`SET_DOWN`): the first starts from the car set down.
      if (i >= 1) deep = Math.max(deep, floorUnder(model, spec, car, g));
    }
    expect(deep).toBeLessThanOrEqual(0.02);
  });
});

describe("traction control at a crawl and past it (G-1268, G-1201, the tyre's `lowSpeed`)", () => {
  // Under `lowSpeed` (1.5 m/s) traction control reads the spin the substep leaves, and on ice the driven wheels
  // keep to its slip from the first step: 1.80 m/s at 1.49 rolling off 1.4. Past it it reads the old spin, as on
  // main (the tail in a turn on the throttle, `vehicle-physics`): off 1.6 they overshoot to 2.69 at 1.62 before
  // it cuts. The slip it lets through is the drive's last share, `TC_SLIP` and `TC_SPAN` in `tyre.ts`: 0.32.
  const slipAfterAStep = (model: VehicleModel, speed: number): number => {
    const spec = vehicleSpec(model);
    const car = placed(model, 0);
    car.vel.z = speed;
    for (const w of car.wheels) w.omega = speed / spec.wheelRadius;
    driveCar(car, GAS, flat, DT, 0.3);
    const vx = car.vel.z;
    return Math.max(...car.wheels.map((w) => (w.omega * spec.wheelRadius - vx) / Math.max(Math.abs(vx), spec.tyre.lowSpeed)));
  };
  it.each(["sedan", "hatchback", "van", "delivery"] as VehicleModel[])("a %s's wheels keep to its slip at 1.4 m/s, not at 1.6", (model) => {
    const [crawling, rolling] = [slipAfterAStep(model, 1.4), slipAfterAStep(model, 1.6)];
    expect(crawling, "at 1.4 m/s").toBeLessThanOrEqual(0.32);
    expect(rolling, "at 1.6 m/s").toBeGreaterThan(0.32);
  });
});
