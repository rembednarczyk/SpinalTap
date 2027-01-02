import { Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { toesUp, turnToes } from "../toes-up";
import { footUnder, hipsAt, legOver, levelToes, moveAnkle } from "./ground";
import { smooth } from "./lay-frame";

/*
 * The legs of a figure in a death clip (ADR-0090) against the ground. The clip's own legs are thin
 * lines between joints: laid down with them, the shins and the boots of a dressed body were 3 to 11 cm
 * in the ground, a trouser leg thinned to a point and the boot stood apart from it (G-2155).
 */

/** A trouser leg over the ankle is this thick from the shin (m): so far over the ground the shin lies. */
const CALF = 0.07;
/** The feet are flat to the ground while the hips are over the first share of their standing height, stiff on the shins under the second. */
const FEET = { flat: 0.75, stiff: 0.45 } as const;

const uprightOf = (rig: CharacterRig): number => Math.min(1, Math.max(0, (hipsAt(rig) / rig.legL.position.y - FEET.stiff) / (FEET.flat - FEET.stiff)));

/** How high each boot is at the least (m). */
export type Over = readonly [number, number];
const DOWN: Over = [0, 0];

/** Brings each shin and boot up out of the ground, as far as it has to, or as high as `over` has it; `w` of the way from how the poses under the clip had the feet. */
export const legsOnGround = (rig: CharacterRig, w = 1, over = DOWN): void => {
  const upright = uprightOf(rig);
  const [left, right] = toesUp(rig);
  turnToes(rig, 0, 0);
  levelToes(rig, upright);
  const [l, r] = toesUp(rig);
  turnToes(rig, left + (l - left) * w, right + (r - right) * w);
  for (const side of [0, 1] as const) {
    const { ankle, boot, lies } = legOver(rig, side);
    const under = Math.max(CALF * lies - ankle, over[side] - boot);
    if (under > 0) moveAnkle(rig, side, new Vector3(0, under * w, 0));
  }
};

/** Getting up or falling, the hands or the back hold the figure while its hips are under the first share of their standing height, and the feet alone over the second. */
const CARRIED = { hands: 0.7, feet: 0.9 } as const;

/** Getting up or knocked off its feet, a clip `w` of the way over the figure: as far as its feet carry it the lower one is down on the ground, and neither is ever in it (G-2211); `down`: as far as that one comes down. */
export const riseOnFeet = (rig: CharacterRig, w: number, down = w): void => {
  const carry = smooth((hipsAt(rig) / rig.legL.position.y - CARRIED.hands) / (CARRIED.feet - CARRIED.hands));
  rig.body.position.y -= Math.max(0, -footUnder(rig)) * carry * down;
  legsOnGround(rig, w);
};
