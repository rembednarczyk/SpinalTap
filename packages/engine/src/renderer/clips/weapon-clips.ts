import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { holdWeight } from "../two-hand-hold";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, mixFrames, sampleBody } from "./body-sample";

/*
 * A weapon in the hands from Mixamo's Basic Shooter pack (ADR-0090, stage B of the user's clips of
 * 16.12). With a long gun in both hands a figure standing still stands as in “rifle aiming idle”:
 * feet apart, the left one ahead. Only the legs come from that clip: its chest is turned 45° to the
 * right, which the two-handed hold already does (the bladed stance, `two-hand-hold.ts`), so the
 * chest and the head keep the idle's breathing, its turn on top of the hold's no more than `HELD_TURN`. A reload (`reload-motion.ts`) plays “reloading” as
 * a turn over the reload's length: the chest turns to the gun as far as the clip's does at most
 * (37°) and back, the head with it. The clip starts aimed down the sights, head bent to them, and
 * straightens as it brings the rifle in; at low ready, as the game reloads, that would tip the head
 * back and look up, so its bends go. Its turns go back and forth (the chest to -17°, back to -5°,
 * on to -37°; the head against it, -23° then +17° in the world), up to 5-6° a frame at a 1.4-2 s
 * reload: the figure turns once, one way, as far as the clip's chest at its furthest, rising and
 * falling as sin² over the reload (under 3° a frame from 1.3 s). One round at a time (a shotgun),
 * the turn holds at its furthest as long as the run of rounds holds the gun down, easing in and
 * out over 0.7 s. The arms keep
 * the procedural hold, which brings the left hand to the magazine.
 */

/** How far into the reload (0..1 of it) the turn is at its furthest (sin²'s peak): a run of rounds holds it there. */
export const ROUND_AT = 0.5;

/** A quaternion's turn about y (radians), its bend about x left out. */
const yawOf = (q: Quaternion): number => {
  const n = Math.hypot(q.y, q.z, q.w) || 1;
  return 2 * Math.atan2(q.y / n, q.w / n);
};
/** The furthest the idle turns the chest under a long gun (radians): a man's that looks round turned it 45°, the bladed stance 11° more. */
const HELD_TURN = 0.5;
const heldTurn = (chest: Quaternion): Quaternion => {
  const yaw = yawOf(chest);
  return Quaternion.RotationAxis(Vector3.Up(), Math.max(-HELD_TURN, Math.min(HELD_TURN, yaw)) - yaw).multiply(chest);
};

/** The idle's frame with the legs of the long gun's ready stance, as far as the gun is in both hands. */
export const readyStance = (rig: CharacterRig, idle: BodyFrame, time: number): BodyFrame => {
  const k = holdWeight(rig);
  if (k < 1e-3) return idle;
  const clip = BODY_CLIPS.rifleAim;
  const ready = sampleBody(clip, time % clip.cycle, true);
  return mixFrames(idle, { ...idle, chest: heldTurn(idle.chest), legs: ready.legs, hips: ready.hips }, k);
};

const smooth = (t: number): number => t * t * (3 - 2 * t);

/** The reload clip's chest turn at its furthest (radians, signed: the side of the gun), read off the table. */
const RELOAD_TURN = (() => {
  const { chest, frames } = BODY_CLIPS.reload;
  let most = 0;
  for (let f = 0; f < frames; f++) {
    const yaw = yawOf(new Quaternion(chest[f * 4]!, chest[f * 4 + 1]!, chest[f * 4 + 2]!, chest[f * 4 + 3]!));
    if (Math.abs(yaw) > Math.abs(most)) most = yaw;
  }
  return most;
})();
/** The reload's frame `p` (0..1) of the way through: the chest turned, the head with it, the hips still. */
const reloadAt = (p: number): BodyFrame => {
  const f = sampleBody(BODY_CLIPS.reload, 0, false);
  const k = Math.sin(Math.PI * Math.min(1, Math.max(0, p))) ** 2;
  return { ...f, chest: Quaternion.RotationAxis(Vector3.Up(), RELOAD_TURN * k), head: Quaternion.Identity(), hips: Vector3.Zero() };
};

/**
 * Seconds a run of rounds takes to turn the figure to its furthest, and back after: the run holds
 * the gun down in 0.2 s (`reload-motion.ts`), which turned it 9° a frame; this keeps it under 3°.
 */
const ROUND_EASE = 0.7;
/** How far each figure is turned for a run of rounds (0..1, linear in time). */
const rounds = new WeakMap<CharacterRig, number>();

/** The reload's move this frame and how much of it to lay (0..1), or null when not reloading. */
export const reloadFrame = (rig: CharacterRig, dt: number): { readonly frame: BodyFrame; readonly w: number } | null => {
  if (!rig.aiming || rig.melee || rig.dying !== null || rig.climbBlend > 0.5 || rig.drawn < 0.5) {
    rounds.delete(rig);
    return null;
  }
  const target = (rig.reloadRound && rig.reload > 0) || rig.reloadHold > 0 ? 1 : 0;
  const was = rounds.get(rig) ?? 0;
  const round = Math.min(1, Math.max(0, was + Math.sign(target - was) * Math.min(Math.abs(target - was), dt / ROUND_EASE)));
  rounds.set(rig, round);
  if (round > 0) return { frame: reloadAt(ROUND_AT), w: smooth(round) };
  if (rig.reload <= 0 || rig.reloadTotal <= 0) return null;
  return { frame: reloadAt(1 - rig.reload / rig.reloadTotal), w: 1 };
};
