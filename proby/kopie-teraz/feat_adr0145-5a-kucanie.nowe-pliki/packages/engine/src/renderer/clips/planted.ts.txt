import type { LegClip } from "./leg-clip";

/*
 * The crouched steps to the sides (ADR-0145 stage 5a): in the rifle pack's clips a foot comes down still on its way and
 * slides on for some 9 cm, and creeps while it stands. Here a foot on the ground stays where it is; what it
 * slid it goes in the air, where nobody can tell.
 */

/** As high as this over where it stands (leg lengths) a foot is off the ground for good; under it, the nearer the more it is held. */
const OFF = 0.06;

const smooth = (v: number): number => {
  const k = Math.min(1, Math.max(0, v));
  return k * k * (3 - 2 * k);
};

/** The `clip` with each foot standing still over the ground for as long as it is down. */
export const planted = (clip: LegClip): LegClip => {
  const { frames } = clip;
  const legs = [...clip.legs];
  const at = (f: number, joint: number, axis: number): number => clip.legs[(f % frames) * 24 + joint * 3 + axis]!;
  const stride = [clip.stride.x, 0, clip.stride.z];
  for (const ankle of [2, 6]) {
    const joints = [ankle, ankle + 1];
    const high = joints.map((j) => Array.from({ length: frames }, (_, f) => at(f, j, 1) + clip.bob[f]!));
    const over = (f: number): number => Math.min(...high.map((h) => h[f % frames]! - Math.min(...h)));
    /** How much the foot is held from a frame to the next. */
    const held = Array.from({ length: frames }, (_, f) => 1 - smooth(Math.max(over(f), over(f + 1)) / OFF));
    /** How far that takes its ankle (x and z): in the clip it turns over toes that stand, but this boot is stiff on its shin and would go along. */
    const slides = Array.from({ length: frames }, (_, f) => [0, 2].map((a) => at(f + 1, ankle, a) - at(f, ankle, a) + stride[a]! / frames) as [number, number]);
    const air = held.reduce((sum, k) => sum + 1 - k, 0);
    for (const [n, axis] of [[0, 0], [1, 2]] as const) {
      const slid = held.reduce((sum, k, f) => sum + k * slides[f]![n], 0);
      const off = [0];
      for (let f = 0; f + 1 < frames; f++) off.push(off[f]! - held[f]! * slides[f]![n] + (slid * (1 - held[f]!)) / air);
      // Half way through its stand it is where the clip has it.
      const stands = off.reduce((sum, v, f) => sum + v * held[f]!, 0) / (frames - air);
      off.forEach((v, f) => joints.forEach((j) => (legs[f * 24 + j * 3 + axis]! += v - stands)));
    }
  }
  return { ...clip, legs };
};
