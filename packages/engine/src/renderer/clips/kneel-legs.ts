import { Quaternion, Vector3 } from "../../babylon";
import { CROUCH_SPREAD } from "../character-animation";
import type { CharacterRig } from "../character-rig";
import { solesOf } from "../soles";
import { putOnToes } from "../toes-up";
import { poseLeg } from "./leg-pose";
import { rotationOf } from "./pose-lay";

/*
 * The legs of a kneel put on the ground (ADR-0090 point 15): the kneel's clip is laid shallower
 * than in its file (at the crouch's height, `crouch-clips.ts`), so its legs, bent as in the file,
 * would hang in the air. From where the hips are, each leg is solved as two bones of the rig's own
 * lengths (a dressed model's: its own, G-2061): the leg in front stands on a flat foot, the shin upright and the thigh reaching ahead to
 * its knee; the leg behind kneels, the thigh hanging to a knee just over the ground and the shin
 * lying back along it on the toes, just so high as the boot then needs (`standOnToes`). As in the rifle pack's kneel, the left leg is in front. Both
 * knees open out as the crouch's do (`CROUCH_SPREAD`, clear of the middle of a skirt, G-512); a
 * knock-out or a death fall from the kneel brings them in as from the crouch.
 */

/** How high over the ground the kneeling knee is (the rig's units at scale 1). */
const KNEE_DOWN = 0.1;

/** The place in the root's frame (the ground at y = 0) of a hip joint `hip` from the body's origin. */
const hipAt = (rig: CharacterRig, hip: Vector3): Vector3 => hip.applyRotationQuaternion(rotationOf(rig.body)).add(rig.body.position);

/**
 * Knee and ankle from the hip (the root's frame) for a leg `h` over the ground: in front on its foot,
 * or behind on its knee; `side` -1 for the left leg (the rig's left is -X), 1 for the right.
 */
export const kneelLeg = (h: number, front: boolean, l: { thigh: number; shin: number; ankle: number; toe: number }, side: number): { knee: Vector3; ankle: Vector3 } => {
  const reach = (dy: number, along: number): number => Math.sqrt(Math.max(0, along * along - dy * dy));
  // The knee out to its side; the thigh's reach down and ahead is what is left of its length.
  const out = side * l.thigh * Math.sin(CROUCH_SPREAD);
  const thigh = reach(out, l.thigh);
  if (front) {
    // The shin upright over the flat foot; the thigh ahead to its top.
    const dy = Math.min(thigh, h - l.ankle - l.shin);
    const knee = new Vector3(out, -dy, reach(dy, thigh));
    return { knee, ankle: knee.add(new Vector3(0, -l.shin, 0)) };
  }
  // The thigh hanging (a little back) to a knee by the ground; the shin back along the ground to the toes, the boot upright on them.
  const dy = Math.min(thigh, h - KNEE_DOWN);
  const knee = new Vector3(out, -dy, -reach(dy, thigh));
  const rise = Math.max(-l.shin, Math.min(l.shin, l.toe - (h - dy)));
  return { knee, ankle: knee.add(new Vector3(0, rise, -reach(rise, l.shin))) };
};

/** Turns the legs `w` of the way to the kneel on the ground (after the clip's legs are laid). */
export const kneelLegs = (rig: CharacterRig, w: number): void => {
  if (w <= 1e-3) return;
  putOnToes(rig, w);
  const unlean = Quaternion.Inverse(rotationOf(rig.body));
  const [left, right] = solesOf(rig).feet;
  for (const [leg, knee, front, side, sole] of [
    [rig.legL, rig.kneeL, true, -1, left],
    [rig.legR, rig.kneeR, false, 1, right],
  ] as const) {
    const k = kneelLeg(hipAt(rig, sole.hip).y, front, { thigh: sole.thigh, shin: sole.shin.length(), ankle: sole.ankle, toe: sole.toe }, side);
    const j = [0, 0, 0, k.knee.x, k.knee.y, k.knee.z, k.ankle.x, k.ankle.y, k.ankle.z];
    poseLeg(leg, knee, j, 0, w, unlean, 1);
  }
};
