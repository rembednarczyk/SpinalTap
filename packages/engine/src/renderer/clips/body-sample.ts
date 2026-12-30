import { Quaternion, Vector3 } from "../../babylon";
import { mixFingers } from "../finger-pose";
import type { BodyClip } from "./body-clip";
import { sampleFingers } from "./finger-sample";
import { BOTH_HANDS } from "./finger-table";
import { type FullAt, fullAt, mixFull } from "./full-clip";

/** A body clip at one moment (ADR-0090 stage 2), mixed between its two nearest frames. */
export interface BodyFrame {
  readonly hips: Vector3;
  readonly chest: Quaternion;
  readonly head: Quaternion;
  readonly arms: readonly number[];
  readonly legs: readonly number[];
  /** How far the gun has gone back along its barrel, in leg lengths (0 for a clip without it). */
  readonly gun: number;
  /** The handle in the right fist, a unit direction in the chest's frame (clips with a weapon, `BodyClip.grip`). */
  readonly grip?: readonly number[];
  /** Both hands' fingers, 0 straight .. 1 a fist (`finger-table.ts`); absent for a clip without them: at ease. */
  readonly fingers?: readonly number[] | undefined;
  /** Every bone of the moment, for a figure that shows them (`CharacterRig.full`). */
  readonly full?: FullAt | undefined;
}

const mixRows = (a: readonly number[], f0: number, f1: number, k: number, width: number): number[] => {
  const out = new Array<number>(width);
  for (let i = 0; i < width; i++) out[i] = a[f0 * width + i]! * (1 - k) + a[f1 * width + i]! * k;
  return out;
};
const quatAt = (a: readonly number[], f: number): Quaternion => new Quaternion(a[f * 4]!, a[f * 4 + 1]!, a[f * 4 + 2]!, a[f * 4 + 3]!);

/** The clip at `t` seconds: looped, or held at its last frame. */
export const sampleBody = (clip: BodyClip, t: number, loop: boolean): BodyFrame => {
  const n = clip.frames;
  let x = (t / clip.cycle) * n;
  x = loop ? ((x % n) + n) % n : Math.max(0, Math.min(n - 1, x));
  const f0 = Math.floor(x);
  const f1 = loop ? (f0 + 1) % n : Math.min(n - 1, f0 + 1);
  const k = x - f0;
  const [hx, hy, hz] = mixRows(clip.hips, f0, f1, k, 3) as [number, number, number];
  return {
    hips: new Vector3(hx, hy, hz),
    chest: Quaternion.Slerp(quatAt(clip.chest, f0), quatAt(clip.chest, f1), k),
    head: Quaternion.Slerp(quatAt(clip.head, f0), quatAt(clip.head, f1), k),
    arms: clip.arms.length ? mixRows(clip.arms, f0, f1, k, 18) : [],
    legs: clip.legs.length ? mixRows(clip.legs, f0, f1, k, 24) : [],
    gun: clip.gun.length ? mixRows(clip.gun, f0, f1, k, 1)[0]! : 0,
    ...(clip.grip ? { grip: mixRows(clip.grip, f0, f1, k, 3) } : {}),
    fingers: sampleFingers(clip.arms, n, x),
    full: fullAt(clip, f0, f1, k),
  };
};

/** Two frames mixed: `k` of the way from `a` to `b`. */
export const mixFrames = (a: BodyFrame, b: BodyFrame, k: number): BodyFrame => ({
  hips: Vector3.Lerp(a.hips, b.hips, k),
  chest: Quaternion.Slerp(a.chest, b.chest, k),
  head: Quaternion.Slerp(a.head, b.head, k),
  arms: a.arms.map((v, i) => v + (b.arms[i]! - v) * k),
  legs: a.legs.map((v, i) => v + (b.legs[i]! - v) * k),
  gun: a.gun + (b.gun - a.gun) * k,
  fingers: mixFingers(a.fingers, b.fingers, k),
  full: mixFull(a.full, b.full, k),
});

/** Every 3-vector of a limb's rows with its x turned over: `a`'s block of `width` numbers at `from`. */
const mirrorRows = (a: readonly number[], from: number, width: number): number[] => a.slice(from, from + width).map((v, i) => (i % 3 === 0 ? -v : v));

/**
 * The frame mirrored across the body's own middle plane (x to -x): the other side's clip, the left
 * limbs' rows swapped with the right's (arms 9 numbers each, legs 12), the turns of the chest and the
 * head turned over the plane (a quaternion's y and z negated). A patrol car's crew getting in and out
 * by the right door with her clips of the driver's left (ADR-0116 stage 5b2).
 */
export const mirrorFrame = (f: BodyFrame): BodyFrame => {
  const half = (a: readonly number[], width: number): number[] => (a.length ? [...mirrorRows(a, width, width), ...mirrorRows(a, 0, width)] : []);
  return {
    hips: new Vector3(-f.hips.x, f.hips.y, f.hips.z),
    chest: new Quaternion(f.chest.x, -f.chest.y, -f.chest.z, f.chest.w),
    head: new Quaternion(f.head.x, -f.head.y, -f.head.z, f.head.w),
    arms: half(f.arms, 9),
    legs: half(f.legs, 12),
    gun: f.gun,
    fingers: f.fingers && [...f.fingers.slice(BOTH_HANDS / 2), ...f.fingers.slice(0, BOTH_HANDS / 2)],
  };
};
