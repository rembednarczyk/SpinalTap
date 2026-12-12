/**
 * The probes' library (`import { ... } from "@seki/sonda"`, ADR-0122 P14): what the simulation probes of
 * 500 agents wrote anew each time (`Simulation` in 128 of them, `teleportPlayer` 113, `newCar` 65,
 * `driveCar` 51). Re-exported where it already exists (the sim tests' `helpers.ts`, the car probes'
 * `family.ts`); here only what they lack: a simulation at a point of the map, a car and its drive in
 * seconds, the hour of the day, the states as numbers for JSON. Time is the steps' count: a probe is
 * deterministic, as the tests are.
 */
import { createHash } from "node:crypto";
import * as core from "../../packages/core/src/index.ts";
import { type DriveInput, EMPTY_INPUT, type InputFrame, type VehicleModel, hm } from "../../packages/core/src/index.ts";
import { Simulation, type SimulationOptions, ground } from "../../packages/sim/src/index.ts";
import { SIM_HZ } from "../../packages/sim/src/step-rate.ts";
import * as body from "../../packages/sim/src/world/vehicle/body.ts";
import * as bodyGround from "../../packages/sim/src/world/vehicle/body-ground.ts";
import * as frame from "../../packages/sim/src/world/vehicle/frame.ts";
import * as state from "../../packages/sim/src/world/vehicle/state.ts";
import type { CarState } from "../../packages/sim/src/world/vehicle/state.ts";
import * as step from "../../packages/sim/src/world/vehicle/step.ts";
import type { CarGround } from "../../packages/sim/src/world/vehicle/suspension.ts";
import { driveGround } from "../../packages/sim/src/world/vehicle/world-car.ts";
import { carAt, run, teleportPlayer } from "../../packages/sim/test/helpers.ts";
import { DT, FLAT, axes, startCar, stateHash } from "../car-probes/src/family.ts";
import type { SimModules } from "../car-probes/src/sim-modules.ts";
import { plain } from "./src/json.ts";

export { EMPTY_INPUT, Simulation, ground, hm, SIM_HZ };
export type { CarGround, CarState, DriveInput, InputFrame, VehicleModel };
export { carAt, input, run, teleportPlayer } from "../../packages/sim/test/helpers.ts";
export { DT, FLAT, axes, startCar, stateHash } from "../car-probes/src/family.ts";
export type { Kontekst } from "./src/probe.ts";

/** The car's modules for the car probes' helpers (`startCar`, `axes`), of this tree. */
export const SIM: SimModules = { core, body, bodyGround, frame, state, step, saved: () => import("../../packages/sim/src/world/vehicle/saved-cars.ts") };

/** Steps of `s` seconds of the game (60 a second). */
export const kroki = (s: number): number => Math.round(s * SIM_HZ);

/** `n` steps of the simulation with one input (nothing pressed by default). */
export const krokuj = (sim: Simulation, n: number, frame: InputFrame = EMPTY_INPUT): Simulation => {
  run(sim, n, frame);
  return sim;
};

/** The game's clock moved on to `godzina:minuta` of the day (the wait of the bed), then one step. */
export const doGodziny = (sim: Simulation, godzina: number, minuta = 0): Simulation => {
  const now = Math.floor((sim.clock.seconds % 86_400) / 60);
  const minutes = (hm(godzina, minuta) - now + 1440) % 1440;
  if (minutes > 0) sim.enqueue({ type: "wait", minutes });
  sim.step();
  return sim;
};

/** The player put on the ground at (x, z), facing `yaw`. */
export const teleport = (sim: Simulation, x: number, z: number, yaw = 0): Simulation => {
  teleportPlayer(sim, ground(x, z), yaw);
  return sim;
};

export interface SymOpcje {
  readonly seed?: number;
  readonly yaw?: number;
  /** The hour of the day to start at (none: the new game's). */
  readonly godzina?: number;
  /** Steps after the teleport, so the chunks round the point load (5 by default). */
  readonly kroki?: number;
  /** The rest of the simulation's options; the crowd and the traffic off by default. */
  readonly sim?: Partial<SimulationOptions>;
}

/** A new game with the player at (x, z) of the map, the chunks round it loaded. */
export const symAt = (x: number, z: number, o: SymOpcje = {}): Simulation => {
  const sim = Simulation.create({ seed: o.seed ?? 1, crowd: "off", traffic: "off", ...o.sim });
  if (o.godzina !== undefined) doGodziny(sim, o.godzina);
  teleport(sim, x, z, o.yaw ?? 0);
  return krokuj(sim, o.kroki ?? 5);
};

export interface AutoOpcje {
  readonly yaw?: number;
  /** m/s straight on, the wheels turning with it (only off the map; on it the car stands, as one taken). */
  readonly predkosc?: number;
  /** On the map of this simulation (its floor, `carAt`); none: on level ground at y 0. */
  readonly sim?: Simulation;
}

/** A car of `model` at (x, z), its springs at rest: on level ground, or on the map's floor with `o.sim`. */
export const autoNa = (model: VehicleModel, x = 0, z = 0, o: AutoOpcje = {}): CarState => {
  if (o.sim) return carAt(o.sim, model, x, z, o.yaw ?? 0);
  const car = startCar(SIM, model, x, o.yaw ?? 0, o.predkosc ?? 0);
  car.pos = frame.v3(car.pos.x, car.pos.y, z);
  return car;
};

/** The ground a car drives on: the simulation's floor, or level without one. */
export const gruntAuta = (sim?: Simulation): CarGround => (sim ? driveGround(sim.streamer.ground) : FLAT);

const NEUTRAL: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

/**
 * The car driven `sekundy` seconds with one input (the rest released), on `grunt` (level by default),
 * step by step as the game drives it; `co` is called after each step with its number (a probe's track).
 */
export const jedz = (car: CarState, sterowanie: Partial<DriveInput>, sekundy: number, grunt: CarGround = FLAT, co?: (krok: number, car: CarState) => void): CarState => {
  const input = { ...NEUTRAL, ...sterowanie };
  const n = Math.round(sekundy / DT);
  for (let i = 1; i <= n; i++) {
    step.driveCar(car, input, grunt, DT);
    co?.(i, car);
  }
  return car;
};

const r3 = (x: number): number => Number(x.toFixed(3));

/** The car as numbers: where, how fast (m/s and km/h forward), its axes' heights (up < 0.5: on its side), a hash of the state. */
export const stanAuta = (car: CarState) => {
  const a = axes(SIM, car);
  return {
    x: r3(car.pos.x),
    y: r3(car.pos.y),
    z: r3(car.pos.z),
    predkosc: r3(Math.hypot(car.vel.x, car.vel.y, car.vel.z)),
    kmh: r3(step.kmh(car)),
    up: r3(a.up),
    pitch: r3(a.pitch),
    roll: r3(a.roll),
    bieg: car.gear,
    hash: stateHash(car),
  };
};

/** The player as numbers: where, facing, the game's tick; null without a player. */
export const stanGracza = (sim: Simulation) => {
  const p = sim.player();
  if (!p) return null;
  return { x: r3(p.position.x), y: r3(p.position.y), z: r3(p.position.z), yaw: r3(p.yaw), tick: sim.tick };
};

/** A value ready for JSON with its numbers rounded to `cyfry` digits (NaN and Infinity kept as text, a Map an object). */
export const zrzutJson = (v: unknown, cyfry = 3): unknown => plain(v, cyfry);

/** 12 hex digits of a hash of the value's JSON: equal to the bit or not. */
export const skrot = (v: unknown): string => createHash("sha1").update(JSON.stringify(plain(v))).digest("hex").slice(0, 12);
