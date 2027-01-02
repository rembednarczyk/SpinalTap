import { CROUCH_LEGS } from "./crouch-legs.generated";
import type { LegClip } from "./leg-clip";
import { planted } from "./planted";

/*
 * The crouched walk's legs in eight directions (ADR-0145 stage 5a), from the rifle pack: all of one
 * pace (2.05 m/s), one height of the hips and one step (the left foot is down while the right swings),
 * so any two beside each other mix without the feet coming apart.
 */

/** From the way it faces round to its right, an eighth of a turn apart. */
const AROUND: readonly LegClip[] = [
  CROUCH_LEGS.crouchFwd,
  CROUCH_LEGS.crouchFwdRight,
  planted(CROUCH_LEGS.crouchToRight),
  CROUCH_LEGS.crouchBackToRight,
  CROUCH_LEGS.crouchBack,
  CROUCH_LEGS.crouchBackToLeft,
  planted(CROUCH_LEGS.crouchToLeft),
  CROUCH_LEGS.crouchFwdLeft,
];
const EIGHTH = Math.PI / 4;

/** The two clips either side of a heading (0 ahead, +π/2 to the right) and their weights (summing to 1), which together go just that way. */
export const crouchWeights = (heading: number): readonly [LegClip, number][] => {
  const at = (((heading / EIGHTH) % 8) + 8) % 8;
  const i = Math.floor(at) % 8;
  const past = (at - Math.floor(at)) * EIGHTH;
  const [near, next] = [Math.sin(EIGHTH - past), Math.sin(past)];
  return [
    [AROUND[i]!, near / (near + next)],
    [AROUND[(i + 1) % 8]!, next / (near + next)],
  ];
};

const WALKS = new Set(AROUND);
/** Ground one loop of a mix covers, in leg lengths: crouched, the way the mixed steps go together, a little shorter than each. */
export const strideOf = (mix: readonly (readonly [LegClip, number])[]): number => {
  let [far, x, z] = [0, 0, 0];
  for (const [c, w] of mix) {
    if (WALKS.has(c)) [x, z] = [x + w * c.stride.x, z + w * c.stride.z];
    else far += w * Math.hypot(c.stride.x, c.stride.z);
  }
  return far + Math.hypot(x, z);
};
