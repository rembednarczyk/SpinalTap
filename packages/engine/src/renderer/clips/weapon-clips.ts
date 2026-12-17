import { Quaternion } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { holdWeight } from "../two-hand-hold";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, mixFrames, sampleBody } from "./body-sample";

/*
 * A weapon in the hands from Mixamo's Basic Shooter pack (ADR-0090, stage B of the user's clips of
 * 16.12). With a long gun in both hands a figure standing still stands as in “rifle aiming idle”:
 * feet apart, the left one ahead. Only the legs come from that clip: its chest is turned 45° to the
 * right, which the two-handed hold already does (the bladed stance, `two-hand-hold.ts`), so the
 * chest and the head keep the idle's breathing. A reload (`reload-motion.ts`) plays “reloading” as
 * a move from its first frame, over the reload's length: the chest and the head turn to the gun
 * (the head some 30°) and back. The clip starts aimed down the sights, head bent to them, and
 * straightens as it brings the rifle in; at low ready, as the game reloads, that would tip the head
 * back and look up, so the move's bends forward and back go and its turns stay. One round at a time
 * (a shotgun), the turn holds at the clip's middle as long as the run of rounds holds the gun down.
 * The arms keep the procedural hold, which brings the left hand to the magazine.
 */

/** How far into “reloading” (0..1 of it) the head is turned furthest to the gun: a run of rounds holds it there. */
const ROUND_AT = 0.6;

/** The idle's frame with the legs of the long gun's ready stance, as far as the gun is in both hands. */
export const readyStance = (rig: CharacterRig, idle: BodyFrame, time: number): BodyFrame => {
  const k = holdWeight(rig);
  if (k < 1e-3) return idle;
  const clip = BODY_CLIPS.rifleAim;
  const ready = sampleBody(clip, time % clip.cycle, true);
  return mixFrames(idle, { ...idle, legs: ready.legs, hips: ready.hips }, k);
};

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** A turn without its bend forward or back (about x). */
const unbent = (q: Quaternion): Quaternion => new Quaternion(0, q.y, q.z, q.w).normalize();
/** The reload clip's frame `t` seconds in, its turns only (and no shift of the hips). */
const reloadAt = (t: number): BodyFrame => {
  const f = sampleBody(BODY_CLIPS.reload, t, false);
  return { ...f, chest: unbent(f.chest), head: unbent(f.head), hips: f.hips.scale(0) };
};

/** The reload's move this frame and how much of it to lay (0..1), or null when not reloading. */
export const reloadFrame = (rig: CharacterRig): { readonly frame: BodyFrame; readonly w: number } | null => {
  if (!rig.aiming || rig.melee || rig.dying !== null || rig.climbBlend > 0.5 || rig.drawn < 0.5) return null;
  const clip = BODY_CLIPS.reload;
  if (rig.reloadRound || rig.reloadHold > 0) {
    const w = smooth(Math.min(1, Math.max(0, rig.reloadHold)));
    return w > 1e-3 ? { frame: reloadAt(ROUND_AT * clip.cycle), w } : null;
  }
  if (rig.reload <= 0 || rig.reloadTotal <= 0) return null;
  return { frame: reloadAt((1 - rig.reload / rig.reloadTotal) * clip.cycle), w: 1 };
};
