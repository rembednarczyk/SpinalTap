import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { DRIVE_OVER, restHeight, staticSag } from "../src/world/vehicle/body";
import { pushOut } from "../src/world/vehicle/contact";
import { add, sub, toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { SUBSTEPS, driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/suspension";

/*
 * How far the body's soft contact lets it into the ground (ADR-0120 D5, G-1235, the user's P5): a
 * bumper may sink a little into the ground for a few substeps as a hard landing's impulse spreads,
 * never so far that one sees it, 5 cm at most. A car dropped from 3 m onto level ground, and driven
 * off a ledge 3 m down at 15 m/s (`pnpm car:probe ledge`), every model on wheels from four starts.
 */

const DT = 1 / 60;
const AT = { throttle: 0.3, brake: 0, steer: 0, handbrake: false } satisfies DriveInput;
/** The most a corner of the body may be in the ground (m). */
const SEEN = 0.05;
const MODELS: VehicleModel[] = ["sedan", "hatchback", "taxi", "van", "delivery", "datsun", "trolleybus"];
/** The starts: how far off the middle (m) and how askew (rad), as `car:probe ledge`. */
const SEEDS = [
  [0, 0],
  [0.013, 0.02],
  [-0.021, -0.011],
  [0.15, 0.1],
] as const;
/** Where the ledge's face stands (z, m) and how far down past it. */
const FACE = 2;
const DROP = 3;

/** How deep a point is in the ground's solid (m, 0 out of it): up out over the top, or back out through the ledge's face. */
type Depth = (x: number, y: number, z: number) => number;
const SCENES: [string, CarGround, Depth, number, number][] = [
  ["dropped from 3 m onto level ground", { heightAt: () => 0 }, (_x, y) => Math.max(0, -y), 0, 3],
  [
    "driven off a ledge 3 m down at 15 m/s",
    { heightAt: (_x, z) => (z > FACE ? -DROP : 0) },
    (_x, y, z) => (z > FACE ? Math.max(0, -DROP - y) : y >= 0 ? 0 : y < -DROP ? -DROP - y : Math.min(-y, FACE - z)),
    15,
    0,
  ],
];

/** The deepest a corner of the body's floor or roof (the levels its contact holds out, `frameOf`) goes into the ground over 3 s at throttle 0.3. */
const deepest = (model: VehicleModel, g: CarGround, depth: Depth, speed: number, y0: number, [dx, yaw]: readonly [number, number]): number => {
  const spec = vehicleSpec(model);
  const car: CarState = newCar(model, dx, y0, 0, yaw);
  for (const w of car.wheels) {
    w.compression = staticSag(spec);
    w.omega = speed / spec.wheelRadius;
  }
  const ahead = toWorld(car.q, v3(0, 0, 1));
  car.vel = v3(ahead.x * speed, 0, ahead.z * speed);
  let most = 0;
  for (let i = 0; i < 60 * 3; i++) {
    driveCar(car, AT, g, DT);
    for (const y of [DRIVE_OVER - restHeight(spec), 2 * spec.half.y - spec.comHeight])
      for (const x of [-spec.half.x, spec.half.x])
        for (const z of [-spec.half.z, spec.half.z]) {
          const p = add(car.pos, toWorld(car.q, v3(x, y, z)));
          most = Math.max(most, depth(p.x, p.y, p.z));
        }
  }
  return most;
};

describe("the body's soft contact with the ground (G-1235, ADR-0120 D5)", () => {
  it.each(SCENES)("lets no corner of the body sink out of sight, %s", (_, g, depth, speed, y0) => {
    const runs = MODELS.flatMap((model) => SEEDS.map((seed, i) => ({ model, seed: i, deepest: deepest(model, g, depth, speed, y0, seed) })));
    const worst = runs.reduce((a, b) => (b.deepest > a.deepest ? b : a));
    expect(worst.deepest, `${worst.model} s${worst.seed}`).toBeLessThanOrEqual(SEEN);
  });
});

describe("the body's soft contact over a substep (ADR-0120 D4, D5)", () => {
  // A point deep in the ground (a car loaded into it, ground come up under it) goes out at `PUSH`,
  // 3 m/s, 1.25 cm a substep: at its depth's `biasRate` (57/s) it went 7 cm at once, and the
  // floor's other points with it. Within 1%: the turn is a quaternion's, the move first order.
  it("moves a point 0.3 m in the ground out no faster than 3 m/s", () => {
    const h = DT / SUBSTEPS;
    const car = newCar("sedan", 0, 0, 0, 0);
    const r = v3(0, -0.5, 1.5);
    const before = add(car.pos, toWorld(car.q, r));
    pushOut(car, vehicleSpec("sedan"), [{ r, n: v3(0, 1, 0), depth: 0.3 }], h);
    const out = sub(add(car.pos, toWorld(car.q, r)), before).y;
    expect(out).toBeGreaterThan(0.5 * 3 * h);
    expect(out).toBeLessThanOrEqual(3 * h * 1.01);
  });
});
