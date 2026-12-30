import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { mixFingers } from "../finger-pose";
import type { BodyClip } from "./body-clip";
import type { BodyFrame } from "./body-sample";
import { solesOf } from "../soles";
import { fightFrame } from "./fist-clips";
import { mixFull } from "./full-clip";
import { fullOf, layBack } from "./full-pose";
import { RIG_LEG, turnTowards } from "./leg-pose";
import { layLegs, poseArms, rotationOf } from "./pose-lay";

/*
 * Laying a whole-body clip over a rig (ADR-0125 etap 3b and 3c: the knockdown, the takedown and the
 * getting up): the torso turned about the hips, the hips carried, the head, the legs and the arms;
 * and turning a clip about the vertical so that it faces or lies the way the game wants.
 */

export const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
/** `w` of a pose on a figure whose knockout went from `was` to `now`: it goes with it, all of it once that is whole and none once that is gone, from however much there was (G-2237). */
export const withKnockout = (w: number, was: number, now: number): number => {
  if (now < was) return (w * now) / was;
  return now >= 1 ? 1 : w + ((1 - w) * (now - was)) / (1 - was);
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
  return { ...b, chest: Quaternion.Slerp(a.chest, b.chest, k), head: Quaternion.Slerp(a.head, b.head, k), hips: Vector3.Lerp(a.hips, b.hips, k), arms: lerp(a.arms, b.arms), legs: lerp(a.legs, b.legs), fingers: mixFingers(a.fingers, b.fingers, k), full: mixFull(a.full, b.full, k) };
};

/** The hips over the ground (m) of the build the clips are made for (`body-clip.ts`: legs of `RIG_LEG`), standing, and of any build lying: a body is as thick on short legs as on long ones. */
const [CLIP_STAND, LYING_HIPS] = [0.92, 0.11];
/** The hips' height a clip's `y` (leg lengths under standing) gives a build that stands `stand` high: as far down for its legs, and lying on the ground, not in it (G-2155). */
export const hipsOver = (y: number, stand: number): number => LYING_HIPS + ((CLIP_STAND + y * RIG_LEG - LYING_HIPS) * (stand - LYING_HIPS)) / (CLIP_STAND - LYING_HIPS);
/** Metres of one leg length of the clip on a build that stands `stand` high. */
export const legOf = (stand: number): number => (RIG_LEG * stand) / CLIP_STAND;

/** Where a frame puts the body node: the torso turned about the hips, the hips where the clip has them, as high as the dressed model's own are (its legs may be a third longer than the rig's, G-2211). */
export const bodyAt = (rig: CharacterRig, f: BodyFrame): Vector3 => {
  const stand = rig.legL.position.y;
  const leg = legOf(stand);
  const by = new Vector3(0, stand, 0).applyRotationQuaternion(f.chest).scaleInPlace(-1);
  by.addInPlaceFromFloats(f.hips.x * leg, 0, f.hips.z * leg);
  const own = solesOf(rig).feet[0].hip.y;
  by.y = hipsOver(f.hips.y, own) - new Vector3(0, own, 0).applyRotationQuaternion(f.chest).y;
  return by;
};

/**
 * How the body node is placed: `set` whole (the dead, posed by nothing else), `mix` from wherever
 * the poses under it left it (a knockdown's, a knockout's).
 */
export type LayMode = "set" | "mix";

/** Lays `f` over the rig, `w` of the way; returns how far the body node moved sideways (x), for the caller to take off next frame. */
export const layFrame = (rig: CharacterRig, f: BodyFrame, w: number, mode: LayMode): number => {
  const b = rig.body;
  const by = bodyAt(rig, f);
  const x0 = b.position.x;
  turnTowards(b, f.chest, w);
  if (mode === "set") b.position.copyFrom(by.scale(w));
  else b.position.addInPlace(by.subtract(b.position).scale(w));
  turnTowards(rig.head, f.head, w);
  const unlean = Quaternion.Inverse(rotationOf(b));
  layBack(rig, fullOf(rig, f), w);
  layLegs(rig, f, w, unlean);
  poseArms(rig, f, w, w);
  return b.position.x - x0;
};

/** The body's sideways shift the frames of `layOver` laid on last frame (nothing else sets the body's x). */
const laidX = new WeakMap<CharacterRig, number>();

/** Takes last frame's sideways shift off the body: call before the knockout's pose, which gives the body its own place (off after it, the shift went twice, G-2236). */
export const unlay = (rig: CharacterRig): void => {
  rig.body.position.x -= laidX.get(rig) ?? 0;
  laidX.delete(rig);
};

/** Lays a frame over the poses under it (a knockout's, the stance), `w` of the way. */
export const layOver = (rig: CharacterRig, f: BodyFrame, w: number): void => {
  if (w <= 0) return;
  laidX.set(rig, (laidX.get(rig) ?? 0) + layFrame(rig, f, w, "mix"));
};
