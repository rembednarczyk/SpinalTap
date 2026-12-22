import { type DriveInput, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Quat, UP, add, fromYaw, qmul, toWorld, v3 } from "../src/world/vehicle/frame";
import { RIGHTING } from "../src/world/vehicle/righting";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar, wake } from "../src/world/vehicle/step";
import type { CarGround } from "../src/world/vehicle/car-ground";

/*
 * An overturned car (G-1158 round 2, the user's decision of 6.12): it lies on its side or its roof,
 * nothing of it under the ground, and after some 3 s all but still it turns back onto its wheels in
 * some 1 s, smoothly: no step moves it or turns it farther than a smooth turn does. Hers (someone at
 * the wheel) and one nobody drives alike.
 */

const DT = 1 / 60;
const SPEC = vehicleSpec("sedan");
const flat: CarGround = { heightAt: () => 0 };
/** A slope as Alchemia's ramp to P-1 (some 18%, 10°), rising towards +z. */
const ramp: CarGround = { heightAt: (_x, z) => 0.18 * z };
/** The most the floor of its box may dip under the ground: the step a car drives over (`vehicle-bank.test.ts`). */
const KERB = 0.3;

/** A turn of `angle` about the body's own forward axis (a roll). */
const rolled = (angle: number): Quat => ({ w: Math.cos(angle / 2), x: 0, y: 0, z: Math.sin(angle / 2) });

/** The deepest corner of its whole box under the ground (m, negative clear of it). */
const sunk = (car: CarState, g: CarGround): number => {
  let deepest = -Infinity;
  for (const y of [-SPEC.comHeight, 2 * SPEC.half.y - SPEC.comHeight]) {
    for (const x of [-SPEC.half.x, SPEC.half.x]) {
      for (const z of [-SPEC.half.z, SPEC.half.z]) {
        const p = add(car.pos, toWorld(car.q, v3(x, y, z)));
        deepest = Math.max(deepest, g.heightAt(p.x, p.z) - p.y);
      }
    }
  }
  return deepest;
};

/** The angle between two rotations (rad). */
const turned = (a: Quat, b: Quat): number => 2 * Math.acos(Math.min(1, Math.abs(a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z)));

/**
 * A sedan dropped from 1.5 m on `g` rolled over by `roll`, heading `yaw`, then `seconds` stepped with
 * `input`: the deepest its box went under the ground, when its turn back began and when it stood
 * upright again (s), the most a step moved or turned it while it turned back, and its end.
 */
const lieAndRise = (g: CarGround, roll: number, yaw: number, input: DriveInput | null, seconds = 8) => {
  const car = newCar("sedan", 0, g.heightAt(0, 0) + 1.5, 0, yaw);
  car.q = qmul(fromYaw(yaw), rolled(roll));
  let deepest = -Infinity;
  let upright = Infinity;
  let began = Infinity;
  let move = 0;
  let turn = 0;
  for (let t = 0; t < seconds; t += DT) {
    const [pos, q, righting] = [{ ...car.pos }, { ...car.q }, car.righting !== undefined];
    driveCar(car, input, g, DT);
    deepest = Math.max(deepest, sunk(car, g));
    if (righting || car.righting) {
      move = Math.max(move, Math.hypot(car.pos.x - pos.x, car.pos.y - pos.y, car.pos.z - pos.z));
      turn = Math.max(turn, turned(q, car.q));
    }
    if (began === Infinity && car.righting) began = t;
    if (upright === Infinity && t > 0.5 && toWorld(car.q, UP).y > 0.95) upright = t;
  }
  return { deepest, upright, began, move, turn, car };
};

describe("an overturned car (G-1158, the user's decision of 6.12)", () => {
  it.each([
    ["on its roof on flat ground", flat, Math.PI],
    ["on its left side on flat ground", flat, -Math.PI / 2],
    ["on its right side on flat ground", flat, Math.PI / 2],
    ["on its roof on a ramp", ramp, Math.PI],
    ["on its side on a ramp", ramp, Math.PI / 2],
  ])("lies %s, nothing under the ground, then turns smoothly back onto its wheels", (_name, g, roll) => {
    for (const [yaw, input] of [
      [0, null],
      [1, { throttle: 1, brake: 0, steer: 0, handbrake: false }],
      [2.5, null],
    ] as const) {
      const r = lieAndRise(g, roll, yaw, input);
      const at = `heading ${yaw}`;
      expect(r.deepest, at).toBeLessThan(KERB);
      // It lies the wait out (after its fall), then stands within the turn's time.
      expect(r.began, at).toBeGreaterThan(RIGHTING.wait);
      expect(r.upright, at).toBeLessThan(r.began + RIGHTING.turn + 0.2);
      // No jump: a step moves it no farther than its box's corner swings in a smooth 180° turn in a
      // second (some 9 cm at 1.15 m), and turns it no more than that turn does (0.079 rad).
      expect(r.move, at).toBeLessThan(0.1);
      expect(r.turn, at).toBeLessThan(0.1);
      // It ends on its wheels on the ground; nobody at the wheel, still.
      expect(r.car.wheels.every((w) => w.contact !== null), at).toBe(true);
      if (!input) expect(Math.hypot(r.car.vel.x, r.car.vel.y, r.car.vel.z), at).toBeLessThan(0.2);
    }
  });

  it.each([55, 60, -55, -60])("does not fall asleep leaning on two wheels and its body (rolled %i°): it turns back onto its wheels (G-1158 round 3)", (deg) => {
    // Let down just over the ground so tilted, it comes to rest on its two low wheels and the edge of
    // its body, up some 46° to 54° from the vertical: still, and not on its wheels.
    const car = newCar("sedan", 0, 0.2, 0, 0);
    car.q = rolled((deg * Math.PI) / 180);
    for (let i = 0; i < 60 * 8; i++) driveCar(car, null, flat, DT);
    expect(toWorld(car.q, UP).y).toBeGreaterThan(0.95);
    expect(car.wheels.every((w) => w.contact !== null)).toBe(true);
  });

  it("a knock while it turns back stops the turn: it moves with the blow, lies again and turns back once still (G-1158 round 3)", () => {
    const car = newCar("sedan", 0, 1.5, 0, 0);
    car.q = rolled(Math.PI);
    let i = 0;
    for (; i < 60 * 8 && !(car.righting && car.righting.t >= 0.4); i++) driveCar(car, null, flat, DT);
    expect(car.righting).toBeDefined();
    const x = car.pos.x;
    // Another car's blow, as `collideTraffic` gives it after the step.
    car.vel = v3(3, 0, 0);
    driveCar(car, null, flat, DT);
    expect(car.righting).toBeUndefined();
    expect(car.pos.x - x).toBeGreaterThan(0.03);
    for (let k = 0; k < 60 * 8; k++) driveCar(car, null, flat, DT);
    expect(toWorld(car.q, UP).y).toBeGreaterThan(0.95);
    expect(car.wheels.every((w) => w.contact !== null)).toBe(true);
  });

  it.each([
    ["nose", 2, 1.0, false],
    ["nose", 2, 1.3, false],
    ["nose", 2, 1.6, false],
    ["nose", 2.5, 1.2, false],
    ["side", 2, 0.4, false],
    ["side", 2, 0.6, false],
    ["side", 3, 0.9, true],
    ["side", 2.5, 0.9, true],
    ["side", 1.5, 0.7, true],
    ["side", 1.5, 0.8, true],
  ] as const)("tipped off a ledge (%s first, %f m drop, edge %f m off, someone at its wheel: %s): turns back at most twice in 40 s, then lies asleep or stands (G-1158 rounds 4, 5)", (way, drop, edge, held) => {
    // Standing at the edge with its nose or its side over it: it tips off and lies against the ledge,
    // its box over both levels. Turned upright on the ground under its centre alone, it stood in
    // the upper level, tipped over again and turned again every 6 s without end. Turned onto a spot
    // just wide enough, it slid off the edge again (round 5, at its wheel).
    const g: CarGround = { heightAt: (x, z) => ((way === "nose" ? z : x) > edge ? -drop : 0) };
    const car = newCar("sedan", 0, 0, 0, 0);
    const input: DriveInput | null = held ? { throttle: 0, brake: 0, steer: 0, handbrake: false } : null;
    let turns = 0;
    let deepest = -Infinity;
    for (let i = 0, was = false; i < 60 * 40; i++) {
      driveCar(car, input, g, DT);
      if (car.righting && !was) turns++;
      was = car.righting !== undefined;
      // Once turned (lying against the ledge's face, its box reached into it): the turn takes it
      // out, and nothing puts it back.
      if (turns > 0 && !car.righting) deepest = Math.max(deepest, sunk(car, g));
    }
    expect(turns).toBeLessThanOrEqual(2);
    if (held) expect(toWorld(car.q, UP).y).toBeGreaterThan(0.95);
    else expect(car.asleep).toBe(true);
    expect(deepest).toBeLessThan(KERB);
  });

  it.each([
    ["van", 60, 2.25, 0.9, 1],
    ["van", 60, 2.25, 0.65, 1],
    ["van", 90, 2.25, 0.15, 0],
    ["sedan", 60, 1.75, 0.15, 0],
    ["datsun", 60, 1.75, 0.4, 0],
    ["hatchback", 60, 1.75, 0.9, 0],
  ] as const)("a %s at its wheel tipped off a ledge %f° askew (%f m drop, edge %f m off, throttle %f): turns back at most twice in 120 s, stands, never under the floor (G-1158 round 6)", (model, angle, drop, edge, throttle) => {
    // Its outline with the margin round it fitted on no level within reach: it turned where it lay,
    // its box half in the step's face, and lay again some 4 s later, without end (the net that ends
    // a loop is off for a car someone drives); or the face threw it under the lower floor. Or, set
    // down well clear of the edge, the slip its tyres carried from the fall drove it back over it.
    const a = (angle * Math.PI) / 180;
    const g: CarGround = { heightAt: (x, z) => (x * Math.cos(a) + z * Math.sin(a) > edge ? -drop : 0) };
    const car = newCar(model, 0, 0, 0, 0);
    const input: DriveInput = { throttle, brake: 0, steer: 0, handbrake: false };
    let turns = 0;
    let lowest = Infinity;
    for (let i = 0, was = false; i < 60 * 120; i++) {
      driveCar(car, input, g, DT);
      if (car.righting && !was) turns++;
      was = car.righting !== undefined;
      lowest = Math.min(lowest, car.pos.y);
    }
    expect(turns).toBeLessThanOrEqual(2);
    expect(toWorld(car.q, UP).y).toBeGreaterThan(0.95);
    expect(lowest).toBeGreaterThan(-drop);
  });

  it("with someone at its wheel, it turns back however often it is thrown over again (G-1158 round 5)", () => {
    // Two turns that left it lying, and one nobody drives gives up (below): hers never does, the
    // user's decision of 6.12 is that her car always gets back onto its wheels.
    const car = newCar("sedan", 0, 1.5, 0, 0);
    car.q = rolled(Math.PI);
    const input: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
    let turns = 0;
    let flips = 0;
    let upFor = 0;
    for (let i = 0, was = false; i < 60 * 40; i++) {
      driveCar(car, input, flat, DT);
      if (car.righting && !was) turns++;
      was = car.righting !== undefined;
      upFor = toWorld(car.q, UP).y > 0.95 && !car.righting ? upFor + DT : 0;
      // A second on its wheels, and something throws it onto its roof again: thrice.
      if (upFor >= 1 && flips < 3) {
        car.q = rolled(Math.PI);
        car.pos = add(car.pos, v3(0, 1.5, 0));
        car.asleep = false;
        flips++;
        upFor = 0;
      }
    }
    expect(flips).toBe(3);
    expect(turns).toBe(4);
    expect(toWorld(car.q, UP).y).toBeGreaterThan(0.95);
  });

  it("gives up after two turns that left it lying: it lies on and sleeps, until something wakes it (G-1158 round 4)", () => {
    const car = newCar("sedan", 0, 1.5, 0, 0);
    car.q = rolled(Math.PI);
    car.rightings = { n: 2, stood: 0 };
    for (let i = 0; i < 60 * 10; i++) driveCar(car, null, flat, DT);
    expect(car.righting).toBeUndefined();
    expect(car.asleep).toBe(true);
    expect(toWorld(car.q, UP).y).toBeLessThan(-0.9);
    // A knock or someone getting in wakes it: it tries anew, and stands.
    wake(car);
    for (let i = 0; i < 60 * 6; i++) driveCar(car, null, flat, DT);
    expect(toWorld(car.q, UP).y).toBeGreaterThan(0.95);
    // Asleep on its wheels, its tries are forgotten.
    expect(car.asleep).toBe(true);
    expect(car.rightings).toBeUndefined();
  });

  it("jolted now and then as it lies, it turns back within its wait and a second of coming to rest, not later (G-1236)", () => {
    // Perched on a ledge's edge, a van's stick-slip (0.5-0.8 m/s for a step or a few) set its seconds
    // lain back to nothing 2.8 s into its wait: it lay 5 s longer. A jolt here: a wheel's spring kicks
    // it 2 cm up off its roof, a step or two over `STILL`; jolted under its wait, it never turned.
    // The seeds: the jolts 0.5, 0.7 and 0.9 s apart.
    const waited = [0.5, 0.7, 0.9].map((every) => {
      const car = newCar("sedan", 0, 1.5, 0, 0);
      car.q = rolled(Math.PI);
      let rest = Infinity;
      for (let i = 0; i < 60 * 12; i++) {
        const t = i * DT;
        if (rest === Infinity && car.overturned !== undefined && t > 0.5) rest = t;
        if (t > rest && Math.round((t - rest) / DT) % Math.round(every / DT) === 0) car.vel = add(car.vel, v3(0, 0.6, 0));
        driveCar(car, null, flat, DT);
        if (car.righting) return t - rest;
      }
      return Infinity;
    });
    const median = [...waited].sort((a, b) => a - b)[1]!;
    expect(median, waited.map((s) => s.toFixed(2)).join(", ")).toBeGreaterThan(RIGHTING.wait);
    expect(median, waited.map((s) => s.toFixed(2)).join(", ")).toBeLessThan(RIGHTING.wait + 1);
  });

  it("a car that stood still on its wheels as long as it takes to fall asleep has forgotten its wait: it lies the whole of it anew (G-1236)", () => {
    // The most it counts lying: its wait and its search for a spot (`SWEEP.reads` over `perStep`, 24 steps).
    const car = newCar("sedan", 0, 0, 0, 0);
    car.overturned = RIGHTING.wait + 0.4;
    for (let i = 0; i < 60 && !car.asleep; i++) driveCar(car, null, flat, DT);
    expect(car.overturned).toBeUndefined();
    // Thrown onto its roof again, it waits its whole wait.
    car.asleep = false;
    car.q = rolled(Math.PI);
    car.pos = add(car.pos, v3(0, 1.5, 0));
    let began = Infinity;
    for (let i = 0; i < 60 * 8 && began === Infinity; i++) {
      driveCar(car, null, flat, DT);
      if (car.righting) began = i * DT;
    }
    expect(began).toBeGreaterThan(RIGHTING.wait);
  });

  it("stays upright on its wheels: a car standing never starts a turn", () => {
    const car = newCar("sedan", 0, 0, 0, 0.3);
    for (let i = 0; i < 60 * 5; i++) driveCar(car, null, ramp, DT);
    expect(car.righting).toBeUndefined();
    expect(car.overturned).toBeUndefined();
  });
});
