import type { CharacterRig } from "../character-rig";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { yawOf } from "./leg-pose";

/*
 * Turning on the spot with the fists up (ADR-0125 etap 3, “Pivot”): standing in the fight stance, a
 * figure that turns faster than `TURNING` pivots on its lead foot as in the clip instead of sliding
 * the stance's feet round. The clip pivots some 100° to the right, holds and pivots back to the left;
 * the tool takes its turn out (`inPlace`), the game turns the figure itself. As with the locomotion
 * turns (`turn-clips.ts`), the phase runs with the angle turned, one pivot per `PIVOT_TURN`.
 */

/** Turning faster than this (rad/s) standing with the fists up, the figure pivots. */
const TURNING = 0.5;
/** How fast the pivot eases in and out, per second. */
const EASE = 8;
/** How far one pivot of the clip turns (rad, about 100°). */
export const PIVOT_TURN = 1.75;
/**
 * The clip's two pivots (s): to the right (the yaw growing, towards +X) and back to the left. Each
 * starts and ends in the stance, so it loops while the turning goes on.
 */
export const PIVOT_RIGHT = [0, 0.85] as const;
export const PIVOT_LEFT = [2.25, 3.1] as const;

/**
 * The clip with its hips held over the figure's root: the clip pivots on the lead foot, which
 * would carry the hips some 0.8 m round it; turned on the spot, the root stays where it is.
 */
const flat = (clip: BodyClip): BodyClip => ({ ...clip, hips: clip.hips.map((v, i) => (i % 3 === 1 ? v : 0)) });
export const PIVOT_CLIP = flat(BODY_CLIPS.fightPivot);

interface PivotState {
  yaw: number | null;
  w: number;
  phase: number;
  right: boolean;
}
const states = new WeakMap<CharacterRig, PivotState>();

/**
 * This frame's pivot, where in `PIVOT_CLIP` and its weight, or null. It follows the yaw every frame;
 * `standing` (0..1) is how far the figure stands still with the fists up (0: no pivot).
 */
export const pivotFrame = (rig: CharacterRig, dt: number, standing: number): { readonly t: number; readonly w: number } | null => {
  let s = states.get(rig);
  const yaw = yawOf(rig);
  if (!s) {
    s = { yaw, w: 0, phase: 0, right: true };
    states.set(rig, s);
  }
  const dyaw = s.yaw === null ? 0 : Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw));
  s.yaw = yaw;
  const turning = dt > 0 && standing > 0.5 && Math.abs(dyaw / dt) > TURNING;
  if (turning) {
    const right = dyaw > 0;
    // A turn the other way starts its own pivot from the stance.
    if (right !== s.right) s.phase = 0;
    s.right = right;
    s.phase += Math.abs(dyaw) / PIVOT_TURN;
  }
  s.w += ((turning ? 1 : 0) - s.w) * Math.min(1, dt * EASE);
  if (s.w < 1e-3) {
    s.phase = 0;
    return null;
  }
  const [from, to] = s.right ? PIVOT_RIGHT : PIVOT_LEFT;
  return { t: from + (to - from) * (s.phase % 1), w: s.w * standing };
};
