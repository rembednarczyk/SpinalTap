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

/** Drives `plan` at `speed` km/h (the throttle on under it, off over it, unless the plan says) for at most `max` s. */
export const drive = (speed: number, plan: Plan, max = 30): Step[] => {
  const car = atSpeed(speed);
  const steps: Step[] = [];
  let last = attitude(car.q).yaw;
  let turn = 0;
  for (let t = 0; t < max; t += SIM_DT) {
    const p = plan(t, turn, car);
    if (p === null) break;
    driveCar(car, { ...EMPTY_INPUT, moveZ: kmh(car) < speed ? 1 : 0, ...p } as InputFrame, FLAT, SIM_DT);
    const yaw = attitude(car.q).yaw;
    turn -= Math.atan2(Math.sin(yaw - last), Math.cos(yaw - last));
    last = yaw;
    const w = carWheels(car);
    steps.push([(w[0]!.steer + w[1]!.steer) / 2, yaw, car.pos.x, car.pos.z]);
  }
  return steps;
};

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
