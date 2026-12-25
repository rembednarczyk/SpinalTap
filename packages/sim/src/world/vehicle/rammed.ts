import { type V3, scale } from "./frame";
import type { CarState } from "./state";

/*
 * A car of the slowed world her crash threw (ADR-0136 stage 4b). Seen thrown at 10 m/s, a car whose time goes at 0.6 moves
 * at 16.7 m/s in its own, and with the world unslowed it would leap to that. So it goes on at the speed it was seen at:
 * marked with its pace then (`CarMarks.rammed`), it gives up the rest as its pace goes up (`settle`). Till then its crashes
 * too, one of her crash's, count at the speeds seen (`crashPace`). A car no crash of hers touched goes on at its own speed,
 * as all of the street does.
 */

/** A crash with her car, or with one she threw, changed the car's motion at `pace` (none is kept at 1, the world unslowed). */
export const ram = (car: CarState, pace: number): void => {
  if (pace < 1) car.marks.rammed = pace;
};

/** What the speed of a car's crash counts at (its own times this): one her crash threw at the speed it is seen at, else its own. */
export const crashPace = (car: CarState, pace: number): number => (car.marks.rammed === undefined ? 1 : pace);

/** The car's motion as the world unslowed has it: a save keeps this, as it keeps no mark of the crash. */
export const unslowed = (car: CarState): { vel: V3; ang: V3 } => (car.marks.rammed === undefined ? car : { vel: scale(car.vel, car.marks.rammed), ang: scale(car.ang, car.marks.rammed) });

/** At the start of a step at `pace`: a car her crash threw goes on at the speed it was seen at, its wheels with it. */
export const settle = (car: CarState, pace: number): void => {
  if (car.marks.rammed === undefined || pace <= car.marks.rammed) return;
  const k = car.marks.rammed / pace;
  car.vel = scale(car.vel, k);
  car.ang = scale(car.ang, k);
  for (const w of car.wheels) w.omega *= k;
  if (pace < 1) car.marks.rammed = pace;
  else delete car.marks.rammed;
};
