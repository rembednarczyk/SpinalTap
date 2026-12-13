import { type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { DRIVE_OVER, restHeight, staticSag } from "../src/world/vehicle/body";
import { groundContacts } from "../src/world/vehicle/body-ground";
import { type Contact, pushOut } from "../src/world/vehicle/contact";
import { type V3, add, dot, length, sub, toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { SUBSTEPS, driveCar } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/car-ground";

/*
 * Two points of a car's floor in the facing sides of two blocks (G-1256, ADR-0120 D3, D4): their ways
 * out opposite, no move of the body takes both out, and the pair's block was all but singular. Solved
 * as it was, its pseudo-impulses were some 1e4 times its depth and threw the car 1.4-24 m in a step
 * onto its roof.
 */

const DT = 1 / 60;
/** A substep of the car (s): the soft contact moves a point out over it (ADR-0120 D5). */
const H = DT / SUBSTEPS;

/**
 * A `model` driven at throttle 0.3 for 18 s over the field of G-1209 round 2 (0.3 m blocks 0.4 m wide,
 * 1.5 m apart each way) shifted (`ox`, `oz`) m: the most it moved in a step (m) and its least up.
 */
const overTheField = (model: VehicleModel, ox: number, oz: number): { leap: number; least: number } => {
  const cell = (v: number): boolean => Math.abs((((v % 1.5) + 1.5) % 1.5) - 0.75) < 0.2;
  const g: CarGround = { heightAt: (x, z) => (cell(x + ox) && cell(z + oz) ? 0.3 : 0) };
  const car = newCar(model, 0, 0, 0, 0);
  for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
  let leap = 0;
  let least = 1;
  for (let i = 0; i < 60 * 18; i++) {
    const from = car.pos;
    driveCar(car, { throttle: 0.3, brake: 0, steer: 0, handbrake: false }, g, DT);
    leap = Math.max(leap, Math.hypot(car.pos.x - from.x, car.pos.y - from.y, car.pos.z - from.z));
    least = Math.min(least, toWorld(car.q, v3(0, 1, 0)).y);
  }
  return { leap, least };
};

/** The probe's offsets whose cars leapt (v1644b on main before #1644; the last two on main 47b2fa41). */
const LEAPT: readonly (readonly [VehicleModel, number, number])[] = [
  ["sedan", 0, 0.375],
  ["hatchback", 0, 0.375],
  ["hatchback", 0, 0.02],
  ["taxi", 0, 0.5625],
  ["hatchback", 0, 1.125],
  ["sedan", 1.3125, 1.3125],
];

describe("a car whose floor comes into the facing sides of two blocks (G-1256)", () => {
  it.each(LEAPT)("a %s over the field shifted %s, %s m moves less than 0.5 m in a step and stays off its roof", (model, ox, oz) => {
    const { leap, least } = overTheField(model, ox, oz);
    const told = `leap ${leap.toFixed(3)} m, least up ${least.toFixed(3)}`;
    expect(leap, told).toBeLessThan(0.5);
    expect(least, told).toBeGreaterThan(0.5);
  });
});

/** A level car at rest, its centre of mass at the origin. */
const levelCar = (model: VehicleModel): CarState => newCar(model, 0, 0, 0, 0);

/** The body's box corners (from its centre of mass, its frame). */
const corners = (model: VehicleModel): V3[] => {
  const { half, comHeight } = vehicleSpec(model);
  return [-1, 1].flatMap((x) => [-comHeight, 2 * half.y - comHeight].flatMap((y) => [-1, 1].map((z) => v3(x * half.x, y, z * half.z))));
};

/** How each of `points` (from the centre of mass, the body's frame) moved with the body from `before`. */
const shifts = (before: CarState, after: CarState, points: readonly V3[]): V3[] =>
  points.map((p) => sub(add(after.pos, toWorld(after.q, p)), add(before.pos, toWorld(before.q, p))));

/** The pairs of the traces (r from the centre of mass, a level car): the floor's points in the facing sides of two blocks. */
const OPPOSED: readonly (readonly [string, VehicleModel, readonly Contact[]])[] = [
  [
    "taxi 0, 0.5625",
    "taxi",
    [
      { r: v3(-0.935, -0.582, 1.647), n: v3(-1, 0, 0), depth: 0.0008 },
      { r: v3(0.885, -0.606, 1.666), n: v3(1, 0, 0), depth: 0.0797 },
    ],
  ],
  [
    "hatchback 0, 1.125",
    "hatchback",
    [
      { r: v3(-0.925, -0.586, -1.667), n: v3(-1, 0, 0), depth: 0.0023 },
      { r: v3(0.824, -0.628, -1.704), n: v3(1, 0, 0), depth: 0.1492 },
    ],
  ],
];

describe("the block of a pair of points whose ways out are opposite (G-1256, ADR-0120 D3, D4)", () => {
  // Their faces not at hand (`pushOut` alone), the deeper goes out alone: its point by its depth, the
  // body turning about the other end (no corner past 1.25 of it). On main 2.9 m; solved by the block
  // and cut to `MAX_CORRECTION`, its corners went 0.2 m with its points all but where they were.
  it.each(OPPOSED)("the ill-conditioned pair of %s moves the body by about its depth", (_, model, cs) => {
    const car = levelCar(model);
    const before = structuredClone(car);
    pushOut(car, vehicleSpec(model), cs, H);
    const deepest = Math.max(...cs.map((c) => c.depth));
    const along = shifts(before, car, cs.map((c) => c.r)).map((d, i) => Math.abs(dot(d, cs[i]!.n)));
    const far = Math.max(...shifts(before, car, corners(model)).map(length));
    const told = `along ${along.map((d) => d.toFixed(4)).join(", ")}, corner ${far.toFixed(4)}`;
    expect(Math.max(...along), told).toBeLessThanOrEqual(deepest + 1e-9);
    expect(far, told).toBeLessThanOrEqual(1.25 * deepest);
  });

  // Two rails 0.3 m high, 0.4 m wide, under the car's sides, its floor 5 cm in them, off its middle by
  // 1 cm: each side's points are 3 and 5 cm from the rails' outer faces. Out along the floor's face
  // (D3), the car rises onto them; out sideways, the deeper side alone shoved it 1.3 cm aside.
  it("the floor in the outer faces of two rails goes out up its face, not aside", () => {
    const spec = vehicleSpec("sedan");
    const g: CarGround = { heightAt: (x) => (Math.abs(Math.abs(x) - 0.75) < 0.2 ? 0.3 : 0) };
    const car = newCar("sedan", 0.01, 0, 0, 0);
    car.pos = v3(0.01, 0.3 - 0.05 - (DRIVE_OVER - restHeight(spec)), 0);
    const before = structuredClone(car);
    groundContacts(car, spec, g, H);
    expect(Math.abs(car.pos.x - before.pos.x)).toBeLessThan(1e-9);
    expect(car.pos.y - before.pos.y).toBeGreaterThan(0.04);
  });

  // The pair of sedan 1.3125, 1.3125 (condition 2.9e-3, solved by the block): its pseudo-impulses moved
  // it 0.83 m. The limit holds to first order (the turn is a quaternion's): within 1%.
  it("a pair solved by the block moves no corner of the body more than MAX_CORRECTION (0.2 m)", () => {
    const car = levelCar("sedan");
    const before = structuredClone(car);
    pushOut(car, vehicleSpec("sedan"), [
      { r: v3(-0.652, -0.598, 2.011), n: v3(-1, 0, 0), depth: 0.0273 },
      { r: v3(1.153, -0.529, 1.794), n: v3(1, 0, 0), depth: 0.0672 },
    ], H);
    const far = Math.max(...shifts(before, car, corners("sedan")).map(length));
    expect(far).toBeGreaterThan(0.01);
    expect(far).toBeLessThanOrEqual(0.2 * 1.01);
  });

  // `pushOut` reads the corners only where its move's bound (the middle's move and the turn at the farthest
  // corner) comes near the limit: a lone point 0.3-0.5 m into a step's face (rigid, all its depth at once) would
  // move its corners past it, under twice the limit, and is cut to it all the same.
  it.each([0.3, 0.4, 0.5])("a lone point %s m into a step's face moves no corner of the body more than MAX_CORRECTION", (depth) => {
    const car = levelCar("sedan");
    const before = structuredClone(car);
    pushOut(car, vehicleSpec("sedan"), [{ r: v3(0.9, -0.3, 1.2), n: v3(-1, 0, 0), depth }], H);
    const far = Math.max(...shifts(before, car, corners("sedan")).map(length));
    expect(far).toBeGreaterThan(0.15);
    expect(far).toBeLessThanOrEqual(0.2 * 1.01);
  });
});

describe("a pair of points at one spot, out the same way (ADR-0120 D3)", () => {
  // Two floor points 1 cm apart moving into the ground: one contact at their middle, its impulse shared
  // alike, whichever comes first. The first taking it all broke a car's mirror.
  const pair: Contact[] = [
    { r: v3(-0.9, -0.6, 1.9), n: v3(0, 1, 0), depth: 0.03 },
    { r: v3(-0.89, -0.6, 1.9), n: v3(0, 1, 0), depth: 0.03 },
  ];
  const run = (cs: readonly Contact[]): { car: CarState; jn: number[] } => {
    const car = levelCar("sedan");
    car.vel = v3(0, -2, 0);
    return { car, jn: pushOut(car, vehicleSpec("sedan"), cs, H) };
  };

  it("shares its impulse alike between the two", () => {
    const { jn } = run(pair);
    expect(jn[0]!).toBeGreaterThan(0);
    expect(Math.abs(jn[0]! - jn[1]!) / jn[0]!).toBeLessThan(1e-9);
  });

  it("moves the body alike whichever point comes first", () => {
    const a = run(pair).car;
    const b = run([pair[1]!, pair[0]!]).car;
    expect(length(sub(a.pos, b.pos))).toBeLessThan(1e-12);
    expect(Math.abs(a.q.w - b.q.w) + Math.abs(a.q.x - b.q.x) + Math.abs(a.q.y - b.q.y) + Math.abs(a.q.z - b.q.z)).toBeLessThan(1e-12);
    expect(length(sub(a.ang, b.ang))).toBeLessThan(1e-12);
  });
});
