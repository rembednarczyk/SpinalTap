import { type DomainEvents, type InputFrame, type VehicleModel, bodySpec, vehicleSpec } from "@seki/core";
import { type Entity, SIM_DT, Simulation } from "../src";
import { worldTimeScale } from "../src/systems/ability-system";
import { halfSize } from "../src/world/traffic";
import { nextCarId } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { PACE, type Slow, ctxOf, frame, slowed } from "./car-pace-scene";
import { FLOOR, FLOOR_START, floorAt } from "./fixtures/determinism-floor";
import { collect, teleportPlayer } from "./helpers";

/*
 * Crashes in the slowed world (ADR-0136 stage 4b) on the determinism test's floor, east of its buildings: her sedan heading
 * north into another car, given by the speeds they are seen at. A car with physics nobody drives keeps its speed in the
 * world's time (seen / pace), so does a vehicle of the traffic (`v`), moved along its heading each step as its system does.
 */

export type Car = Entity & { car: CarState };
type Vehicle = Entity & { vehicle: NonNullable<Entity["vehicle"]> };
export type Hit = DomainEvents["VehicleHit"];

/** Every hit of `sim`'s cars from now on. */
export const hitsOf = (sim: Simulation): Hit[] => collect<Hit>(sim, "VehicleHit");

/** Where she hits it: its tail, its nose or its left side (it heads east then). */
export type Where = "tail" | "nose" | "side";
export const WHERE: readonly Where[] = ["tail", "nose", "side"];
const YAW: Readonly<Record<Where, number>> = { tail: 0, nose: Math.PI, side: Math.PI / 2 };

const LANE_X = 48;
const START_Z = -50;

export interface CrashSetup {
  readonly slow: Slow;
  readonly where?: Where;
  /** Her speed and the other's along its own heading, as seen (m/s). */
  readonly her: number;
  readonly theirs?: number;
  /** Bumper to its body (m), below zero into it. */
  readonly gap?: number;
  /** Her middle to the side of its (m). */
  readonly off?: number;
  readonly model?: VehicleModel;
}

const start = (slow: Slow, her: number, off: number): { sim: Simulation; hers: Car } => {
  const sim = Simulation.create({ seed: 7, chunks: FLOOR, crowd: "off", traffic: "off" });
  teleportPlayer(sim, FLOOR_START);
  sim.step();
  slowed(sim, slow);
  const hers = physical(sim, "sedan", LANE_X + off, START_Z, 0, her);
  sim.session.driving = hers.id;
  return { sim, hers };
};

const placed = (x: number, z: number, yaw: number) => {
  const at = floorAt(x, z);
  return { position: { ...at }, prevPosition: { ...at }, yaw, prevYaw: yaw, pitch: 0, velocity: { x: 0, y: 0, z: 0 } };
};

/** A car with physics at (x, z) of the floor rolling at `own` m/s of its own along its heading. */
export const physical = (sim: Simulation, model: VehicleModel, x: number, z: number, yaw: number, own: number): Car => {
  const at = floorAt(x, z);
  const car = newCar(model, at.x, 0, at.z, yaw);
  car.vel = { x: Math.sin(yaw) * own, y: 0, z: Math.cos(yaw) * own };
  for (const w of car.wheels) w.omega = own / vehicleSpec(model).wheelRadius;
  return sim.world.add({ id: nextCarId(sim.world), ...placed(x, z, yaw), view: { kind: "vehicle", model, tint: 0 }, car } as Entity) as Car;
};

/** Where the other's middle stands before hers: `gap` between the bodies. */
const ahead = (where: Where, half: { readonly l: number; readonly w: number }, gap: number): number => START_Z + bodySpec("sedan").half.z + (where === "side" ? half.w : half.l) + gap;

/** Her car and another with physics, a hover patrol car's body by default. */
export const carCrash = ({ slow, where = "tail", her, theirs = 0, gap = -0.02, off = 0, model = "tessen-hover" }: CrashSetup) => {
  const { sim, hers } = start(slow, her, off);
  const half = bodySpec(model).half;
  const other = physical(sim, model, LANE_X, ahead(where, { l: half.z, w: half.x }, gap), YAW[where], theirs / PACE[slow]);
  other.car.pos = { ...other.car.pos };
  const hits = hitsOf(sim);
  return { sim, hers, other, hits, step: (over: Partial<InputFrame> = {}) => sim.step(frame(slow, over)) };
};

/** Her car and a vehicle of the traffic, moved on at its `v` in the world's time. */
export const trafficCrash = ({ slow, where = "tail", her, theirs = 0, gap = -0.02, off = 0, model = "sedan" }: CrashSetup, patrol = false) => {
  const { sim, hers } = start(slow, her, off);
  const half = halfSize(model);
  const yaw = YAW[where];
  const z = ahead(where, half, gap);
  const seen = { unit: 0, seen: 0, sees: false, follow: 0, rest: 0, cap: Infinity };
  const v = theirs / PACE[slow];
  const vehicle = { route: 0, index: 0, guest: false, half, s: 0, v, aside: 0, blocked: 0, horn: 0, panic: null, damage: 0, ...(patrol ? { patrol: seen } : {}) };
  const other = sim.world.add({ id: 9_990_300, ...placed(LANE_X, z, yaw), view: { kind: "vehicle", model, tint: 0 }, vehicle } as Entity) as Vehicle;
  const hits = hitsOf(sim);
  const step = (over: Partial<InputFrame> = {}): void => {
    const way = other.vehicle.v * SIM_DT * worldTimeScale(ctxOf(sim, frame(slow)));
    other.position = { ...other.position, x: other.position.x + Math.sin(yaw) * way, z: other.position.z + Math.cos(yaw) * way };
    sim.step(frame(slow, over));
  };
  return { sim, hers, other, hits, step };
};
