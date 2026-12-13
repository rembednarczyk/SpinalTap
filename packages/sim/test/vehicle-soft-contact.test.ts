import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { DRIVE_OVER, restHeight, staticSag } from "../src/world/vehicle/body";
import { pushOut } from "../src/world/vehicle/contact";
import { add, cross, dot, sub, toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { SUBSTEPS, driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/car-ground";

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

  // `FACE_UP` (cos 60°) between: a slope of 55° is soft, a step's face of 65° rigid, a point 2 cm in
  // either, moved out along its normal by its depth's `biasRate` (1.14 m/s) in the slope, all of it in the face.
  it.each([
    [55, false],
    [65, true],
  ] as const)("moves a point 2 cm in ground at %i° out softly unless it is a step's face (rigid: %s)", (deg, rigid) => {
    const h = DT / SUBSTEPS;
    const car = newCar("sedan", 0, 0, 0, 0);
    const r = v3(0, -0.5, 1.5);
    const a = (deg * Math.PI) / 180;
    const n = v3(0, Math.cos(a), -Math.sin(a));
    const before = add(car.pos, toWorld(car.q, r));
    pushOut(car, vehicleSpec("sedan"), [{ r, n, depth: 0.02 }], h);
    const out = dot(sub(add(car.pos, toWorld(car.q, r)), before), n);
    if (rigid) expect(out).toBeGreaterThan(0.02 * 0.99);
    else expect(out).toBeLessThan(0.02 / 2);
  });
});

/*
 * A car driven nose first, no throttle, into the face of a step of the ground (`pnpm car:probe` has no
 * such scene; v1668): soft, its spinning wheels pushed it on into the face faster than the contact took
 * the speed out, it never bounced back, and its body (its roof no contact then while upright, G-1266) leant into
 * the face 0.16-0.6 m for 0.4-1.5 s. Rigid, as before ADR-0120 E4: 0.035-0.038 m at a 2 m step,
 * none at 0.6 m, square on or askew (a corner alone).
 */
describe("a car driven nose first into the face of a step of the ground (G-1235, v1668)", () => {
  const STEP = 3;
  /** The deepest a corner of the body's floor or roof goes into the step `high` m at `speed` m/s over 2 s, `yaw` askew. */
  const intoFace = (model: VehicleModel, high: number, speed: number, yaw: number): number => {
    const spec = vehicleSpec(model);
    const car = newCar(model, 0, 0, 0, yaw);
    for (const w of car.wheels) {
      w.compression = staticSag(spec);
      w.omega = speed / spec.wheelRadius;
    }
    const ahead = toWorld(car.q, v3(0, 0, 1));
    car.vel = v3(ahead.x * speed, 0, ahead.z * speed);
    const g: CarGround = { heightAt: (_x, z) => (z > STEP ? high : 0) };
    let most = 0;
    for (let i = 0; i < 60 * 2; i++) {
      driveCar(car, { ...AT, throttle: 0 }, g, DT);
      for (const y of [DRIVE_OVER - restHeight(spec), 2 * spec.half.y - spec.comHeight])
        for (const x of [-spec.half.x, spec.half.x])
          for (const z of [-spec.half.z, spec.half.z]) {
            const p = add(car.pos, toWorld(car.q, v3(x, y, z)));
            if (p.z > STEP && p.y < high) most = Math.max(most, Math.min(p.z - STEP, high - p.y));
          }
    }
    return most;
  };

  it.each([
    ["sedan", 2, 15, 0],
    ["sedan", 2, 30, 0],
    ["hatchback", 0.6, 25, 0],
    ["sedan", 0.6, 25, 0.3],
  ] as const)("a %s into a %f m step at %f m/s, %f rad askew, goes no more than 5 cm into its face", (model, high, speed, yaw) => {
    expect(intoFace(model, high, speed, yaw)).toBeLessThanOrEqual(0.05);
  });

  // G-1266: the roof a contact only on its side or roof, a car upright pitched nose down at a 2 m step
  // leant its roof into the face 0.09-0.31 m (every model but the trolleybus, square on or askew).
  it.each([
    ["hatchback", 15, 0],
    ["sedan", 20, 0.3],
    ["taxi", 25, -0.3],
    ["delivery", 30, 0.1],
    ["datsun", 35, 0.2],
    ["van", 35, 0.3],
  ] as const)("a %s into a 2 m step at %f m/s, %f rad askew, leans its roof no more than 5 cm into its face (G-1266)", (model, speed, yaw) => {
    expect(intoFace(model, 2, speed, yaw)).toBeLessThanOrEqual(0.05);
  });

  // A deck over the road is ground seen from within 0.5 m under it (`driveHeightAt`, a kerb's step): asked from
  // its own height, the roof of a car climbing a 10% road under a deck 0.2 m over it took the deck for ground and
  // stopped at its edge. Up the slope its roof leans out past its floor, and is read.
  it.each(["sedan", "van"] as const)("a %s drives up under a deck 0.2 m over its roof, neither stopped nor lifted (G-1266)", (model) => {
    const spec = vehicleSpec(model);
    const deck = restHeight(spec) + 2 * spec.half.y - spec.comHeight + 0.2;
    const g: CarGround = { heightAt: (_x, z, from = Infinity) => 0.1 * z + (z > 5 && z < 40 && 0.1 * z + deck <= from + 0.5 ? deck : 0) };
    const car = newCar(model, 0, -0.5, -5, 0);
    for (const w of car.wheels) {
      w.compression = staticSag(spec);
      w.omega = 8 / spec.wheelRadius;
    }
    car.vel = v3(0, 0, 8);
    let high = -Infinity;
    for (let i = 0; i < 60 * 4; i++, high = Math.max(high, car.pos.y - 0.1 * car.pos.z)) driveCar(car, { ...AT, throttle: 0.5 }, g, DT);
    expect(car.pos.z).toBeGreaterThan(25);
    expect(high).toBeLessThan(restHeight(spec) + 0.05);
  });
});

describe("a pair of points, one coming into the ground, the other leaving it (ADR-0120 D5)", () => {
  // The middles of the sills, the car rolling: the left coming down at 2.1 m/s, the right going up at
  // 0.1. The left's impulse rolls the right back down; the right's then holds it out of the ground, no
  // more. Softened (`massScale` of -0.1 m/s), it pushed the right up at 0.071 m/s: speed made.
  it("holds the leaving point from coming back in, and pushes it out no faster", () => {
    const car = newCar("sedan", 0, 0, 0, 0);
    car.vel = v3(0, -1, 0);
    car.ang = v3(0, 0, 1.1 / 0.9);
    const cs = [-1, 1].map((x) => ({ r: v3(x * 0.9, -0.6, 0), n: v3(0, 1, 0), depth: 0.01 }));
    const up = (r: ReturnType<typeof v3>): number => dot(add(car.vel, cross(car.ang, r)), v3(0, 1, 0));
    const jn = pushOut(car, vehicleSpec("sedan"), cs, DT / SUBSTEPS);
    expect(jn[1]!).toBeGreaterThan(0);
    expect(Math.abs(up(cs[1]!.r))).toBeLessThan(1e-9);
  });
});
