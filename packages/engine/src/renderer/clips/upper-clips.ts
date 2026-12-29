import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { armsFree } from "./arms-free";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { sampleBody } from "./body-sample";
import type { LegClip } from "./leg-clip";
import { LEG_CLIPS } from "./leg-clips.generated";
import { clipShare, gaitOf, legWeights, limpOf, runOf, turnTowards } from "./leg-pose";
import { armTurns } from "./pose-lay";
import { smooth } from "../character-poses";
import { outBy } from "../arm-out";

/*
 * The torso and the free arms of a walk and a run from the very clips the legs step by (G-2110): the clip has
 * the arms and the torso fitted to each other, so they are taken together and as they are. The chest leans and turns
 * over the hips (`rig.chest`, `spine-bend.ts`), the arms swing in its frame, held out by the figure's own one turn for
 * the walk and one for the run (`upper-fit.ts`). The legs, a gun or a load in the hands, a limp and a crouch are as ever.
 */

/** The torso over each gait's legs. Backwards there is none: the body goes as before. */
const UPPERS = new Map<LegClip, BodyClip>([
  [LEG_CLIPS.walk, BODY_CLIPS.walkUpper],
  [LEG_CLIPS.walkLeft, BODY_CLIPS.walkLeftUpper],
  [LEG_CLIPS.walkRight, BODY_CLIPS.walkRightUpper],
  [LEG_CLIPS.run, BODY_CLIPS.runUpper],
  [LEG_CLIPS.runLeft, BODY_CLIPS.runLeftUpper],
  [LEG_CLIPS.runRight, BODY_CLIPS.runRightUpper],
  [LEG_CLIPS.walkM, BODY_CLIPS.walkMUpper],
  [LEG_CLIPS.runM, BODY_CLIPS.runMUpper],
]);

/** An arm with a walking stick swings so much of the clip's way: any further and the stick hung over the ground. */
const LEANT = 0.4;
/** ... and the other arm of one who leans on a stick so much: all of it threw the hand as high as the waist, far ahead of a bent back. */
const LEANT_FREE = 0.7;
/** How fast the torso and the arms go over into the clips, out of them and from the walk to the run (per second): the speed is there within a frame. */
const EASE = 4;
/** ... and the chest, slower: with the lean of the body itself and a stand's on top, the head went on by 1 cm more in a frame. */
const LEANS = 1.5;
/** Past the run clip's pace the procedural body leans on into the sprint; so much of its lean the clip's own takes back. */
const SPRINT_LEAN = 0.5;
/**
 * A woman of the game's files stands with her neck behind her hips and ran straighter than the clip's own figure: her
 * chest leans so much further on in the run, less what she stoops anyway (radians).
 */
const RUN_ON = (10 * Math.PI) / 180;
/** A man of the game's files stands with his chest so far ahead of the clip's own figure, whose walk leans back: he is taken back by it (radians). */
const WALK_BACK = (3 * Math.PI) / 180;
/** The lean a figure's chest adds to the clip's, `run` of the way into the run; `stoop`: the bent back its look has. */
export const leanOf = (rig: CharacterRig, stoop: number, run: number): number => (rig.masculine ? (stoop > 0 ? 0 : -WALK_BACK * (1 - run)) : Math.max(0, RUN_ON - rig.stoop - stoop) * run);

/** The chest in the body's frame and the arms' directions in the chest's, as `BodyClip.arms`. */
export interface Upper {
  readonly chest: Quaternion;
  readonly arms: number[];
}

/** The clips' torso and arms at `phase` (0..1), mixed by the legs' weights; `share`: how much of the mix has a torso. */
export const sampleUpper = (mix: readonly (readonly [LegClip, number])[], phase: number): Upper & { readonly share: number } => {
  const chest = new Quaternion(0, 0, 0, 0);
  const arms = new Array<number>(18).fill(0);
  let share = 0;
  for (const [legs, w] of mix) {
    const clip = UPPERS.get(legs);
    if (!clip) continue;
    const f = sampleBody(clip, phase * clip.cycle, true);
    const k = f.chest.w < 0 ? -w : w;
    chest.set(chest.x + f.chest.x * k, chest.y + f.chest.y * k, chest.z + f.chest.z * k, chest.w + f.chest.w * k);
    for (let i = 0; i < 18; i++) arms[i]! += f.arms[i]! * w;
    share += w;
  }
  if (share > 0) chest.normalize();
  else chest.set(0, 0, 0, 1);
  return { chest, arms, share };
};

interface State {
  w: number;
  run: number;
  /** How far the chest is the clip's, and how far the run's. */
  chest: number;
  lean: number;
}
const states = new WeakMap<CharacterRig, State>();
/** How far the figure's torso and free arms are the gait's clip's, 0..1. */
export const upperShown = (rig: CharacterRig): number => (rig.upper ? smooth(states.get(rig)?.w ?? 0) : 0);

const follow = (from: number, to: number, by: number): number => Math.max(from - by, Math.min(from + by, to));

/** Turns an arm along the clip's, held `out` further from the body, `w` of the way. */
const layArm = (rig: CharacterRig, side: 0 | 1, arms: readonly number[], out: number, w: number): void => {
  const [arm, elbow, wrist] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  const t = armTurns(arms, side * 9);
  turnTowards(arm, Quaternion.RotationAxis(Vector3.Forward(), outBy(side, out)).multiply(t.upper), w);
  turnTowards(elbow, t.lower, w);
  turnTowards(wrist, t.hand, w);
};

/** Lays them over a figure under way and free (`moving`, `clips/body-pose.ts`), after its legs, its idle and its limp. */
export const poseUpper = (rig: CharacterRig, speed: number, moving: number, dt: number): void => {
  const { upper, chest } = rig;
  if (!upper || !chest) return;
  let s = states.get(rig);
  if (!s) states.set(rig, (s = { w: 0, run: 0, chest: 0, lean: 0 }));
  const gait = gaitOf(rig);
  s.run = follow(s.run, Math.max(0, Math.min(1, runOf(speed))), dt * EASE);
  s.lean = follow(s.lean, s.run, dt * LEANS);
  const upperAt = (run: number): ReturnType<typeof sampleUpper> => sampleUpper(legWeights(gait?.heading ?? 0, run, 0, rig.masculine ?? false), gait?.phase ?? 0);
  const f = upperAt(s.run);
  const leant = smooth(s.lean);
  const torso = leant === s.run ? f : upperAt(leant);
  const free = armsFree(rig);
  const to = clipShare(rig, speed) * Math.min(1, moving) * free * (1 - limpOf(rig.hurt ?? 0)) * f.share;
  s.w = follow(s.w, to, dt * EASE);
  // Arms that are taken, by a gun or a blow, take the chest with them.
  s.chest = follow(s.chest, to, dt * (free > 0 ? LEANS : EASE));
  const w = smooth(s.w);
  const lean = Quaternion.RotationAxis(Vector3.Right(), leanOf(rig, upper.look.stoop, leant) - SPRINT_LEAN * Math.max(0, rig.body.rotation.x - rig.stoop));
  Quaternion.SlerpToRef(Quaternion.Identity(), lean.multiply(torso.chest), smooth(s.chest), chest.rotationQuaternion!);
  if (w <= 0 || f.share <= 0 || rig.dying !== null) return;
  const out = upper.out.walk + (upper.out.run - upper.out.walk) * s.run;
  for (const side of [0, 1] as const) layArm(rig, side, f.arms, out, upper.cane ? w * (side === 1 ? LEANT : LEANT_FREE) : w);
};

/** One killed under way lets the gait's clip go: the death lays its own body and arms, and the back stayed bent and turned as it was in the last step. */
export const dropUpper = (rig: CharacterRig, dt: number): void => {
  const s = states.get(rig);
  if (!s || !rig.chest) return;
  const was = smooth(s.chest);
  [s.w, s.chest] = [follow(s.w, 0, dt * EASE), follow(s.chest, 0, dt * EASE)];
  if (was > 0) Quaternion.SlerpToRef(Quaternion.Identity(), rig.chest.rotationQuaternion!, smooth(s.chest) / was, rig.chest.rotationQuaternion!);
};
