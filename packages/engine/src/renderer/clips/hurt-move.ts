import type { CharacterRig } from "../character-rig";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, mixFrames, sampleBody } from "./body-sample";
import { gaitOf, limpOf, runOf } from "./leg-pose";
import { layPose } from "./pose-lay";

/*
 * Moving hurt (ADR-0090 point 14, G-1594): the legs limp (`leg-pose.ts`) and the torso and the head
 * go as in the same Male Injured Pack clips, bent forward and dipping with the bad leg's step in
 * time with the legs. The clips' arms flail out wide for balance; the left hand instead holds the
 * wound as in the injured idle, the right swings as ever.
 */

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** The injured walk's and run's chest and head at the legs' `phase`, ahead or back by `heading` (sideways as ahead). */
const gaitFrame = (phase: number, heading: number, speed: number): BodyFrame => {
  const c = Math.cos(heading);
  const back = Math.max(0, -c) / (Math.abs(c) + Math.abs(Math.sin(heading)) || 1);
  const run = clamp01(runOf(speed));
  const at = (clip: typeof BODY_CLIPS.walkHurtBody): BodyFrame => sampleBody(clip, phase * clip.cycle, true);
  const ahead = mixFrames(at(BODY_CLIPS.walkHurtBody), at(BODY_CLIPS.runHurtBody), run);
  return back > 1e-3 ? mixFrames(ahead, mixFrames(at(BODY_CLIPS.walkBackHurtBody), at(BODY_CLIPS.runBackHurtBody), run), back) : ahead;
};

/**
 * Lays the hurt torso, head and left arm over a figure on the move, `move` of the way (0 standing
 * .. 1 under way, eased) as far as it limps; `free` the arms' freedom (a weapon's or a guard's arm
 * keeps its pose). Returns the hips' sideways shift. Unhurt it lays nothing.
 */
export const layHurtMove = (rig: CharacterRig, move: number, speed: number, free: readonly [number, number]): number => {
  const w = move * limpOf(rig.hurt ?? 0);
  const gait = gaitOf(rig);
  if (w < 1e-3 || !gait) return 0;
  const f = gaitFrame(gait.phase, gait.heading, speed);
  const hold = sampleBody(BODY_CLIPS.idleHurt, rig.time, true);
  return layPose(rig, { ...f, arms: hold.arms }, w, [free[0], 0], false, { legs: false, hips: "height", depth: 0 });
};
