import { Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { solesOf } from "../soles";
import { tipToes } from "../toes-up";
import { treadOf } from "./crouch-feet";
import { ankleOf, ankleTipped, bootLow, hipOf, hipsAt, moveAnkle, settle } from "./ground";

/* The hips and the boots of a figure that goes about crouched (ADR-0145 stage 5a), put where its walk's clips have them (`crouch-feet.ts`). */

/** Under way both boots may be this far off the ground (m), or as far as the clips have them. */
const LETS = 0.012;
/** A foot caught tipped comes flat in so long (s). */
const TIP_GOES = 0.05;

/** A leg longer than the first of these (shares of its length) reaches less and less further, never over the second: quite straight, its knee jumped 5 cm in a frame as it bent again. */
const REACHES = [0.93, 0.985] as const;
const reach = (share: number): number => {
  const [from, most] = REACHES;
  return share <= from ? share : most - (most - from) * Math.exp(-(share - from) / (most - from));
};
const to = new Vector3();
const hip = new Vector3();
/**
 * Puts the hips as high as the walk has them and the boots as far off the ground, `w` of what the legs have of it. Up from the knee (`kneel`, 0..1, how
 * far down on it she still is) the walk has the rest only.
 */
export const treadCrouched = (rig: CharacterRig, dt: number, w: number, kneel: number): void => {
  const s = treadOf(rig);
  if (!s) return;
  const stands = s.w * w;
  const k = stands * (1 - kneel);
  s.tipped = Math.max(k, s.tipped - dt / TIP_GOES);
  s.w = 0;
  tipToes(rig, s.feet.tip, s.tipped);
  if (stands < 1e-3) return;
  const soles = solesOf(rig);
  const leg = soles.feet[0].thigh + soles.feet[0].shin.length();
  const flat = (soles.feet[0].ankle + soles.feet[1].ankle) / 2;
  rig.body.position.y += (s.feet.high * leg + flat - hipsAt(rig)) * k;
  for (const side of [0, 1] as const) {
    const { thigh, shin } = soles.feet[side];
    const goes = ankleOf(rig, side);
    hipOf(rig, side, hip);
    // The shin leans otherwise over an ankle put elsewhere, and the boot with it: once more for that.
    for (let i = 0; i < (k === 1 ? 2 : 1); i++) {
      goes.y = s.feet.lift[side] * leg + ankleTipped(rig, side, s.feet.tip[side]);
      goes.subtractToRef(hip, to);
      const far = to.length() / (thigh + shin.length());
      to.scaleInPlace(reach(far) / far).addInPlace(hip);
      moveAnkle(rig, side, to.subtractInPlace(ankleOf(rig, side)).scaleInPlace(k));
    }
    // Between the knee and the walk the boot is neither's: it is kept out of the ground.
    for (let i = 0; k < 1 && i < 2; i++) moveAnkle(rig, side, to.set(0, Math.max(0, -bootLow(rig, side)), 0));
  }  // A leg too short for it, or half way between the knee and the walk, had both boots up to 3 cm over the ground: the hips come down for the lower one.
  settle(rig, Math.max(LETS, Math.min(...s.feet.lift) * leg) * k, stands);
};
