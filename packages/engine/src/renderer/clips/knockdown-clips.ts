import { MELEE_KNOCKDOWN } from "@seki/core";
import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import type { BodyFrame } from "./body-sample";
import { fightFrame } from "./fist-clips";
import { RIG_LEG, poseLeg, turnTowards } from "./leg-pose";
import { poseArm, rotationOf } from "./pose-lay";

/*
 * Knocked down (ADR-0125 etap 3b): a blow on a fighter a parry stunned lays him on the ground for
 * `MELEE_KNOCKDOWN` seconds (one long `Staggered`, `rig.knockedAt`). He falls on his back as in
 * Mixamo's “Knocked Out” (from the blow on), lies a moment and gets up as in “Stand Up” (the
 * clinic's waking clip, which also starts on the back; “Getting Up” starts face down), played faster
 * to end with the knockdown. The simulation keeps him where he stood: the clips lay the body round
 * the root, the fall's carry along the ground cut to `CARRY`, and the getting up brings the hips back
 * over the root. Both clips are turned about the vertical: the fall to start facing the blow (+Z),
 * the getting up to lie as the fall ended and to stand facing +Z again.
 */

const KO = BODY_CLIPS.knockedOut;
const UP = BODY_CLIPS.standUp;
/** Seconds of the fall clip (its window) where the blow lands, and from where the getting up starts (still on the back). */
const KO_FROM = 0.2;
const UP_FROM = 1.6;
/** Seconds from the end of the fall over which the getting up takes over (both lie), and of the fade into the stance at the end. */
const MIX = 0.4;
const FADE_IN = 0.12;
const FADE_OUT = 0.3;
/** Most the fall carries the hips along the ground (m). */
const CARRY = 0.9;
/** The fall in real time, and the getting up's speed to end with the knockdown. */
const FALL = KO.cycle - KO_FROM;
const UP_SPEED = (UP.cycle - UP_FROM) / (MELEE_KNOCKDOWN - FALL - FADE_OUT);

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
/** The way along the ground (radians from +Z towards +X) a frame's `axis` of the chest (or of the head with it) points. */
const wayOf = (f: BodyFrame, axis: Vector3, head = false): number => {
  const d = axis.applyRotationQuaternion(head ? f.chest.multiply(f.head) : f.chest);
  return Math.atan2(d.x, d.z);
};
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
/** The yaw turning `clip` at `t` so that `axis` points `want` along the ground (`fightFrame` turns by -yaw). */
const yawFor = (clip: BodyClip, t: number, axis: Vector3, want: number, head = false): number => {
  const at0 = wayOf(fightFrame(clip, t, false, 0), axis.clone(), head);
  const at1 = wayOf(fightFrame(clip, t, false, 0.1), axis.clone(), head);
  const sign = Math.sign(wrap(at1 - at0)) || 1;
  return wrap(want - at0) * sign;
};

/** The fall faces the blow: the head looks along +Z at the blow. */
const KO_YAW = yawFor(KO, KO_FROM, Vector3.Forward(), 0, true);
const KO_END = fightFrame(KO, KO.cycle, false, KO_YAW);
/** The share of the fall's carry along the ground kept. */
const KO_SHARE = Math.min(1, CARRY / Math.max(1e-6, Math.hypot(KO_END.hips.x, KO_END.hips.z) * RIG_LEG));
/** The getting up lies along the fall's end (the chest's up along the ground), and stands facing +Z. */
const UP_YAW_LIE = yawFor(UP, UP_FROM, Vector3.Up(), wayOf(KO_END, Vector3.Up()));
const UP_YAW_STAND = yawFor(UP, UP.cycle, Vector3.Forward(), 0, true);

const carried = (f: BodyFrame, share: number): BodyFrame => ({ ...f, hips: new Vector3(f.hips.x * share, f.hips.y, f.hips.z * share) });
const mixFrames = (a: BodyFrame, b: BodyFrame, k: number): BodyFrame => {
  const lerp = (x: readonly number[], y: readonly number[]): number[] => x.map((v, i) => v + ((y[i] ?? v) - v) * k);
  return { ...b, chest: Quaternion.Slerp(a.chest, b.chest, k), head: Quaternion.Slerp(a.head, b.head, k), hips: Vector3.Lerp(a.hips, b.hips, k), arms: lerp(a.arms, b.arms), legs: lerp(a.legs, b.legs) };
};

/** The getting up `rise` seconds in: turned from lying along the fall to standing facing +Z, the hips from the fall's end back over the root. */
const riseFrame = (rise: number): BodyFrame => {
  const t = Math.min(UP.cycle, UP_FROM + rise * UP_SPEED);
  const p = smooth((t - UP_FROM) / (UP.cycle - UP_FROM));
  const f = fightFrame(UP, t, false, UP_YAW_LIE + wrap(UP_YAW_STAND - UP_YAW_LIE) * p);
  const start = fightFrame(UP, UP_FROM, false, UP_YAW_LIE);
  const lie = carried(KO_END, KO_SHARE);
  const off = new Vector3(lie.hips.x - start.hips.x, 0, lie.hips.z - start.hips.z).scale(1 - p);
  return { ...f, hips: f.hips.add(off) };
};

/** The knockdown `e` seconds in: the frame and how much of it shows; null outside one. */
export const knockdownFrame = (e: number): { readonly frame: BodyFrame; readonly w: number } | null => {
  if (e < 0 || e >= MELEE_KNOCKDOWN) return null;
  const fall = carried(fightFrame(KO, Math.min(KO.cycle, KO_FROM + e), false, KO_YAW), KO_SHARE);
  const k = smooth((e - FALL + MIX) / MIX);
  const frame = k <= 0 ? fall : mixFrames(fall, riseFrame(Math.max(0, e - FALL + MIX)), k);
  return { frame, w: smooth(Math.min(e / FADE_IN, (MELEE_KNOCKDOWN - e) / FADE_OUT)) };
};

/** The body's sideways shift laid on last frame, taken off first (nothing else sets the body's x). */
const laidX = new WeakMap<CharacterRig, number>();

/** Seconds a figure killed or knocked out while down takes to settle from where the knockdown had it onto its back. */
const SETTLE = 0.8;
/** On its back at the fall's end: where a figure killed or knocked out while down settles. */
const LYING = carried(KO_END, KO_SHARE);
/** Killed or knocked out while down: how far into the knockdown, when, and the knockout's share last frame. */
const held = new WeakMap<CharacterRig, { readonly e: number; readonly at: number; k: number }>();

/**
 * Killed or knocked out while down (`rig.dying`, `rig.knockout`): it does not get up, it settles on
 * its back from the knockdown's pose and lies there (no death clip from standing, `poseDeathFromClip`
 * leaves it). A knockout gives way to the carry and to the getting up when woken. Null: not down.
 */
const heldFrame = (rig: CharacterRig, e: number): { readonly frame: BodyFrame; readonly w: number } | null => {
  let h = held.get(rig);
  if (!h) {
    // Killed by the very blow (still fading in): the death clip plays as from standing.
    if (e < FADE_IN || e >= MELEE_KNOCKDOWN) return null;
    held.set(rig, (h = { e, at: rig.time, k: rig.knockout }));
  }
  const frame = mixFrames(knockdownFrame(h.e)!.frame, LYING, smooth((rig.time - h.at) / SETTLE));
  if (rig.dying !== null) return { frame, w: 1 };
  // Knocked out: all of it while it slumps, then as far as it lies (woken, it rises with the knockout).
  const rising = rig.knockout >= h.k;
  h.k = rig.knockout;
  return { frame, w: (rising ? 1 : rig.knockout) * (1 - rig.carried) };
};

/** Killed while knocked down: it lies as the knockdown left it, without a death clip. */
export const diedDown = (rig: CharacterRig): boolean => rig.dying !== null && held.has(rig);

/**
 * Lays the knockdown over a rig after its other poses (the hit, a parry, the fists, a knockout), as
 * the death clips do: the torso turned about the hips, the hips carried, the head, the legs and the arms.
 */
export const poseKnockdown = (rig: CharacterRig): void => {
  const b = rig.body;
  b.position.x -= laidX.get(rig) ?? 0;
  laidX.delete(rig);
  if (rig.knockedAt === undefined) return;
  const e = rig.time - rig.knockedAt;
  const down = rig.dying !== null || rig.knockout > 0 || held.has(rig);
  const k = down ? heldFrame(rig, e) : knockdownFrame(e);
  if (!k || (held.has(rig) && rig.dying === null && rig.knockout <= 0)) {
    rig.knockedAt = undefined;
    held.delete(rig);
    return;
  }
  const { frame: f, w } = k;
  const hip = new Vector3(0, rig.legL.position.y, 0);
  const by = hip.subtract(hip.applyRotationQuaternion(f.chest)).add(f.hips.scale(RIG_LEG)).scale(w);
  turnTowards(b, f.chest, w);
  // Dead, nothing sets the body anew each frame (`animateRig` stops at the procedural fall): laid whole, as the death clips do.
  if (rig.dying !== null) b.position.copyFrom(by);
  else {
    b.position.addInPlace(by);
    laidX.set(rig, by.x);
  }
  turnTowards(rig.head, f.head, w);
  const unlean = Quaternion.Inverse(rotationOf(b));
  poseLeg(rig.legL, rig.kneeL, [...f.legs], 0, w, unlean, 1);
  poseLeg(rig.legR, rig.kneeR, [...f.legs], 12, w, unlean, 1);
  poseArm(rig.armL, rig.elbowL, rig.wristL, f.arms, 0, w);
  poseArm(rig.armR, rig.elbowR, rig.wristR, f.arms, 9, w);
};
