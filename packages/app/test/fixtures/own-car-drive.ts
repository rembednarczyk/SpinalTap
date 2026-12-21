import { EMPTY_INPUT, type InputFrame } from "@seki/core";
import { HandSignal } from "../../../engine/src/renderer/own-car-lamps";
import type { CarGround } from "../../../sim/src/world/vehicle/car-ground";
import { attitude } from "../../../sim/src/world/vehicle/frame";
import { type CarState, newCar } from "../../../sim/src/world/vehicle/state";
import { driveCar, kmh } from "../../../sim/src/world/vehicle/step";
import { carWheels } from "../../../sim/src/world/vehicle/world-car";
import { SIM_DT } from "../../../sim/src/step-rate";

/**
 * Her sedan driven off the keyboard in the car's own model (`driveCar`, assist full, flat ground) at the simulation's
 * rate, and her indicator stalk (`HandSignal`) stepped on what the renderer sees of it at 15, 30 or 60 frames a second:
 * the front wheels' mean steer, the heading and the metres between two frames (`OwnCarLamps.signalled`).
 */

const FLAT: CarGround = { heightAt: () => 0 };

/** One simulation step of her car: front wheels' mean steer (rad, positive left), heading, ground position. */
export type Step = readonly [steer: number, yaw: number, x: number, z: number];

/** What she does at `t` s into the manoeuvre (`turn`: the heading's turn to the left so far, rad), null to stop. */
export type Plan = (t: number, turn: number, car: CarState) => Partial<InputFrame> | null;

const cruising = new Map<number, CarState>();

/** Her sedan at `speed` km/h straight ahead along +z from the origin, the throttle holding it there. */
const atSpeed = (speed: number): CarState => {
  let car = cruising.get(speed);
  if (!car) {
    car = newCar("sedan", 0, 0, 0, 0);
    for (let t = 0; t < 30 && kmh(car) < speed; t += SIM_DT) driveCar(car, { ...EMPTY_INPUT, moveZ: 1 }, FLAT, SIM_DT);
    for (let t = 0; t < 2; t += SIM_DT) driveCar(car, { ...EMPTY_INPUT, moveZ: kmh(car) < speed ? 1 : 0 }, FLAT, SIM_DT);
    cruising.set(speed, car);
  }
  return structuredClone(car);
};

/** A drive under way: her car, the heading's turn to the left so far, the last heading, the steps driven. */
interface Run {
  readonly car: CarState;
  turn: number;
  last: number;
  readonly steps: Step[];
}

const started = (speed: number): Run => {
  const car = atSpeed(speed);
  return { car, turn: 0, last: attitude(car.q).yaw, steps: [] };
};

/** One simulation step of `run` with `p` (the throttle holding `speed` unless `p` says). */
const stepRun = (run: Run, speed: number, p: Partial<InputFrame>): void => {
  const car = run.car;
  driveCar(car, { ...EMPTY_INPUT, moveZ: kmh(car) < speed ? 1 : 0, ...p } as InputFrame, FLAT, SIM_DT);
  const yaw = attitude(car.q).yaw;
  run.turn -= Math.atan2(Math.sin(yaw - run.last), Math.cos(yaw - run.last));
  run.last = yaw;
  const w = carWheels(car);
  run.steps.push([(w[0]!.steer + w[1]!.steer) / 2, yaw, car.pos.x, car.pos.z]);
};

/** Drives `plan` at `speed` km/h (the throttle on under it, off over it, unless the plan says) for at most `max` s. */
export const drive = (speed: number, plan: Plan, max = 30): Step[] => {
  const run = started(speed);
  for (let t = 0; t < max; t += SIM_DT) {
    const p = plan(t, run.turn, run.car);
    if (p === null) break;
    stepRun(run, speed, p);
  }
  return run.steps;
};

/** `run` on with `p` for `steps` simulation steps. */
const hold = (run: Run, speed: number, p: Partial<InputFrame>, steps: number): void => {
  for (let i = 0; i < steps; i++) stepRun(run, speed, p);
};

/** The steps `drive` takes before its clock (`t += SIM_DT` from 0) reaches `seconds`. */
const stepsBefore = (seconds: number): number => {
  let n = 0;
  for (let t = 0; t < seconds; t += SIM_DT) n++;
  return n;
};

/**
 * Lane changes to the left at `speed` km/h, step for step as `drive(speed, laneChange(tap, pause, after))`, for every tap
 * and pause (ascending): the left key and each pause driven once and shared by the longer pauses (the car's model costs
 * some 80 µs a step). A pause that leaves the car more than `wider` m across before the right key (under it the car only
 * goes further across) ends the longer ones.
 */
export const laneChanges = (speed: number, taps: readonly number[], pauses: readonly number[], wider = Infinity, after = 0.5) =>
  taps.flatMap((tap) => {
    const run = started(speed);
    hold(run, speed, { moveX: -1 }, stepsBefore(tap));
    const out: { tap: number; pause: number; steps: Step[] }[] = [];
    for (const pause of pauses) {
      hold(run, speed, {}, stepsBefore(tap + pause) - run.steps.length);
      if (Math.abs(run.car.pos.x) > wider) break;
      const fork: Run = { car: structuredClone(run.car), turn: run.turn, last: run.last, steps: [...run.steps] };
      hold(fork, speed, { moveX: 1 }, stepsBefore(2 * tap + pause) - fork.steps.length);
      hold(fork, speed, {}, stepsBefore(2 * tap + pause + after) - fork.steps.length);
      out.push({ tap, pause, steps: fork.steps });
    }
    return out;
  });

/** The same drive mirrored: to the right for to the left. */
export const mirrored = (steps: readonly Step[]): Step[] => steps.map(([s, y, x, z]) => [-s, -y, -x, z]);

/** A lane change to the left off the keyboard: the left key `tap` s, `pause` s straight, the right key `tap` s, `after` s on. */
export const laneChange = (tap: number, pause: number, after = 0.5): Plan => (t) =>
  t < tap ? { moveX: -1 } : t < tap + pause ? {} : t < 2 * tap + pause ? { moveX: 1 } : t < 2 * tap + pause + after ? {} : null;

/**
 * The stalk on `side` from the drive's start, stepped every `every` simulation steps (4, 2, 1: 15, 30, 60 frames a
 * second): the time (s) it went out, null if it stayed on.
 */
export const outAt = (side: -1 | 1, steps: readonly Step[], every: number): number | null => {
  const hand = new HandSignal();
  hand.press(side);
  let at: readonly [number, number] | null = null;
  for (let i = every - 1; i < steps.length; i += every) {
    const [steer, yaw, x, z] = steps[i]!;
    hand.step(steer, yaw, at ? Math.hypot(x - at[0], z - at[1]) : 0);
    at = [x, z];
    if (hand.side === 0) return (i + 1) * SIM_DT;
  }
  return null;
};

/** The frames of a second the renderer may draw, as simulation steps between two of them. */
export const RATES = [4, 2, 1] as const;
