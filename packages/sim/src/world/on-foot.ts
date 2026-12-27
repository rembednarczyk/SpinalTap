import type { Entity } from "./components";

/*
 * Leaving the state on foot (State, "Game Programming Patterns": its exit). Driving, or a metro ride, the movement and
 * the player's control skip her, so what she was doing on her feet does not run out: a pull-up waited there for the
 * whole ride and put her back where she had got in (G-1933), a climb kept her from walking (G-1934). Every way
 * into a car, the metro and a load at the wheel end it here; a new state of her movement belongs here too.
 */

/** Ends her movement on foot: a ladder, a pull-up, a jump or a fall, a roll, a dodge, a dash, the slow walk after a landing. */
export const endOnFoot = (p: Entity): void => {
  delete p.climb;
  delete p.mantle;
  delete p.ladderOff;
  delete p.fall;
  delete p.airPeak;
  delete p.landing;
  delete p.roll;
  delete p.dodge;
  // A jump asked for in the air would take off as she got out; the coyote time starts afresh on her feet.
  if (p.jump) p.jump.buffer = 0;
  if (p.perks) p.perks.dash = 0;
};

/** Stands her up at once, weapon and guard down: where the player's control skips her and nobody sees the change. */
export const atEase = (p: Entity): void => {
  if (p.posture) Object.assign(p.posture, { crouched: false, amount: 0, prevAmount: 0, sprinting: false, aiming: false, aim: 0, prevAim: 0 });
  if (p.melee) Object.assign(p.melee, { guard: false, parry: 0 });
};
