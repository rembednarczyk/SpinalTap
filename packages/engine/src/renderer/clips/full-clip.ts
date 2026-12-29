import { Quaternion } from "../../babylon";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { FULL_CLIPS } from "./full-clips.generated";

/*
 * Every bone's turn of a clip (G-2252, `?ruch=pelny`). A body clip keeps where the limbs point; how far a hand, a forearm or
 * a thigh is turned about itself, and what the shoulders, the back, the feet and the toes do, is here, as
 * `tools/animations/src/full.ts` makes it. For a clip that has it, a figure with `rig.full` takes its turns from this table.
 */

export interface FullClip {
  readonly frames: number;
  /** Per frame the turns of `FULL_BONES` in the chest's frame (`BodyClip.chest`), four bytes each, base64. */
  readonly turns: string;
  /** Per frame how high the left and the right foot's lowest points are over the ground, in thousandths of a leg. */
  readonly low: readonly number[];
  /** Per frame how much of the weight the left and the right hand carry on the ground (0..100). */
  readonly holds?: readonly number[];
}

/** The table's order (`FULL_NODES` of the importer). Limbs are told from hanging straight down, the rest from the bind pose. */
export const FULL_BONES = [
  "pelvis", "spine", "chest", "upperChest", "neck", "head",
  "clavicleL", "upperL", "foreL", "handL", "clavicleR", "upperR", "foreR", "handR",
  "thighL", "shinL", "footL", "toesL", "thighR", "shinR", "footR", "toesR",
] as const;
export type FullBone = (typeof FULL_BONES)[number];
export const BONE = Object.fromEntries(FULL_BONES.map((b, i) => [b, i])) as Readonly<Record<FullBone, number>>;

interface Read {
  readonly clip: FullClip;
  /** x y z w of each bone of each frame. */
  readonly turns: Float32Array;
}
const FULL = new Map<BodyClip, FullClip>(Object.entries(FULL_CLIPS).map(([name, clip]) => [BODY_CLIPS[name as keyof typeof FULL_CLIPS] as BodyClip, clip]));
const read = new Map<FullClip, Read>();

const unpack = (clip: FullClip): Read => {
  const text = atob(clip.turns);
  const turns = new Float32Array(text.length);
  const v = [0, 0, 0, 0];
  for (let i = 0; i < text.length; i += 4) {
    let bits = (text.charCodeAt(i) | (text.charCodeAt(i + 1) << 8) | (text.charCodeAt(i + 2) << 16) | (text.charCodeAt(i + 3) << 24)) >>> 0;
    const big = bits >>> 30;
    let rest = 1;
    for (let c = 3; c >= 0; c--) {
      if (c === big) continue;
      v[c] = ((bits & 1023) / 511.5 - 1) / Math.SQRT2;
      rest -= v[c]! ** 2;
      bits >>>= 10;
    }
    v[big] = Math.sqrt(Math.max(0, rest));
    turns.set(v, i);
  }
  return { clip, turns };
};

/** A moment of a clip that has every bone, or two frames mixed (`mixFrames`): read only when a figure is laid by it. */
export type FullAt = { readonly clip: FullClip; readonly f0: number; readonly f1: number; readonly k: number } | { readonly a: FullAt | undefined; readonly b: FullAt | undefined; readonly k: number };

export const fullAt = (clip: BodyClip, f0: number, f1: number, k: number): FullAt | undefined => {
  const full = FULL.get(clip);
  return full && { clip: full, f0, f1, k };
};
export const mixFull = (a: FullAt | undefined, b: FullAt | undefined, k: number): FullAt | undefined => (a || b ? { a, b, k } : undefined);

/** Every bone at one moment. */
export interface FullTurns {
  /** `FULL_BONES`, in the chest's frame. */
  readonly turns: readonly Quaternion[];
  /** How much of the frame it is (0..1): the rest is of a clip without. */
  readonly share: number;
  /** The feet's lowest points over the ground, in leg lengths; the hands' shares of the weight (0..1). */
  readonly low: readonly [number, number];
  readonly holds: readonly [number, number];
}

export const fullTurns = (at: FullAt): FullTurns | null => {
  if (!("clip" in at)) {
    const [a, b] = [at.a && fullTurns(at.a), at.b && fullTurns(at.b)];
    const [wa, wb] = [(a?.share ?? 0) * (1 - at.k), (b?.share ?? 0) * at.k];
    if (wa + wb < 1e-4) return null;
    const one = a ?? b!;
    const other = b ?? a!;
    const k = wb / (wa + wb);
    const mix = (x: readonly [number, number], y: readonly [number, number]): [number, number] => [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k];
    // A hand carries as much as the frame has it: under one that does not, less.
    const holds = mix(one.holds, other.holds).map((v) => v * (wa + wb)) as [number, number];
    return { turns: one.turns.map((q, i) => Quaternion.Slerp(q, other.turns[i]!, k)), share: wa + wb, low: mix(one.low, other.low), holds };
  }
  const { clip, f0, f1, k } = at;
  let r = read.get(clip);
  if (!r) read.set(clip, (r = unpack(clip)));
  const { turns } = r;
  const quat = (f: number, b: number): Quaternion => Quaternion.FromArray(turns, (f * FULL_BONES.length + b) * 4);
  const pair = (a: readonly number[] | undefined, one: number): [number, number] => {
    const of = (i: number): number => (a ? (a[f0 * 2 + i]! * (1 - k) + a[f1 * 2 + i]! * k) / one : 0);
    return [of(0), of(1)];
  };
  return { turns: FULL_BONES.map((_, b) => Quaternion.Slerp(quat(f0, b), quat(f1, b), k)), share: 1, low: pair(clip.low, 1000), holds: pair(clip.holds, 100) };
};

/** Several moments by their weights (a walk going over into a run); `share` is what the ones that have every bone make up. */
export const blendFull = (parts: readonly (readonly [FullAt | undefined, number])[]): FullAt | undefined => {
  let [sum, out]: [number, FullAt | undefined] = [0, undefined];
  for (const [at, w] of parts) {
    if (w <= 0) continue;
    sum += w;
    out = sum === w ? at : mixFull(out, at, w / sum);
  }
  return out;
};
