import type { CharacterRig, Grip } from "./character-rig";
import { BOTH_HANDS, FIST_DEGREES } from "./clips/finger-table";

/*
 * What the fingers of a figure do (G-2017), as `finger-table.ts` counts them: 0 straight .. 1 a fist,
 * the left hand's `BENDS_OF_HAND` (the thumb's root, then thumb to little finger), then the right's. A free hand's fingers (`rig.hands.fingers`) go
 * with its arm: at ease under the walk, and where a clip lays the arm, the clip's as far as it lays it.
 * A hand that holds something (`rig.hands.hold`) closes on it as far as `rig.hands.fist` says, whatever the clip
 * does. Laid anew each frame; the dressed model shows them (`FingersShown`).
 */

/** A hand hanging at ease: the index bent least, the little finger most, the thumb beside the palm, the left not quite as the right. */
export const AT_EASE: readonly number[] = [0.7, 0.5, 0.2, 0.29, 0.36, 0.42, 0.66, 0.55, 0.24, 0.32, 0.38, 0.45];
/** Running without a clip for it: loosely closed. */
export const RUNNING: readonly number[] = [0.6, 0.5, 0.7, 0.78, 0.82, 0.86, 0.56, 0.55, 0.74, 0.8, 0.84, 0.89];
/** Out cold or dead: slack, half open. */
export const LIMP: readonly number[] = [0.65, 0.4, 0.26, 0.34, 0.41, 0.46, 0.6, 0.44, 0.22, 0.31, 0.38, 0.44];

const HAND = BOTH_HANDS / 2;
const toward = (rig: CharacterRig, side: 0 | 1, to: readonly number[], w: number): void => {
  if (w <= 0) return;
  for (let i = side * HAND; i < (side + 1) * HAND; i++) rig.hands.fingers[i]! += (to[i]! - rig.hands.fingers[i]!) * w;
};

/** Both hands empty and at ease, `run` of the way to a run's: where each frame starts. */
export const easeHands = (rig: CharacterRig, run = 0): void => {
  rig.hands.fist[0] = rig.hands.fist[1] = 0;
  rig.hands.hold[0] = rig.hands.hold[1] = 0;
  rig.hands.flat = null;
  for (let i = 0; i < BOTH_HANDS; i++) rig.hands.fingers[i] = AT_EASE[i]! + (RUNNING[i]! - AT_EASE[i]!) * run;
};

/** The free fingers go `left` and `right` of the way to a clip's (`BodyFrame.fingers`); a clip without them is laid with its hands at ease. */
export const layFingers = (rig: CharacterRig, fingers: readonly number[] | undefined, left: number, right: number): void => {
  toward(rig, 0, fingers ?? AT_EASE, left);
  toward(rig, 1, fingers ?? AT_EASE, right);
};

/** The hand closes on something as far as `fist`, `w` of the way: over what it held before, and over the clip's fingers. */
export const closeHand = (rig: CharacterRig, side: 0 | 1, fist: number, w: number): void => {
  if (w <= 0) return;
  const kept = rig.hands.hold[side] * (1 - w);
  const hold = kept + w;
  rig.hands.fist[side] = (rig.hands.fist[side] * kept + fist * w) / hold;
  rig.hands.hold[side] = hold;
};

/** The right hand's free fingers go `w` of the way to `grip`, only as drawn (`fingerShown`): the arm keeps clear of the body by the clip's (`handSpots`), or it would move with them (G-2032). */
export const gripFlat = (rig: CharacterRig, grip: Grip, w: number): void => {
  rig.hands.flat = w > 0 ? { grip, w } : null;
};

/** Both hands go slack, `w` of the way, and let go of what they held. */
export const slackHands = (rig: CharacterRig, w: number): void => {
  for (const side of [0, 1] as const) {
    toward(rig, side, LIMP, w);
    rig.hands.hold[side] *= 1 - w;
  }
};

/** Two clips' fingers mixed, `k` of the way from `a` to `b`; none: at ease. */
export const mixFingers = (a: readonly number[] | undefined, b: readonly number[] | undefined, k: number): readonly number[] | undefined => {
  if (!a && !b) return undefined;
  const [from, to] = [a ?? AT_EASE, b ?? AT_EASE];
  return from.map((v, i) => v + (to[i]! - v) * k);
};

/** How far finger `i` is to be bent now: the free hand's, or as closed on what the hand holds. */
export const fingerTarget = (rig: CharacterRig, i: number): number => {
  const side = i < HAND ? 0 : 1;
  return rig.hands.fingers[i]! + (rig.hands.fist[side] - rig.hands.fingers[i]!) * rig.hands.hold[side];
};

/** As `fingerTarget`, round the flat thing in the right hand (`gripFlat`): what the model shows. */
export const fingerShown = (rig: CharacterRig, i: number): number => {
  const to = fingerTarget(rig, i);
  const flat = rig.hands.flat;
  const at = i - HAND;
  if (!flat || at < 0) return to;
  const kept = flat.grip.thumb[at];
  const bend = kept ? Math.min(kept[1], Math.max(kept[0], to)) : flat.grip.fingers[at - 2] ?? to;
  return to + (bend - to) * flat.w * (1 - rig.hands.hold[1]);
};

/** Fastest a finger bends, in degrees a second (its joints summed): 22 a frame at 60 a second (25 is the most, and `FingerCurl` rounds by 2), a hand closes in some 0.17 s. */
export const FINGER_SPEED = 1320;
/** Degrees each value's whole finger bends at a full fist: the thumb's root and its outer joints share its speed. */
const WHOLE_DEGREES = FIST_DEGREES.map((d, i) => (i < 2 ? FIST_DEGREES[0]! + FIST_DEGREES[1]! : d));

/** The fingers as shown, following the rig's no faster than `FINGER_SPEED`: a weapon drawn or a clip cut to another snaps nothing. */
export class FingersShown {
  readonly values: number[] = [];

  /** `dt` seconds on; Infinity: there at once (a model just dressed, or just come into sight). */
  follow(rig: CharacterRig, dt: number): void {
    for (let i = 0; i < BOTH_HANDS; i++) {
      const to = fingerShown(rig, i);
      const at = this.values[i];
      const most = (FINGER_SPEED / WHOLE_DEGREES[i % HAND]!) * dt;
      this.values[i] = at === undefined || Math.abs(to - at) <= most ? to : at + Math.sign(to - at) * most;
    }
  }
}
