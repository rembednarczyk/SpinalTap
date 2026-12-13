import { type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { UP, toWorld, v3 } from "../src/world/vehicle/frame";
import type { CarState } from "../src/world/vehicle/state";
import {
  HANDS_OFF,
  RandomDriver,
  type Scene,
  carOn,
  deepestIn,
  energyOf,
  levelSpeedOf,
  reloaded,
  sceneNamed,
  speedOf,
  stateHash,
  stateNumbers,
  stepCar,
} from "./car-rules-drive";

/*
 * The rules of a car's behaviour under a random driver (the user's decision of 13.12: of the car's
 * physics only evident breaks, not edge cases). A seeded driver changes the pedals, the wheel and the
 * reverse every 0.5-1 s; four models on four scenes (level ground, a slope, steps with a ledge, a pen
 * of walls). The thresholds catch what anyone would see as broken (a car through a wall, shot off,
 * never back on its wheels), well clear of what the car does on main; each has a mutation of its
 * guard in the physics that this test must see (`docs/mutacje/zasady-auta.json`, `pnpm mutate`).
 * Measured after each whole step, as the game draws it (the contacts of its substeps resolved).
 */

const MODELS: readonly VehicleModel[] = ["sedan", "hatchback", "van", "delivery"];
/** The driver's seeds: two a model and a scene (32 runs of 20 s), few and short (the test-time limit). */
const SEEDS = [1, 2] as const;
const DRIVE_STEPS = 20 * 60;

/** 1. The most a point of the body may be in the ground (m): five times the 5 cm its soft contact allows (`vehicle-soft-contact`), a kerb's height. Main: 0.02. */
const GROUND_DEEP = 0.25;
/**
 * 1. The most a point of the body may be in a wall (m): the walls push the body's circles out
 * (`collideSolids`), past which its corners stick 0.41 of its half width (0.4 m for the van); half its
 * width more is a car through the wall. Main: 0.42.
 */
const WALL_DEEP = 0.75;
/** 3. The most its speed may grow in one step (m/s): 120 m/s², twelve times gravity, no engine nor fall gives that. Main: 0.63 (set down on the slope). */
const SPEED_KICK = 2;
/** 3. The most its energy (motion and height, J/kg) may grow in one step: a lift of 1 m, or 0 to 4.5 m/s, at once. Main: 2.3. */
const ENERGY_KICK = 10;
/** 4. The most it may take to be back on its wheels from its roof or its side in the open (s): the 3 s it lies and 1 s turn (`RIGHTING`), with a fall. Main: 4.8. */
const RIGHT_WITHIN = 7;
/** 4. Upright: the car's up this close to the world's (cos 26°). */
const UPRIGHT = 0.9;
/** 5. The most a car with no throttle may gain on level ground over the speed it began with (m/s, 1.8 km/h). Main: 0. */
const COAST_GAIN = 0.5;

interface Worst {
  readonly value: number;
  readonly at: string;
}
const worst = (a: Worst, value: number, at: string): Worst => (value > a.value ? { value, at } : a);
const NONE: Worst = { value: 0, at: "-" };

/** The worst of each rule over the scene's random runs (every model, every seed). */
interface Drives {
  readonly nonFinite: string[];
  readonly ground: Worst;
  readonly wall: Worst;
  readonly outOfPen: string[];
  readonly speedKick: Worst;
  readonly energyKick: Worst;
}

const drive = (scene: Scene): Drives => {
  const out: { -readonly [K in keyof Drives]: Drives[K] } = { nonFinite: [], ground: NONE, wall: NONE, outOfPen: [], speedKick: NONE, energyKick: NONE };
  for (const model of MODELS)
    for (const seed of SEEDS) {
      const driver = new RandomDriver(seed * 7919 + model.length);
      const car = carOn(scene, model, 2 * Math.PI * driver.next());
      let finite = true;
      for (let k = 0; k < DRIVE_STEPS && finite; k++) {
        const at = `${model} seed ${seed} step ${k}`;
        const [v0, e0] = [speedOf(car), energyOf(car)];
        stepCar(scene, car, driver.step());
        finite = stateNumbers(car).every(Number.isFinite);
        if (!finite) out.nonFinite.push(at);
        out.ground = worst(out.ground, deepestIn(scene.depth, car), at);
        if (scene.wallDepth) out.wall = worst(out.wall, deepestIn(scene.wallDepth, car), at);
        const pen = scene.pen;
        if (pen && !(car.pos.x > pen.x0 && car.pos.x < pen.x1 && car.pos.z > pen.z0 && car.pos.z < pen.z1) && out.outOfPen.length < 3) out.outOfPen.push(at);
        out.speedKick = worst(out.speedKick, speedOf(car) - v0, at);
        out.energyKick = worst(out.energyKick, energyOf(car) - e0, at);
      }
    }
  return out;
};

/** The scene's runs, driven once for all its rules (the first rule to ask pays). */
const drivesOf = (() => {
  const runs = new Map<string, Drives>();
  return (scene: Scene): Drives => runs.get(scene.name) ?? runs.set(scene.name, drive(scene)).get(scene.name)!;
})();

const SCENES = (["flat", "slope", "steps", "walls"] as const).map(sceneNamed);
const fixed = (w: Worst): string => `${w.value.toFixed(3)} (${w.at})`;

describe.each(SCENES)("a car under a random driver: $name (the user's decision of 13.12)", (scene) => {
  it("1. keeps its body out of the ground and the walls, and in the pen", () => {
    const d = drivesOf(scene);
    expect(d.ground.value, `body in the ground ${fixed(d.ground)}`).toBeLessThanOrEqual(GROUND_DEEP);
    expect(d.wall.value, `body in a wall ${fixed(d.wall)}`).toBeLessThanOrEqual(WALL_DEEP);
    expect(d.outOfPen, "out of the walled pen").toEqual([]);
  });

  it("2. keeps every number of its state finite (no NaN, no Infinity)", () => {
    expect(drivesOf(scene).nonFinite, "state not finite").toEqual([]);
  });

  it("3a. is never shot off: its speed grows no faster than an engine and a fall let it", () => {
    const d = drivesOf(scene);
    expect(d.speedKick.value, `speed gained in a step (m/s) ${fixed(d.speedKick)}`).toBeLessThanOrEqual(SPEED_KICK);
  });

  it("3b. never flies up: its energy (motion and height) grows no faster than an engine lets it", () => {
    const d = drivesOf(scene);
    expect(d.energyKick.value, `energy gained in a step (J/kg) ${fixed(d.energyKick)}`).toBeLessThanOrEqual(ENERGY_KICK);
  });

  it("6. saved and loaded at a random moment, drives on to the same state to the bit", () => {
    const apart: string[] = [];
    for (const model of MODELS) {
      const driver = new RandomDriver(model.length * 17 + 3);
      const car = carOn(scene, model, 2 * Math.PI * driver.next());
      const steps = 15 * 60;
      const cut = 60 + Math.floor(driver.next() * 10 * 60);
      const inputs: DriveInput[] = Array.from({ length: steps }, () => driver.step());
      let loaded: CarState | null = null;
      for (let k = 0; k < steps; k++) {
        if (k === cut) loaded = reloaded(car);
        stepCar(scene, car, inputs[k]!);
        if (loaded) stepCar(scene, loaded, inputs[k]!);
      }
      if (stateHash(loaded!) !== stateHash(car)) apart.push(`${model} saved at step ${cut}: ${Math.hypot(loaded!.pos.x - car.pos.x, loaded!.pos.y - car.pos.y, loaded!.pos.z - car.pos.z).toExponential(2)} m apart`);
    }
    expect(apart, "loaded runs apart from the saved ones").toEqual([]);
  });
});

describe.each(SCENES.filter((s) => s.name === "flat" || s.name === "slope"))("an overturned car in the open: $name", (scene) => {
  it(`4. is back on its wheels within ${RIGHT_WITHIN} s of falling onto its roof or its side, nothing of it in the ground`, () => {
    const late: string[] = [];
    let deep: Worst = NONE;
    MODELS.forEach((model, i) => {
      for (const roll of [Math.PI, i % 2 === 0 ? Math.PI / 2 : -Math.PI / 2]) {
        const driver = new RandomDriver(i * 31 + Math.round(roll * 100));
        const car = carOn(scene, model, 2 * Math.PI * driver.next(), 1.5, roll);
        for (let k = 0; k < RIGHT_WITHIN * 60; k++) {
          stepCar(scene, car, driver.step());
          deep = worst(deep, deepestIn(scene.depth, car), `${model} roll ${roll.toFixed(2)} step ${k}`);
        }
        const up = toWorld(car.q, UP).y;
        if (!(up > UPRIGHT)) late.push(`${model} roll ${roll.toFixed(2)}: up ${up.toFixed(2)}`);
      }
    });
    expect(late, `not back on its wheels in ${RIGHT_WITHIN} s`).toEqual([]);
    expect(deep.value, `body in the ground ${fixed(deep)}`).toBeLessThanOrEqual(GROUND_DEEP);
  });
});

describe("a car with no throttle on level ground (the user's decision of 13.12)", () => {
  it("5. never goes faster than it began, from a standstill or rolling, the wheel turned at random", () => {
    const scene = sceneNamed("flat");
    let gain: Worst = NONE;
    for (const model of MODELS)
      for (const seed of SEEDS) {
        const driver = new RandomDriver(seed * 101 + model.length);
        const v0 = seed === 1 ? 0 : 2 + 18 * driver.next();
        const car = carOn(scene, model, 2 * Math.PI * driver.next());
        const ahead = toWorld(car.q, v3(0, 0, 1));
        car.vel = v3(ahead.x * v0, 0, ahead.z * v0);
        for (const w of car.wheels) w.omega = v0 / vehicleSpec(model).wheelRadius;
        for (let k = 0; k < 5 * 60; k++) {
          stepCar(scene, car, { ...HANDS_OFF, steer: driver.step().steer });
          gain = worst(gain, levelSpeedOf(car) - v0, `${model} from ${v0.toFixed(1)} m/s step ${k}`);
        }
      }
    expect(gain.value, `speed gained with no throttle (m/s) ${fixed(gain)}`).toBeLessThanOrEqual(COAST_GAIN);
  });
});

