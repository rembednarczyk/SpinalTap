import { type CarSnapshot, type DriveInput, type VehicleModel, vehicleSpec } from "@seki/core";
import { World } from "miniplex";
import { SeededRandom } from "../src/rng/seeded-random";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import { DRIVE_OVER, restHeight, staticSag } from "../src/world/vehicle/body";
import type { CarGround } from "../src/world/vehicle/car-ground";
import { type Quat, add, fromYaw, qmul, toWorld, v3 } from "../src/world/vehicle/frame";
import { PLAYER_CAR_ID_BASE, carsSnapshot, restoreCars } from "../src/world/vehicle/saved-cars";
import { type CarState, newCar } from "../src/world/vehicle/state";
import { driveCar } from "../src/world/vehicle/step";
import { collideSolids, worldGround } from "../src/world/vehicle/world-car";
import { type Block, blocksGround } from "./car-ground-blocks";

/*
 * The rules of a car's behaviour under a random driver (`vehicle-rules.test.ts`, the user's decision of
 * 13.12): the scenes (level ground, a slope, steps and a ledge, a pen of walls), the driver (a seeded
 * `RandomPort`) and what one run measures step by step. The car is stepped as `vehicle-system` steps it:
 * `driveCar`, then the solids (`collideSolids`) where the scene has walls.
 */

export const DT = 1 / 60;
const GRAVITY = 9.81;

/** How deep a point is in the scene's solid (m, 0 out of it): the ground under it, a step's block, a wall. */
export type Depth = (x: number, y: number, z: number) => number;

export interface Scene {
  readonly name: string;
  readonly ground: CarGround;
  /** How deep a point is in the ground (its steps' blocks too). */
  readonly depth: Depth;
  /** How deep a point is in the walls (horizontally), or null without walls. */
  readonly wallDepth: Depth | null;
  /** The walls' world (`collideSolids`), null without walls. */
  readonly ctx: SimContext | null;
  /** Where the car starts (on the ground there). */
  readonly start: { readonly x: number; readonly z: number };
  /** The area it cannot leave but through a wall, or null. */
  readonly pen: { readonly x0: number; readonly x1: number; readonly z0: number; readonly z1: number } | null;
}

/** Level ground. */
const FLAT: CarGround = { heightAt: () => 0 };
/** Alchemia's ramp to P-1 (`vehicle-righting.test.ts`): some 18%, 10°, rising towards +z. */
const RAMP_RISE = 0.18;

/** Under level ground at 0. */
const underFlat: Depth = (_x, y) => Math.max(0, -y);

/**
 * How deep a point is in the blocks standing on level ground (the deepest of them, each the nearer of
 * its top and its sides: never more than the depth in their union), or under the ground.
 */
const blocksDepth =
  (blocks: readonly Block[]): Depth =>
  (x, y, z) =>
    blocks.reduce((d, b) => {
      if (x <= b.x0 || x >= b.x1 || z <= b.z0 || z >= b.z1 || y >= b.h) return d;
      return Math.max(d, Math.min(b.h - y, x - b.x0, b.x1 - x, z - b.z0, b.z1 - z));
    }, underFlat(x, y, z));

/** How far a point under their tops is in the walls, sideways (the nearer of a wall's sides). */
const wallsDepth =
  (walls: readonly Block[]): Depth =>
  (x, y, z) =>
    walls.reduce((d, b) => (x <= b.x0 || x >= b.x1 || z <= b.z0 || z >= b.z1 || y >= b.h ? d : Math.max(d, Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z))), 0);

/** A square block `half` m each way from the middle, `h` m tall. */
const square = (half: number, h: number): Block => ({ x0: -half, x1: half, z0: -half, z1: half, h });

/**
 * A stepped mound (`car-ground-blocks.ts`): kerb steps of 0.3 m every 6 m, a ledge of 0.9 m between the
 * second and the third, the car starting on its top.
 */
const STEPS: readonly Block[] = [square(24, 0.3), square(18, 0.6), square(12, 1.5), square(6, 1.8)];

/** The pen: walls 2 m thick and 3 m tall round a yard 32 m square, a pillar 2 m square in it. */
const WALL_H = 3;
const WALLS: readonly Block[] = [
  { x0: -18, x1: -16, z0: -18, z1: 18, h: WALL_H },
  { x0: 16, x1: 18, z0: -18, z1: 18, h: WALL_H },
  { x0: -16, x1: 16, z0: -18, z1: -16, h: WALL_H },
  { x0: -16, x1: 16, z0: 16, z1: 18, h: WALL_H },
  { x0: 5, x1: 7, z0: -1, z1: 1, h: WALL_H },
];

/** A world of the walls as solids (as a game's buildings, `collideSolids`), and the ground with their `solidIn` and `wallBy`. */
const walled = (): { ctx: SimContext; ground: CarGround } => {
  const world = new World<Entity>();
  const still = { position: { x: 0, y: 0, z: 0 }, prevPosition: { x: 0, y: 0, z: 0 }, yaw: 0, prevYaw: 0, pitch: 0 };
  WALLS.forEach((b, i) => world.add({ ...still, id: 9000 + i, solid: { min: { x: b.x0, y: 0, z: b.z0 }, max: { x: b.x1, y: b.h, z: b.z1 } } }));
  const ctx = { world, streamer: { ground: null } } as unknown as SimContext;
  const { solidIn, wallBy } = worldGround(ctx);
  return { ctx, ground: { ...FLAT, solidIn, wallBy } };
};

export const sceneNamed = (name: "flat" | "slope" | "steps" | "walls"): Scene => {
  switch (name) {
    case "flat":
      return { name, ground: FLAT, depth: underFlat, wallDepth: null, ctx: null, start: { x: 0, z: 0 }, pen: null };
    case "slope": {
      const cos = 1 / Math.hypot(1, RAMP_RISE);
      return { name, ground: { heightAt: (_x, z) => RAMP_RISE * z }, depth: (_x, y, z) => Math.max(0, (RAMP_RISE * z - y) * cos), wallDepth: null, ctx: null, start: { x: 0, z: 0 }, pen: null };
    }
    case "steps":
      return { name, ground: blocksGround(STEPS), depth: blocksDepth(STEPS), wallDepth: null, ctx: null, start: { x: 0, z: 0 }, pen: null };
    case "walls": {
      const { ctx, ground } = walled();
      return { name, ground, depth: underFlat, wallDepth: wallsDepth(WALLS), ctx, start: { x: -6, z: -6 }, pen: { x0: -16, x1: 16, z0: -16, z1: 16 } };
    }
  }
};

/** The driver's hands off everything. */
export const HANDS_OFF: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

/**
 * A random driver (seeded, `RandomPort`): every 0.5-1 s new pedals and wheel. Throttle in 60% of the
 * spells, the brake in 30% (held at a standstill it takes reverse, `automatic`), the handbrake in 10%.
 */
export class RandomDriver {
  private readonly rng: SeededRandom;
  private left = 0;
  private input: DriveInput = HANDS_OFF;

  constructor(seed: number) {
    this.rng = new SeededRandom(seed);
  }

  /** A number in [0, 1) from the driver's stream (for a run's own draws: a cut, a start). */
  next(): number {
    return this.rng.next();
  }

  step(): DriveInput {
    if (this.left-- > 0) return this.input;
    const r = () => this.rng.next();
    this.left = 30 + Math.floor(30 * r());
    const throttle = r() < 0.6 ? r() : 0;
    const brake = r() < 0.3 ? r() : 0;
    this.input = { throttle, brake, steer: 2 * r() - 1, handbrake: r() < 0.1 };
    return this.input;
  }
}

/** `model` standing still on the scene's ground at its start, heading `yaw`, its springs at the static sag. */
export const carOn = (scene: Scene, model: VehicleModel, yaw: number, lift = 0, roll = 0): CarState => {
  const { x, z } = scene.start;
  const car = newCar(model, x, scene.ground.heightAt(x, z) + lift, z, yaw);
  if (roll !== 0) car.q = qmul(fromYaw(yaw), { w: Math.cos(roll / 2), x: 0, y: 0, z: Math.sin(roll / 2) } satisfies Quat);
  for (const w of car.wheels) w.compression = staticSag(vehicleSpec(model));
  return car;
};

/** One step of the car as the game takes it: `driveCar`, then the walls. Returns the speed it lost into a wall (m/s). */
export const stepCar = (scene: Scene, car: CarState, input: DriveInput | null): number => {
  driveCar(car, input, scene.ground, DT);
  return scene.ctx ? collideSolids(scene.ctx, car) : 0;
};

/** The points of the body checked against the solids: the corners and the middles of the sides at its floor and its roof (the levels its contact holds out). */
export const bodyPoints = (car: CarState): { x: number; y: number; z: number }[] => {
  const spec = vehicleSpec(car.model);
  const pts = [];
  for (const y of [DRIVE_OVER - restHeight(spec), 2 * spec.half.y - spec.comHeight])
    for (const x of [-spec.half.x, spec.half.x])
      for (const z of [-spec.half.z, 0, spec.half.z]) pts.push(add(car.pos, toWorld(car.q, v3(x, y, z))));
  return pts;
};

/** The deepest point of the body in `depth`'s solid (m). */
export const deepestIn = (depth: Depth, car: CarState): number => Math.max(...bodyPoints(car).map((p) => depth(p.x, p.y, p.z)));

/** `car` saved as a game saves it (`carsSnapshot`, through JSON) and loaded back (`restoreCars`), nobody at its wheel. */
export const reloaded = (car: CarState): CarState => {
  const e = { id: PLAYER_CAR_ID_BASE, view: { kind: "vehicle", model: car.model, tint: 0 }, car } as unknown as Entity;
  const session = { driving: null, carAct: null };
  const from = { with: () => ({ entities: [e] }) } as unknown as Parameters<typeof carsSnapshot>[0];
  const json = JSON.parse(JSON.stringify(carsSnapshot(from, session))) as CarSnapshot[];
  const added: Entity[] = [];
  restoreCars({ add: (x: Entity) => (added.push(x), x) } as unknown as Parameters<typeof restoreCars>[0], session, null, json);
  return added[0]!.car!;
};

/** Every number of the car's state that moves it (body, wheels, the turn back onto its wheels). */
export const stateNumbers = (car: CarState): number[] => [
  car.pos.x, car.pos.y, car.pos.z, car.q.w, car.q.x, car.q.y, car.q.z, car.vel.x, car.vel.y, car.vel.z, car.ang.x, car.ang.y, car.ang.z, car.rpm,
  ...car.wheels.flatMap((w) => [w.omega, w.compression, w.alpha, w.load]),
  ...(car.righting ? [car.righting.t, car.righting.y0, car.righting.ground] : []),
];

/** The state of the car to the bit (as `car:probe`'s `stateHash`, `tools/car-probes/src/family.ts`): body, wheels, the turn back onto them. */
export const stateHash = (car: CarState): string =>
  JSON.stringify([car.pos, car.q, car.vel, car.ang, car.wheels.map((w) => [w.omega, w.compression, w.alpha]), car.righting ?? null, car.rightings ?? null]);

/** The car's energy per its mass (J/kg): motion and height, its turn not counted. */
export const energyOf = (car: CarState): number => 0.5 * (car.vel.x ** 2 + car.vel.y ** 2 + car.vel.z ** 2) + GRAVITY * car.pos.y;

/** The car's speed (m/s) and its speed over the ground (level, m/s). */
export const speedOf = (car: CarState): number => Math.hypot(car.vel.x, car.vel.y, car.vel.z);
export const levelSpeedOf = (car: CarState): number => Math.hypot(car.vel.x, car.vel.z);
