import { type Matrix, type TransformNode, Vector3 } from "../babylon";
import type { CharacterRig } from "./character-rig";

/* The left thigh in the way of a hand that goes for a baton at the left hip (ADR-0132 E14j): raised, it is where the hand and the weapon pass. */

/** How much of the left thigh points ahead: 0 standing, near 1 crouching. */
export const thighAhead = (rig: CharacterRig, toBody: Matrix, fresh: (n: TransformNode) => Matrix): number => {
  const [hip, knee] = [rig.legL, rig.kneeL].map((n) => Vector3.TransformCoordinates(fresh(n).getTranslation(), toBody)) as [Vector3, Vector3];
  return Math.max(0, knee.subtract(hip).normalize().z);
};
/** How much higher over the thigh the hand is, `u` of the way from the weapon's place: most a quarter of the way off. */
export const overThigh = (u: number): number => (u * (1 - u) ** 3) / (0.25 * 0.75 ** 3);
