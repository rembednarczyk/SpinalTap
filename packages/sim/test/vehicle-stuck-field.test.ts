import { type CarSnapshot, type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { staticSag } from "../src/world/vehicle/body";
import { floorUnder } from "../src/world/vehicle/body-ground";
import type { CarGround } from "../src/world/vehicle/car-ground";
import type { Entity } from "../src";
import { PLAYER_CAR_ID_BASE, carsSnapshot, restoreCars } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";

/*
 * A car its driver drives on a field of blocks 0.4 m wide, wider than its turn's search reaches, with no
 * spot where its wheels stand on the ground and its floor clear of the blocks (G-1267): its floor on the
 * blocks' tops, its wheels in the gaps, its tyres' grip less than its floor's scrape. Once its floor no
 * longer went into the blocks (G-1254) nor was it turned where it stood (G-1263), it stood there for good
 * (18 runs of 18); on main it got away in 5-6 of them, and only through those two.
 */

const DT = 1 / 60;

/** The blocks `h` m high, `pitch` m apart each way, shifted (`ox`, `oz`) m. */
const field = (h: number, pitch: number, ox: number, oz: number): CarGround => {
  const cell = (v: number): boolean => Math.abs((((v % pitch) + pitch) % pitch) - pitch / 2) < 0.2;
  return { heightAt: (x, z) => (cell(x + ox) && cell(z + oz) ? h : 0) };
};

/** The verifier's probe of E1 (v1681): throttle 0.6 for 15 s, steered 0.3 one way, then the other, then the brake (reverse at a standstill) for 15 s. */
const probeInput = (i: number): DriveInput =>
  i < 60 * 15 ? { throttle: 0.6, brake: 0, steer: i < 60 * 7.5 ? 0.3 : -0.3, handbrake: false } : { throttle: 0, brake: 1, steer: 0, handbrake: false };

/**
 * `model` through the probe's first 15 s, under the throttle (the brake's 15 s past them in the report's
 * runs, over the test's time: 9 runs of 30 s took 4.4 s here and over 20 s on CI). How far it ended from
 * its start (m, level), its turns within 1 m and 6 s of the one before (turned where it was turned), how
 * deep its floor went into a block (`floorUnder`) and the most a step moved it off its velocity's move
 * (m), past its first second (set down on the blocks) and outside its turns.
 */
const driven = (model: VehicleModel, g: CarGround): { away: number; again: number; deep: number; jump: number } => {
  const spec = vehicleSpec(model);
  const car = newCar(model, 0, 0, 0, 0);
  for (const w of car.wheels) w.compression = staticSag(spec);
  let again = 0;
  let deep = 0;
  let jump = 0;
  let last: { x: number; z: number; i: number } | null = null;
  for (let i = 0; i < 60 * 15; i++) {
    const turning = car.righting !== undefined;
    const [p, v] = [{ ...car.pos }, { ...car.vel }];
    driveCar(car, probeInput(i), g, DT);
    if (!turning && car.righting) {
      if (last && i - last.i < 60 * 6 && Math.hypot(car.pos.x - last.x, car.pos.z - last.z) < 1) again++;
      last = { x: car.pos.x, z: car.pos.z, i };
    }
    if (turning || car.righting || i < 60) continue;
    jump = Math.max(jump, Math.hypot(car.pos.x - p.x - v.x * DT, car.pos.y - p.y - v.y * DT, car.pos.z - p.z - v.z * DT));
    deep = Math.max(deep, floorUnder(model, spec, car, g));
  }
  return { away: Math.hypot(car.pos.x, car.pos.z), again, deep, jump };
};

describe("a driven car on a field of blocks with no spot within its turn's reach (G-1267)", () => {
  // The seeds: the field shifted under it, those of G-1263 round 3; the models those of G-1209 round 2,
  // one test each (the probe's 18 runs of 30 s, six models, in the report). Without the crawl none of
  // them got 2 m away. On the 1.5 m field the wheels hang free in two seeds of three: nothing pulls it.
  it.each([
    [0.3, 1.2, "sedan"],
    [0.3, 1.2, "hatchback"],
    [0.3, 1.2, "van"],
    [0.35, 1.5, "sedan"],
    [0.35, 1.5, "hatchback"],
    [0.35, 1.5, "van"],
  ] as [number, number, VehicleModel][])("on %f m blocks %f m apart a %s crawls 2 m away in a seed, its floor out of the blocks, never turned where it was turned", (h, pitch, model) => {
    const runs = [
      [0, 0],
      [0.1, 0.1],
      [0.4, 0.2],
    ].map(([ox, oz]) => driven(model, field(h, pitch, ox!, oz!)));
    const told = runs.map((r) => `${r.away.toFixed(1)} m, ${r.again} again, floor ${r.deep.toFixed(3)}, jump ${r.jump.toFixed(3)}`).join("; ");
    expect(Math.max(...runs.map((r) => r.away)), told).toBeGreaterThanOrEqual(2);
    expect(Math.max(...runs.map((r) => r.again)), told).toBe(0);
    // The thresholds of G-1254 (`vehicle-floor-blocks.test.ts`): its floor 3 cm in a block at the median, no step's push past 5 cm.
    expect([...runs.map((r) => r.deep)].sort((a, b) => a - b)[1], told).toBeLessThanOrEqual(0.03);
    expect(Math.max(...runs.map((r) => r.jump)), told).toBeLessThanOrEqual(0.05);
  });
});

/** How a car lies on the slope: on its `roof`, on the field's `blocks`, at heading `yaw`, on a `rise` (m/m along z). */
type Slope = { roof?: boolean; blocks?: boolean; yaw?: number; rise?: number };

/**
 * `model` on ground rising along z (`rise`, 15%; `blocks`: with the 1.5 m field's 0.35 m blocks on it, its
 * wheels hanging in the gaps, so no hold of a car set down on its wheels keeps it, `setDown`), on its
 * wheels or its roof, its turns given up (two that left it lying, as a saved game may hold them) and its
 * driver at `input` for `seconds`: how far it moved (m, level) and how far down the slope.
 */
const onTheSlope = (model: VehicleModel, at: Slope, input: DriveInput, seconds: number): { moved: number; down: number } => {
  const { roof = false, blocks = false, yaw = 0, rise = 0.15 } = at;
  const cell = (v: number): boolean => Math.abs((((v % 1.5) + 1.5) % 1.5) - 0.75) < 0.2;
  const g: CarGround = { heightAt: (x, z) => rise * z + (blocks && cell(x) && cell(z) ? 0.35 : 0) };
  const car = newCar(model, 0, roof ? 1.5 : 0.35, 0, yaw);
  if (roof) car.q = { w: 0, x: 0, y: 0, z: 1 };
  for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
  // Settled first, its driver's hands off the pedals, then given up.
  for (let i = 0; i < 60; i++) driveCar(car, { throttle: 0, brake: 0, steer: 0, handbrake: false }, g, DT);
  car.rightings = { n: 2, stood: 0 };
  const from = { ...car.pos };
  for (let i = 0; i < 60 * seconds; i++) driveCar(car, input, g, DT);
  return { moved: Math.hypot(car.pos.x - from.x, car.pos.z - from.z), down: from.z - car.pos.z };
};

describe("a car that gave up its turns back on a slope (G-1267)", () => {
  const HANDS_OFF: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  // Its floor's scrape holds it on the slope (0.15 under `SCRAPE` 0.5): unscraped, it slid down it.
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s beached on blocks with its driver's hands off the pedals does not slide down on its floor", (model) => {
    expect(onTheSlope(model, { blocks: true }, HANDS_OFF, 2.5).moved).toBeLessThan(0.1);
  });
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s on its roof with its driver at the throttle does not slide down on its roof", (model) => {
    expect(onTheSlope(model, { roof: true }, { ...HANDS_OFF, throttle: 0.6 }, 2.5).moved).toBeLessThan(0.1);
  });
  // The verifier's probe (v1699): across a 15% and a 30% slope on the blocks, unscraped every way under
  // its driver's throttle, it slid 0.8-2.2 m down it in 10 s, its handbrake on as well; on main 0.03-0.07 m.
  // Under the brake, at a standstill its reverse, its wheels may crawl it along its way, not down the slope.
  it.each(["sedan", "hatchback", "van"] as VehicleModel[])("a %s beached across the slope stays under the throttle with its handbrake on and under the brake", (model) => {
    const runs = [0.15, 0.3].flatMap((rise) => {
      const at = { blocks: true, yaw: Math.PI / 2, rise };
      return [onTheSlope(model, at, { ...HANDS_OFF, throttle: 0.6, handbrake: true }, 10).moved, onTheSlope(model, at, { ...HANDS_OFF, brake: 1 }, 10).down];
    });
    expect(Math.max(...runs), runs.map((r) => r.toFixed(3)).join(", ")).toBeLessThanOrEqual(0.1);
  });
});

/**
 * `car` saved as a game saves it (`carsSnapshot`, through JSON) and loaded back (`restoreCars`), its
 * wheels' kept points of contact copied over: they are not in the save yet (G-1234, on main too), so a
 * car on its wheels on the move came out otherwise for them alone.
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

describe("a game saved while a car crawls on the field of blocks (G-1267)", () => {
  // Its crawl read its wheels' loads of the step before, which the save does not hold: loaded, it
  // crawled where the saved one did not (34 of 107 saves apart, up to 1.6 m in 5 s). The seeds: those
  // of the verifier's probe (v1699) whose saves came apart within the first 10 s, a second on from each.
  it.each([
    ["sedan", 0.4, 0.2],
    ["van", 0, 0],
  ] as [VehicleModel, number, number][])("a %s loaded goes on as the saved one does (field shifted %f, %f m)", (model, ox, oz) => {
    const g = field(0.3, 1.2, ox, oz);
    const car = newCar(model, 0, 0, 0, 0);
    for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
    const apart: string[] = [];
    for (let i = 0; i < 60 * 10; i++) {
      if (i >= 120 && i % 97 === 0 && !car.righting) {
        const [saved, loaded] = [structuredClone(car), reloaded(car)];
        for (let k = 0; k < 60; k++) {
          driveCar(saved, probeInput(i + k), g, DT);
          driveCar(loaded, probeInput(i + k), g, DT);
        }
        const d = Math.hypot(saved.pos.x - loaded.pos.x, saved.pos.y - loaded.pos.y, saved.pos.z - loaded.pos.z);
        if (d > 1e-9) apart.push(`step ${i}: ${d.toExponential(2)} m`);
      }
      driveCar(car, probeInput(i), g, DT);
    }
    expect(apart).toEqual([]);
  });
});
