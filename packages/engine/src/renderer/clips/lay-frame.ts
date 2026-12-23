import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { mixFingers } from "../finger-pose";
import type { BodyClip } from "./body-clip";
import type { BodyFrame } from "./body-sample";
import { fightFrame } from "./fist-clips";
import { RIG_LEG, poseLeg, turnTowards } from "./leg-pose";
import { poseArms, rotationOf } from "./pose-lay";

/*
 * Laying a whole-body clip over a rig (ADR-0125 etap 3b and 3c: the knockdown, the takedown and the
 * getting up): the torso turned about the hips, the hips carried, the head, the legs and the arms;
 * and turning a clip about the vertical so that it faces or lies the way the game wants.
 */

export const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/** The way along the ground (radians from +Z towards +X) a frame's `axis` of the chest (or of the head with it) points. */
export const wayOf = (f: BodyFrame, axis: Vector3, head = false): number => {
  const d = axis.applyRotationQuaternion(head ? f.chest.multiply(f.head) : f.chest);
  return Math.atan2(d.x, d.z);
};

/** The yaw turning `clip` at `t` so that `axis` points `want` along the ground (`fightFrame` turns by -yaw). */
export const yawFor = (clip: BodyClip, t: number, axis: Vector3, want: number, head = false): number => {
  const at0 = wayOf(fightFrame(clip, t, false, 0), axis.clone(), head);
  const at1 = wayOf(fightFrame(clip, t, false, 0.1), axis.clone(), head);
  const sign = Math.sign(wrap(at1 - at0)) || 1;
  return wrap(want - at0) * sign;
};

/** Two frames mixed: `k` of the way from `a` to `b` (the torso and the head slerped). */
export const mixFrames = (a: BodyFrame, b: BodyFrame, k: number): BodyFrame => {
  const lerp = (x: readonly number[], y: readonly number[]): number[] => x.map((v, i) => v + ((y[i] ?? v) - v) * k);
  return { ...b, chest: Quaternion.Slerp(a.chest, b.chest, k), head: Quaternion.Slerp(a.head, b.head, k), hips: Vector3.Lerp(a.hips, b.hips, k), arms: lerp(a.arms, b.arms), legs: lerp(a.legs, b.legs), fingers: mixFingers(a.fingers, b.fingers, k) };
};

/** Where a frame puts the body node: the torso turned about the hips, the hips where the clip has them. */
export const bodyAt = (rig: CharacterRig, f: BodyFrame): Vector3 => {
  const hip = new Vector3(0, rig.legL.position.y, 0);
  return hip.subtract(hip.applyRotationQuaternion(f.chest)).add(f.hips.scale(RIG_LEG));
};

/**
 * How the body node is placed: `add` over a standing pose (the knockdown), `set` whole (the dead,
 * posed by nothing else), `mix` from wherever the poses under it left it (a knockout's).
 */
export type LayMode = "add" | "set" | "mix";

/** Lays `f` over the rig, `w` of the way; returns how far the body node moved sideways (x), for the caller to take off next frame. */
export const layFrame = (rig: CharacterRig, f: BodyFrame, w: number, mode: LayMode): number => {
  const b = rig.body;
  const by = bodyAt(rig, f);
  const x0 = b.position.x;
  turnTowards(b, f.chest, w);
  if (mode === "set") b.position.copyFrom(by.scale(w));
  else if (mode === "add") b.position.addInPlace(by.scale(w));
  else b.position.addInPlace(by.subtract(b.position).scale(w));
  turnTowards(rig.head, f.head, w);
  const unlean = Quaternion.Inverse(rotationOf(b));
  poseLeg(rig.legL, rig.kneeL, [...f.legs], 0, w, unlean, 1);
  poseLeg(rig.legR, rig.kneeR, [...f.legs], 12, w, unlean, 1);
  poseArms(rig, f, w, w);
  return b.position.x - x0;
};
