import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Entity } from "../src";
import { GRAVITY, staticSag } from "../src/world/vehicle/body";
import { SCRAPE, bodyUnder } from "../src/world/vehicle/body-ground";
import { type Quat, type V3, add, fromYaw, qmul, scale, toWorld, v3 } from "../src/world/vehicle/frame";
import { type CarState, mountOf, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import { bumpyGround, type Lying } from "../src/world/vehicle/run-over";
import type { CarGround } from "../src/world/vehicle/car-ground";

/*
 * A car driven nose first off a ledge (G-1198 round 2): slowly, its front wheels go over the edge and
 * its floor comes to rest on it, its centre of mass behind it, its rear tyres under too little of its
 * weight to pull it off (high-centred); faster, it bridges the step, its nose on the lower floor. Once
 * the edge no longer went into its floor, it stayed there for good and nobody could drive it away.
 * With one wheel on a block (G-1201), its floor on the block's corner bears some of its weight too, but
 * its wheels drive it off: it is not turned upright.
 */

const DT = 1 / 60;
const HELD: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
const EDGE = 3;

/** It stands on its four wheels, upright, not turning. */
const standing = (car: CarState): boolean => car.wheels.every((w) => w.contact !== null) && toWorld(car.q, v3(0, 1, 0)).y > 0.95 && !car.righting;

/** How far it gets (m, level) in 4 s at full throttle or in reverse (the brake held at a standstill), the farther. */
const away = (car: CarState, g: CarGround): number =>
  Math.max(
    ...[{ ...HELD, throttle: 1 }, { ...HELD, brake: 1 }].map((input) => {
      const c = structuredClone(car);
      for (let i = 0; i < 60 * 4; i++) driveCar(c, input, g, DT);
      return Math.hypot(c.pos.x - car.pos.x, c.pos.z - car.pos.z);
    }),
  );

// One test per ledge and model, nine runs each (G-1260): the eighteen runs of a ledge in one test took
// 13-14 s of the 20 s limit and timed out on a slower CI runner. The runs and their checks are the same.
const LEDGE_CASES = [1.5, 3].flatMap((drop) => (["sedan", "hatchback", "van"] as VehicleModel[]).map((model) => [drop, model] as const));

describe("a car driven nose first off a ledge (G-1198 round 2)", () => {
  it.each(LEDGE_CASES)("off a %f m ledge, a %s stands on its wheels within 16 s and drives away", (drop, model) => {
    const g: CarGround = { heightAt: (_x, z) => (z > EDGE ? -drop : 0) };
    for (const yaw of [0, 0.15, -0.3]) {
      for (const throttle of [0.2, 0.5, 0.8]) {
        const car = newCar(model, 0, 0, 0, yaw);
        for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
        for (let i = 0; i < 60 * 16; i++) driveCar(car, i < 60 ? { ...HELD, throttle } : HELD, g, DT);
        const at = `${model}, heading ${yaw}, throttle ${throttle}`;
        expect(standing(car), at).toBe(true);
        expect(away(car, g), at).toBeGreaterThan(3);
      }
    }
  });
});

/** The middle of three (a seed's median, CLAUDE.md: a threshold of a simulation over three seeds). */
const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[1]!;

/**
 * A `model` driven nose first at a light throttle for a second off a 1.5 m ledge, the ground falling
 * `slope` per metre towards it, then 19 s with its driver at no pedal: its turns upright, whether it
 * stands on its wheels at the end, and how far it gets from there (`away`).
 */
const offTheSlope = (model: VehicleModel, slope: number) => {
  const g: CarGround = { heightAt: (_x, z) => -slope * z - (z > EDGE ? 1.5 : 0) };
  const car = newCar(model, 0, 0, 0, 0);
  for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
  let turns = 0;
  for (let i = 0; i < 60 * 20; i++) {
    const turning = car.righting !== undefined;
    driveCar(car, i < 60 ? { ...HELD, throttle: 0.2 } : HELD, g, DT);
    if (!turning && car.righting) turns++;
  }
  return { turns, stands: standing(car) ? 1 : 0, away: away(car, g) };
};

describe("a car turned upright by a ledge on ground falling towards it (G-1210)", () => {
  // The seeds: the ground's fall, 2-3% (the city's at 70,-50). Set down 0.4-0.7 m from the edge, its
  // driver at no pedal, it rolled over the edge again and was turned again.
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s is turned upright once, stands on its wheels with its driver at no pedal, and drives away", (model) => {
    const runs = [0.02, 0.025, 0.03].map((slope) => offTheSlope(model, slope));
    const at = runs.map((r) => `${r.turns} turns, stands ${r.stands}, ${r.away.toFixed(1)} m`).join("; ");
    expect(median(runs.map((r) => r.turns)), at).toBe(1);
    expect(median(runs.map((r) => r.stands)), at).toBe(1);
    expect(median(runs.map((r) => r.away)), at).toBeGreaterThan(3);
  });
});

/** Its up farther off the vertical than friction holds a floor on a slope (atan `SCRAPE`, 27°). */
const PAST_FRICTION = 1 / Math.hypot(1, SCRAPE);

/** It rests on its body alone (G-1204): its wheels in the air, its floor tipped past `PAST_FRICTION`, still, not being turned. */
const perched = (car: CarState): boolean =>
  car.wheels.every((w) => w.contact === null) &&
  toWorld(car.q, v3(0, 1, 0)).y < PAST_FRICTION &&
  !car.righting &&
  Math.hypot(car.vel.x, car.vel.y, car.vel.z) < 0.1 &&
  Math.hypot(car.ang.x, car.ang.y, car.ang.z) < 0.1;

describe("a car perched on a ledge's edge on its floor tipped past what friction holds (G-1204)", () => {
  // The edge in its floor pushed it up along the ground's normal, the friction of a level floor across
  // it: a hatchback hung on a 1.5 m ledge at 45° with its wheels in the air until turned upright. At
  // throttle 0.5 its bumper on the lower floor and its floor on the edge hold it at 35° (a ladder on
  // two points, each with `SCRAPE`, holds there); at 0.35 it comes down onto a wheel.
  it("off a 1.5 m ledge, a hatchback does not rest on its floor's edge with its wheels in the air for 2 s", () => {
    const g: CarGround = { heightAt: (_x, z) => (z > EDGE ? -1.5 : 0) };
    const longest = [-0.3, 0, 0.3].map((yaw) => {
      const car = newCar("hatchback", 0, 0, 0, yaw);
      for (const w of car.wheels) w.compression = staticSag(vehicleSpec("hatchback"));
      let [run, most] = [0, 0];
      for (let i = 0; i < 60 * 10; i++) {
        driveCar(car, i < 60 ? { ...HELD, throttle: 0.35 } : HELD, g, DT);
        run = perched(car) ? run + 1 : 0;
        most = Math.max(most, run);
      }
      return most * DT;
    });
    expect(median(longest), longest.map((s) => s.toFixed(2)).join(", ")).toBeLessThan(2);
  });

  // The pattern alone, a block on a slope: a car on its roof on a flight of stairs steeper than
  // atan(`SCRAPE`) lies on the steps' edges only, and slides down them.
  it("a car on its roof on 36° stairs slides down them within 2 s at any heading", () => {
    const STEP = { rise: 0.18, run: 0.25 } as const;
    const spec = vehicleSpec("sedan");
    const slope = Math.atan2(STEP.rise, STEP.run);
    const turn = (a: V3, angle: number): Quat => ({ w: Math.cos(angle / 2), x: a.x * Math.sin(angle / 2), y: a.y * Math.sin(angle / 2), z: a.z * Math.sin(angle / 2) });
    const moved = [-0.3, 0, 0.3].map((yaw) => {
      const along = v3(Math.sin(yaw), 0, Math.cos(yaw));
      const g: CarGround = { heightAt: (x, z) => STEP.rise * Math.floor((x * along.x + z * along.z) / STEP.run) };
      const car = newCar("sedan", 0, 0, 0, yaw);
      // On its roof, its nose up the stairs, its roof on the line of the steps' edges.
      car.q = qmul(turn(v3(along.z, 0, -along.x), -slope), qmul(turn(along, Math.PI), fromYaw(yaw)));
      const n = v3(-along.x * Math.sin(slope), Math.cos(slope), -along.z * Math.sin(slope));
      const roof = 2 * spec.half.y - spec.comHeight;
      car.pos = add(scale(along, 4 * Math.cos(slope)), add(v3(0, 4 * Math.sin(slope), 0), scale(n, roof + 0.005)));
      const from = { ...car.pos };
      for (let i = 0; i < 60 * 2; i++) driveCar(car, HELD, g, DT);
      return (from.x - car.pos.x) * along.x + (from.z - car.pos.z) * along.z;
    });
    expect(median(moved), moved.map((m) => m.toFixed(2)).join(", ")).toBeGreaterThan(0.5);
  });
});

describe("a van perched nose first on the edge of a 2.5-3.5 m ledge (G-1233)", () => {
  // Its rear wheel's ray slid off the edge with the wheel still on it and found the top again deep in
  // the stroke: the spring gave back what it never took in, a rock a second, never still to be turned.
  it.each([2.5, 2.9, 3, 3.5])("off a %f m ledge, it stands on its wheels after 16 s at any heading near straight", (drop) => {
    const g: CarGround = { heightAt: (_x, z) => (z > EDGE ? -drop : 0) };
    for (const yaw of [0, 0.005, -0.005, 0.01, -0.01, 0.02]) {
      for (const throttle of [0.6, 0.8, 1]) {
        const car = newCar("van", 0, 0, 0, yaw);
        for (const w of car.wheels) w.compression = staticSag(vehicleSpec("van"));
        for (let i = 0; i < 60 * 16; i++) driveCar(car, i < 60 ? { ...HELD, throttle } : HELD, g, DT);
        expect(standing(car), `heading ${yaw}, throttle ${throttle}`).toBe(true);
      }
    }
  });
});

describe("a car standing on someone lying, who gets up (G-1233, verifier of #1602)", () => {
  // The wheel kept its last contact on the body's bump once the bump was gone: 0.16-0.2 m over the road for good.
  it.each(["sedan", "hatchback", "van", "delivery", "taxi", "datsun"] as VehicleModel[])("a %s's front wheel comes down onto the road within a second", (model) => {
    const flat: CarGround = { heightAt: () => 0 };
    const car = newCar(model, 0, 0, 0, 0);
    for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
    const m = add(car.pos, toWorld(car.q, mountOf(vehicleSpec(model), 0)));
    // Lying along the car under its front left wheel, the bump of `bumpyGround` under the tyre.
    const body: Lying = { e: { id: 1 } as unknown as Entity, a: { x: m.x, z: m.z - 0.85 }, b: { x: m.x, z: m.z + 0.85 }, y: 0, ya: 0, yb: 0 };
    const on = bumpyGround(flat, [body]);
    for (let i = 0; i < 60 * 3; i++) driveCar(car, HELD, on, DT);
    expect(car.wheels[0]!.contact!.y, "on the bump").toBeGreaterThan(0.05);
    for (let i = 0; i < 60; i++) driveCar(car, HELD, bumpyGround(flat, []), DT);
    for (const w of car.wheels) expect(w.contact?.y ?? 1, "a wheel over the road").toBeLessThan(0.02);
  });
});


/**
 * A `model` with wheel `wheel` on a 0.3 m block reaching `half` m each way of it (its floor on the
 * block's corner; its middle `inboard` m in from the wheel's), 6 s with its driver at rest, then
 * `seconds` under `pedal` (reverse, the brake held at a standstill): the turns upright it took and how
 * far it got (m, level).
 */
const offTheBlock = (model: VehicleModel, wheel: number, half: number, seconds: number, pedal: Partial<DriveInput> = { brake: 1 }, inboard = 0): { turns: number; away: number } => {
  const w = mountOf(vehicleSpec(model), wheel);
  const cx = w.x - Math.sign(w.x) * inboard;
  const g: CarGround = { heightAt: (x, z) => (Math.abs(x - cx) < half && Math.abs(z - w.z) < half ? 0.3 : 0) };
  const car = newCar(model, 0, 0, 0, 0);
  for (const wh of car.wheels) wh.compression = staticSag(vehicleSpec(model));
  let turns = 0;
  const step = (input: DriveInput): void => {
    const turning = car.righting !== undefined;
    driveCar(car, input, g, DT);
    if (!turning && car.righting) turns++;
  };
  for (let i = 0; i < 60 * 6; i++) step(HELD);
  const from = { ...car.pos };
  for (let i = 0; i < 60 * seconds; i++) step({ ...HELD, ...pedal });
  return { turns, away: Math.hypot(car.pos.x - from.x, car.pos.z - from.z) };
};

describe("a car with one wheel on a 0.3 m block (G-1201)", () => {
  // The three seeds: the wheel on the block, front left, front right and rear left.
  const SEEDS = [0, 1, 2];
  const told = (runs: { turns: number; away: number }[]): string => runs.map((r) => `${r.turns} turns, ${r.away.toFixed(1)} m`).join("; ");

  it.each(["sedan", "hatchback", "van", "delivery"] as VehicleModel[])("a %s stands there with its driver past the turn's wait, then reverses off it, never turned upright", (model) => {
    const runs = SEEDS.map((wheel) => offTheBlock(model, wheel, 0.5, 4));
    expect(median(runs.map((r) => r.turns)), told(runs)).toBe(0);
    expect(median(runs.map((r) => r.away)), told(runs)).toBeGreaterThan(3);
  });

  // G-1209: driven on at a light throttle, the block 0.15 m in from its front right wheel and 0.8-1.2 m
  // wide (the seeds), its floor beached on the block's edge; turned upright 0.5 m back with the block
  // under its floor ahead of its middle row, it drove onto it again and was turned again every 3-4 s.
  it.each(["sedan", "hatchback", "van", "delivery"] as VehicleModel[])("a %s driven on at a light throttle onto a block under its floor is turned upright once and drives away (G-1209)", (model) => {
    const runs = [0.4, 0.5, 0.6].map((half) => offTheBlock(model, 1, half, 12, { throttle: 0.3 }, 0.15));
    expect(median(runs.map((r) => r.turns)), told(runs)).toBeLessThanOrEqual(1);
    expect(median(runs.map((r) => r.away)), told(runs)).toBeGreaterThan(3);
  });

  // Before ADR-0120 E1 its floor was read at its rows and, near the ground, along its sides: the block's
  // edge went into it unseen between them and caught it, it got nowhere in reverse and was turned upright
  // once. Read whole, its floor slides off the edge and it reverses off the block on its own (the user's
  // decision of 12.12).
  it("a hatchback whose floor a wider block holds reverses off it on its own, never turned upright", () => {
    const runs = BLOCK_SEEDS.map(heldByTheBlock);
    const at = runs.map((r) => `${r.resting} turns resting, floor ${r.floor.toFixed(3)} m, wheels ${r.carried.toFixed(2)}; ${r.turns} turns, ${r.away.toFixed(1)} m`).join("; ");
    // What the test is about holds: its floor on the block, its body bearing its weight (`BEARS`, 0.75), not turned at rest.
    expect(median(runs.map((r) => r.resting)), at).toBe(0);
    expect(median(runs.map((r) => r.floor)), at).toBeGreaterThan(-0.01);
    expect(median(runs.map((r) => r.carried)), at).toBeLessThan(0.75);
    expect(median(runs.map((r) => r.turns)), at).toBe(0);
    expect(median(runs.map((r) => r.away)), at).toBeGreaterThan(3);
  });
});

/**
 * A `model` driven at a light throttle for 18 s from the start over a field of 0.3 m blocks 0.4 m wide,
 * 1.5 m apart each way, shifted (`ox`, `oz`) m (`roof`: dropped onto it on its roof from 1.5 m): the turns
 * upright it took, the most it moved in a step (m) and its least up.
 */
const overTheField = (model: VehicleModel, ox: number, oz: number, roof = false): { turns: number; leap: number; least: number } => {
  const cell = (v: number): boolean => Math.abs((((v % 1.5) + 1.5) % 1.5) - 0.75) < 0.2;
  const g: CarGround = { heightAt: (x, z) => (cell(x + ox) && cell(z + oz) ? 0.3 : 0) };
  const car = newCar(model, 0, roof ? 1.5 : 0, 0, 0);
  if (roof) car.q = { w: 0, x: 0, y: 0, z: 1 };
  for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
  let turns = 0;
  let leap = 0;
  let least = 1;
  for (let i = 0; i < 60 * 18; i++) {
    const turning = car.righting !== undefined;
    const from = car.pos;
    driveCar(car, { ...HELD, throttle: 0.3 }, g, DT);
    if (!turning && car.righting) turns++;
    leap = Math.max(leap, Math.hypot(car.pos.x - from.x, car.pos.y - from.y, car.pos.z - from.z));
    least = Math.min(least, toWorld(car.q, v3(0, 1, 0)).y);
  }
  return { turns, leap, least };
};

/**
 * The most a car may move in a step over the field (m): 30 m/s, twenty times the 1.4 m/s it reaches
 * there at its light throttle, and more than the body's push out of a 0.3 m block (0.07 m at most on
 * main). Jammed between two blocks with its push out halved each side (v1644), a hatchback went
 * nowhere, sank its floor 0.21 m into them and leapt 17.7 m in a step onto its roof. Its seeds lie
 * in the row of offsets x 0, 2 cm from the leaps of G-1256 (the floor in the facing sides of two
 * blocks, its pair's block all but singular): no longer a broken step since ADR-0120 D3 and D4
 * (`vehicle-block-pair.test.ts`).
 */
const LEAP = 0.5;

describe("a car on a field of 0.3 m blocks (G-1209 round 2)", () => {
  // The seeds: the field shifted under it. Its search's reads of its whole floor took up their cap and it
  // was turned where it lay, onto the blocks under its floor, 4 times in 18 s; on main 1-2.
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s driven over it is turned upright at most twice in 18 s", (model) => {
    const runs = [
      [0, 0],
      [0.1, 0.1],
      [0.1, 0],
    ].map(([ox, oz]) => overTheField(model, ox!, oz!));
    const told = runs.map((r) => `${r.turns} turns, leap ${r.leap.toFixed(3)} m, least up ${r.least.toFixed(2)}`).join("; ");
    expect(median(runs.map((r) => r.turns)), told).toBeLessThanOrEqual(2);
    // No seed's: a leap through the field or a car on its roof is no spread of seeds but a broken step.
    expect(Math.max(...runs.map((r) => r.leap)), told).toBeLessThan(LEAP);
    expect(Math.min(...runs.map((r) => r.least)), told).toBeGreaterThan(0.5);
  });

  // G-1263: no spot within its search's reach clear of the blocks under its whole floor, the turn set it on
  // its wheels, its floor on the blocks between its rows (their reads clear), and turned it again where it
  // stood every 4.4 s.
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s dropped onto it on its roof is turned upright once, not again where it was set down", (model) => {
    const runs = [
      [0, 0],
      [0.1, 0.1],
      [0.1, 0],
    ].map(([ox, oz]) => overTheField(model, ox!, oz!, true));
    const told = runs.map((r) => `${r.turns} turns, least up ${r.least.toFixed(2)}`).join("; ");
    expect(median(runs.map((r) => r.turns)), told).toBe(1);
  });

  // G-1263 round 3: blocks 0.4 m wide 1.2 m apart, driven on in an arc. Its spot's rest read from the plane
  // under its centre, a block's top, the turn set it there with its wheels in the gaps round the block and
  // its floor on it, and turned it again where it stood every 4.2 s (7 times in 30 s for the sedan).
  it.each(["sedan", "hatchback", "datsun", "taxi"] as VehicleModel[])("a %s driven on a field of blocks 1.2 m apart is not turned again where it was turned", (model) => {
    const cell = (v: number): boolean => Math.abs((((v % 1.2) + 1.2) % 1.2) - 0.6) < 0.2;
    const runs = [
      [0, 0],
      [0.1, 0.1],
      [0.4, 0.2],
    ].map(([ox, oz]) => {
      const g: CarGround = { heightAt: (x, z) => (cell(x + ox!) && cell(z + oz!) ? 0.3 : 0) };
      const car = newCar(model, 0, 0, 0, 0);
      for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
      let again = 0;
      let last: { x: number; z: number; i: number } | null = null;
      for (let i = 0; i < 60 * 30; i++) {
        const turning = car.righting !== undefined;
        driveCar(car, { ...HELD, throttle: 0.6, steer: i < 60 * 15 ? 0.3 : -0.3 }, g, DT);
        if (turning || !car.righting) continue;
        if (last && i - last.i < 60 * 6 && Math.hypot(car.pos.x - last.x, car.pos.z - last.z) < 1) again++;
        last = { x: car.pos.x, z: car.pos.z, i };
      }
      return again;
    });
    expect(median(runs), `turned again where it was turned: ${runs.join(", ")}`).toBe(0);
  });

  it("a car nobody drives, beached on it, is not turned and falls asleep within 6 s (G-1263)", () => {
    const cell = (v: number): boolean => Math.abs((((v % 1.5) + 1.5) % 1.5) - 0.75) < 0.2;
    const g: CarGround = { heightAt: (x, z) => (cell(x) && cell(z) ? 0.3 : 0) };
    const car = newCar("sedan", 0, 0, 0, 0);
    for (const w of car.wheels) w.compression = staticSag(vehicleSpec("sedan"));
    let turned = false;
    for (let i = 0; i < 60 * 6; i++) {
      driveCar(car, null, g, DT);
      turned ||= car.righting !== undefined;
    }
    expect(turned).toBe(false);
    expect(car.asleep).toBe(true);
  });
});

/**
 * The three seeds of a wider block (G-1201): where along the hatchback its middle lies (m, its centre
 * 0), between its axles. Its floor is set on the block, not thrown there: a car set down with a wheel
 * in a block was thrown off it by its spring past the bump stop and landed with its floor on it
 * (G-1203); set down on it, it stood on its wheel and reversed off.
 */
const BLOCK_SEEDS = [-0.2, 0, 0.2];

/**
 * A hatchback over a 0.3 m block 1.2 m square under its left side (its middle `z` m along it), 6 s with
 * its driver at rest, then 8 s in reverse: its turns upright at rest, its floor's lowest point under the
 * ground (m, ≥ 0 on the block) and its wheels' share of its weight once it settled, its turns upright in
 * reverse and how far it got (m, level).
 */
const heldByTheBlock = (z: number) => {
  const spec = vehicleSpec("hatchback");
  const g: CarGround = { heightAt: (x, at) => (Math.abs(x + 1.05) < 0.6 && Math.abs(at - z) < 0.6 ? 0.3 : 0) };
  const car = newCar("hatchback", 0, 0, 0, 0);
  for (const w of car.wheels) w.compression = staticSag(spec);
  let turns = 0;
  const step = (input: DriveInput): void => {
    const turning = car.righting !== undefined;
    driveCar(car, input, g, DT);
    if (!turning && car.righting) turns++;
  };
  for (let i = 0; i < 60 * 6; i++) step(HELD);
  const resting = turns;
  const floor = bodyUnder("hatchback", spec, car, g, false);
  const carried = car.wheels.reduce((sum, w) => sum + w.load, 0) / (spec.mass * GRAVITY);
  const from = { ...car.pos };
  for (let i = 0; i < 60 * 8; i++) step({ ...HELD, brake: 1 });
  return { resting, floor, carried, turns: turns - resting, away: Math.hypot(car.pos.x - from.x, car.pos.z - from.z) };
};
