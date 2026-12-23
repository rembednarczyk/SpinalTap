import { type Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { rotationOf } from "./pose-lay";

/*
 * The figure's feet on the ground under the clips laid on it. A clip gives the hips' way and the legs'
 * directions, each layer on its own weight, so the feet end up where the sum of them puts them: over
 * the ground or under it. The lower foot tells how far, and the body goes there.
 */

/** The rig's thigh and shin (m, `humanoid.ts`). */
const RIG_THIGH = 0.44;
const RIG_SHIN = 0.42;

/** How far under the soles' ground the lower foot is in the figure's pose (m, negative over it). */
export const footUnder = (rig: CharacterRig): number => {
  const b = rig.body;
  const turn = rotationOf(b);
  const ankle = (thigh: CharacterRig["legL"], knee: CharacterRig["kneeL"]): number => {
    const q = turn.multiply(rotationOf(thigh));
    const shin = q.multiply(rotationOf(knee));
    const down = (r: Quaternion, l: number): number => new Vector3(0, -l, 0).applyRotationQuaternion(r).y;
    return b.position.y + thigh.position.clone().applyRotationQuaternion(turn).y + down(q, RIG_THIGH) + down(shin, RIG_SHIN);
  };
  const ground = rig.legL.position.y - RIG_THIGH - RIG_SHIN;
  return ground - Math.min(ankle(rig.legL, rig.kneeL), ankle(rig.legR, rig.kneeR));
};

/**
 * Puts the lower foot on the ground, up or down, `w` of the way from where it was (`before`, the
 * `footUnder` of the pose the layers were laid on): the layers themselves neither lift nor sink it.
 */
export const standOn = (rig: CharacterRig, before: number, w: number): void => {
  rig.body.position.y += footUnder(rig) - before * (1 - w);
};
