import { Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { turnToes } from "../toes-up";
import { hipsAt, legOver, levelToes, moveAnkle } from "./ground";

/*
 * The legs of a figure in a death clip (ADR-0090) against the ground. The clip's own legs are thin
 * lines between joints: laid down with them, the shins and the boots of a dressed body were 3 to 11 cm
 * in the ground, a trouser leg thinned to a point and the boot stood apart from it (G-2155).
 */

/** A trouser leg over the ankle is this thick from the shin (m): so far over the ground the shin lies. */
const CALF = 0.07;
/** The feet are flat to the ground while the hips are over the first share of their standing height, stiff on the shins under the second. */
const FEET = { flat: 0.75, stiff: 0.45 } as const;

/** Brings each shin and boot up out of the ground, as far as it has to. */
export const legsOnGround = (rig: CharacterRig): void => {
  const upright = Math.min(1, Math.max(0, (hipsAt(rig) / rig.legL.position.y - FEET.stiff) / (FEET.flat - FEET.stiff)));
  turnToes(rig, 0, 0);
  levelToes(rig, upright);
  for (const side of [0, 1] as const) {
    const { ankle, boot, lies } = legOver(rig, side);
    const under = Math.max(CALF * lies - ankle, -boot);
    if (under > 0) moveAnkle(rig, side, new Vector3(0, under, 0), 1);
  }
};
