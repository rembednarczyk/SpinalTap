import { Quaternion } from "../../babylon";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type FullTurns, blendFull, fullAt, fullTurns } from "./full-clip";
import type { LegClip } from "./leg-clip";
import { LEG_CLIPS } from "./leg-clips.generated";

/** The torso over each gait's legs. Backwards there is none: the body goes as before. */
export const UPPERS: ReadonlyMap<LegClip, BodyClip> = new Map<LegClip, BodyClip>([
  [LEG_CLIPS.walk, BODY_CLIPS.walkUpper],
  [LEG_CLIPS.walkLeft, BODY_CLIPS.walkLeftUpper],
  [LEG_CLIPS.walkRight, BODY_CLIPS.walkRightUpper],
  [LEG_CLIPS.run, BODY_CLIPS.runUpper],
  [LEG_CLIPS.runLeft, BODY_CLIPS.runLeftUpper],
  [LEG_CLIPS.runRight, BODY_CLIPS.runRightUpper],
  [LEG_CLIPS.walkM, BODY_CLIPS.walkMUpper],
  [LEG_CLIPS.runM, BODY_CLIPS.runMUpper],
]);

/** Every bone of a gait at `phase` (0..1), its clips mixed by the legs' weights, and the chest they are told against (`sampleUpper`); null: none of them has any. */
export const gaitFull = (mix: readonly (readonly [LegClip, number])[], phase: number): { readonly turns: FullTurns; readonly chest: Quaternion } | null => {
  const chest = new Quaternion(0, 0, 0, 0);
  const p = ((phase % 1) + 1) % 1;
  const at = blendFull(
    mix.map(([legs, w]) => {
      const clip = UPPERS.get(legs);
      if (!clip) return [undefined, w];
      const [x, n] = [p * clip.frames, clip.frames];
      const [f0, f1] = [Math.floor(x) % n, (Math.floor(x) + 1) % n];
      const k = x - Math.floor(x);
      const c = Quaternion.Slerp(Quaternion.FromArray(clip.chest, f0 * 4), Quaternion.FromArray(clip.chest, f1 * 4), k).scaleInPlace(w);
      chest.addInPlace(c.w < 0 ? c.scaleInPlace(-1) : c);
      return [fullAt(clip, f0, f1, k), w];
    }),
  );
  const turns = at ? fullTurns(at) : null;
  return turns && { turns, chest: chest.normalize() };
};
