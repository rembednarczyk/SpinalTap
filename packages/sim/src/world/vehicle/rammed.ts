import { type V3, scale } from "./frame";
import type { CarState } from "./state";

/*
 * A car of the slowed world her crash threw (ADR-0136 stage 4b). Seen thrown at 10 m/s, a car whose time goes at 0.6 moves
 * at 16.7 m/s in its own, and with the world unslowed it would leap to that. So it goes on at the speed it was seen at:
 * marked with its pace then (`CarMarks.rammed`), it gives up the rest as its pace goes up (`settle`). Till then its crashes
 * too, one of her crash's, count at the speeds seen (`crashPace`). A car no crash of hers touched goes on at its own speed,
 * as all of the street does.
 */

/** The pace a crash of hers threw the car at, or none. */
const pacedAt = (car: CarState): number | undefined => car.marks?.rammed;

/** A crash with her car, or with one she threw, changed the car's motion at `pace` (none is kept at 1, the world unslowed). */
export const ram = (car: CarState, pace: number): void => {
  if (pace < 1) car.marks = { ...car.marks, rammed: pace };
};

/** What the speed of a car's crash counts at (its own times this): one her crash threw at the speed it is seen at, else its own. */
export const crashPace = (car: CarState, pace: number): number => (pacedAt(car) === undefined ? 1 : pace);

/** The car's motion as the world unslowed has it: a save keeps this, as it keeps no mark of the crash. */
export const unslowed = (car: CarState): { vel: V3; ang: V3 } => {
  const k = pacedAt(car);
  return k === undefined ? car : { vel: scale(car.vel, k), ang: scale(car.ang, k) };
};

/** At the start of a step at `pace`: a car her crash threw goes on at the speed it was seen at, its wheels with it. */
export const settle = (car: CarState, pace: number): void => {
  const was = pacedAt(car);
  if (was === undefined || pace <= was) return;
  const k = was / pace;
  car.vel = scale(car.vel, k);
  car.ang = scale(car.ang, k);
  for (const w of car.wheels) w.omega *= k;
  delete car.marks?.rammed;
  ram(car, pace);
};
