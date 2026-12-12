/**
 * What a family of car probes is (`families/*.ts`): its cases (the full sample, or `--quick`'s smaller one), one case
 * run into a row, the table of its rows and a row's outcome for the list of changes. A row keeps its numbers and a hash
 * of the car's state at the end, so two trees are compared to the bit (`compare.ts`) and by what the numbers say.
 */
import { createHash } from "node:crypto";
import type { CarGround, CarState, SimModules, VehicleModel } from "./sim-modules.ts";

export type Value = number | string | null;

/** One case run: its key (unique in the family), its numbers and the hash of the end state. */
export interface Row {
  readonly key: string;
  readonly v: Readonly<Record<string, Value>>;
  readonly hash: string;
}

export interface Case {
  readonly key: string;
}

/** A line of the family's table. */
export interface Metric {
  readonly label: string;
  readonly value: number | string;
}

/**
 * A number of the verdict over all the families (`verdict.ts`): lower is better, so the tree is worse than the ref
 * when its value is above the ref's by more than `tol` (0 for counts; a rounding margin for metres and m/s).
 */
export interface Headline {
  readonly label: string;
  readonly value: number;
  readonly tol?: number;
}

export interface Family<C extends Case = Case> {
  readonly name: string;
  cases(quick: boolean): readonly C[];
  run(m: SimModules, c: C): Row | Promise<Row>;
  /** The table of all the rows (a ref's and the tree's side by side). */
  summary(rows: readonly Row[]): Metric[];
  /** The numbers of the verdict table (overturns, jumps, pairs apart, saves apart, floor in a block), lower better. */
  headline(rows: readonly Row[]): Headline[];
  /** A row's outcome in words, for the list of changes ("na bok", "–"). */
  outcome(r: Row): string;
  /** The numbers shown for a changed row, and the one its change is sorted by. */
  readonly shown: readonly string[];
}

export const DT = 1 / 60;

/** A hash of the car's state (body and wheels), 12 hex digits: equal to the bit or not. */
export const stateHash = (car: CarState): string =>
  createHash("sha1")
    .update(JSON.stringify([car.pos, car.q, car.vel, car.ang, car.wheels.map((w) => [w.omega, w.compression, w.alpha]), car.righting ?? null, car.rightings ?? null]))
    .digest("hex")
    .slice(0, 12);

/** How far a number is rounded in a row (the hand probes' text files kept 3-4 digits; the hash keeps the bits). */
export const round = (x: number, digits: number): number => Number(x.toFixed(digits));

/** The car's up, forward and right in the world (y of each: 1 upright, `minUp` < 0.5 overturned). */
export const axes = (m: SimModules, car: CarState): { up: number; pitch: number; roll: number } => {
  const { toWorld, v3 } = m.frame;
  return { up: toWorld(car.q, v3(0, 1, 0)).y, pitch: toWorld(car.q, v3(0, 0, 1)).y, roll: toWorld(car.q, v3(1, 0, 0)).y };
};

/**
 * `model` at (dx, 0) heading `yaw`, its springs at the static sag, rolling straight on at `speed` m/s with its wheels
 * turning with it (the hand probes' start, G-1232, G-1235).
 */
export const startCar = (m: SimModules, model: VehicleModel, dx: number, yaw: number, speed: number, y0 = 0): CarState => {
  const spec = m.core.vehicleSpec(model);
  const car = m.state.newCar(model, dx, y0, 0, yaw);
  for (const w of car.wheels) w.compression = m.body.staticSag(spec);
  const f = m.frame.toWorld(car.q, m.frame.v3(0, 0, 1));
  car.vel = m.frame.v3(f.x * speed, 0, f.z * speed);
  for (const w of car.wheels) w.omega = speed / spec.wheelRadius;
  return car;
};

/** Level ground. */
export const FLAT: CarGround = { heightAt: () => 0 };

/** The probes' models: the six cars of the hand probes (no trolleybus, no repulsors). */
export const CARS: readonly VehicleModel[] = ["sedan", "hatchback", "taxi", "van", "delivery", "datsun"];

/** The seeds of the hand probes (dx m, yaw rad): the straight start, then mirror pairs (1, 2), (3, 4), (5, 6), (7, 8). */
export const SEEDS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.013, 0.02],
  [-0.013, -0.02],
  [0.021, 0.011],
  [-0.021, -0.011],
  [0.013, -0.02],
  [-0.013, 0.02],
  [0.007, 0.015],
  [-0.007, -0.015],
];

/** The middle value (the upper middle of an even count, as the hand probes' counter took it). */
export const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

/** A number of the row (0 when missing). */
export const num = (r: Row, k: string): number => (typeof r.v[k] === "number" ? (r.v[k] as number) : 0);
