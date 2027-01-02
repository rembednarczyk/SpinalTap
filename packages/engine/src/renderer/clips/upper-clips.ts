import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { armsFree } from "./arms-free";
import { sampleBody } from "./body-sample";
import type { FullTurns } from "./full-clip";
import { fullArm, fullShown, layBack, layClavicle, shareOf } from "./full-pose";
import { fullClears, fullShare } from "./full-share";
import { UPPERS, gaitFull } from "./gait-uppers";
import type { LegClip } from "./leg-clip";
import { clipShare, gaitOf, legWeights, limpOf, runOf, turnTowards } from "./leg-pose";
import { armTurns, rotationOf } from "./pose-lay";
import { inLandingRoll } from "./roll-at";
import { smooth } from "../character-poses";
import { outBy } from "../arm-out";

/*
 * The torso and the free arms of a walk and a run from the very clips the legs step by (G-2110): the clip has
 * the arms and the torso fitted to each other, so they are taken together and as they are. The chest leans and turns
 * over the hips (`rig.chest`, `spine-bend.ts`), the arms swing in its frame, held out by the figure's own one turn for
 * the walk and one for the run (`upper-fit.ts`). The legs, a gun or a load in the hands, a limp and a crouch are as ever.
 */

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
/** Stopped, the body stands in its idle at once under the pose it goes over from (`cut-blow.ts`): that one's lean, 17° of some men's, is no run's, and taking it back threw the head 6 to 9 cm in a frame. The run's own goes so fast (radians a second). */
const [UNDER_WAY, SPRINT_GOES] = [0.3, 1];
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
  /** How far the body itself leans into the run (radians), as it last had it under way. */
  sprint: number;
}
const states = new WeakMap<CharacterRig, State>();
/** How far the figure's torso and free arms are the gait's clip's, 0..1. */
export const upperShown = (rig: CharacterRig): number => (rig.upper ? smooth(states.get(rig)?.w ?? 0) : 0);

const follow = (from: number, to: number, by: number): number => Math.max(from - by, Math.min(from + by, to));

/** How a gait's clip has an arm's joints turned, its shoulder laid `w` of the way with it for a figure that shows every bone (`full`), its chest turned by `chest`. */
export const gaitArm = (rig: CharacterRig, side: 0 | 1, arms: readonly number[], full: FullTurns | null, w: number, chest: Quaternion): ReturnType<typeof armTurns> => {
  const along = armTurns(arms, side * 9);
  layClavicle(rig, side, full, w, chest);
  return full ? fullArm(full, side, along) : along;
};

/** Turns an arm along the clip's, held `out` further from the body, `w` of the way. */
const layArm = (rig: CharacterRig, side: 0 | 1, arms: readonly number[], out: number, w: number, full: FullTurns | null): void => {
  const [arm, elbow, wrist] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  const t = gaitArm(rig, side, arms, full, w, rig.chest!.rotationQuaternion!);
  turnTowards(arm, Quaternion.RotationAxis(Vector3.Forward(), outBy(side, out)).multiply(t.upper), w);
  turnTowards(elbow, t.lower, w);
  turnTowards(wrist, t.hand, w);
};

/** How far the arm that draws has gone over from the gait's to the holster: wholly as the pistol changes places. The clip's arm hangs from its own shoulder, 11 cm off the hip as the hand should be on the grip. */
const draws = (rig: CharacterRig, side: 0 | 1): number => (side === 1 && fullClears(rig) && rig.aiming ? smooth(Math.min(1, rig.drawn / 0.5)) : 0);

/** A gait's bones as far as the figure shows them. */
const gaitOfRig = (rig: CharacterRig, g: ReturnType<typeof gaitFull>): ReturnType<typeof gaitFull> => g && { ...g, turns: shareOf(rig, g.turns)! };

/** How much of what a figure leans further on than its clip each bone of the back has, the pelvis to the neck: half of what `SpineBend` shares out, under 5.5° at a run. */
const LEAN_SHARE = [0, 0.17, 0.35, 0.5, 0.25];
/** The back of a gait's clip, each bone as it has it; the pelvis goes with the legs, which the body's own lean leaves alone (`upright` undoes it). */
export const layGaitBack = (rig: CharacterRig, full: ReturnType<typeof gaitFull>, lean: Quaternion, w: number, upright = Quaternion.Inverse(rotationOf(rig.body))): void => {
  const at = (bone: number, q: Quaternion): Quaternion => (bone === 0 ? upright : Quaternion.Slerp(Quaternion.Identity(), lean, LEAN_SHARE[bone]!)).multiply(full!.chest).multiplyInPlace(q);
  layBack(rig, full && full.turns, w, full ? at : undefined);
};

/** Lays them over a figure under way and free (`moving`, `clips/body-pose.ts`), after its legs, its idle and its limp. */
export const poseUpper = (rig: CharacterRig, speed: number, moving: number, dt: number): void => {
  const { upper, chest } = rig;
  if (!upper || !chest) return;
  let s = states.get(rig);
  if (!s) states.set(rig, (s = { w: 0, run: 0, chest: 0, lean: 0, sprint: 0 }));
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
  // Arms that are taken, by a gun or a blow, take the chest with them; a landing's roll has the back, upside down in the middle of it (G-2303).
  s.chest = follow(s.chest, inLandingRoll(rig) ? 0 : to, dt * (free > 0 ? LEANS : EASE));
  const w = smooth(s.w);
  s.sprint = speed >= UNDER_WAY ? Math.max(0, rig.body.rotation.x - rig.stoop) : follow(s.sprint, 0, dt * SPRINT_GOES);
  const lean = Quaternion.RotationAxis(Vector3.Right(), leanOf(rig, upper.look.stoop, leant) - SPRINT_LEAN * s.sprint);
  Quaternion.SlerpToRef(Quaternion.Identity(), lean.multiply(torso.chest), smooth(s.chest), chest.rotationQuaternion!);
  if (rig.dying !== null) return;
  const full = rig.full && fullShare(rig) !== 0 ? gaitOfRig(rig, gaitFull(legWeights(gait?.heading ?? 0, s.run, 0, rig.masculine ?? false), gait?.phase ?? 0)) : null;
  layGaitBack(rig, full, lean, smooth(s.chest));
  if (w <= 0 || f.share <= 0) return;
  const out = upper.out.walk + (upper.out.run - upper.out.walk) * s.run;
  for (const side of [0, 1] as const) layArm(rig, side, f.arms, out, upper.cane ? w * (side === 1 ? LEANT : LEANT_FREE) : w * (1 - draws(rig, side)), full?.turns ?? null);
};

/** The body under a gait's clip has been turned since from `was` (a stop goes on from the pose it was shown in, `cut-blow.ts`): the pelvis stays upright over the legs all the same, or it tipped the back by the stand's whole lean for a frame. */
export const keepPelvis = (rig: CharacterRig, was: Quaternion): void => {
  const pelvis = fullShown(rig)?.turns[0];
  const share = smooth(states.get(rig)?.chest ?? 0);
  if (!pelvis || !rig.full || share <= 0) return;
  const back = Quaternion.Inverse(rotationOf(rig.body)).multiplyInPlace(was);
  Quaternion.Slerp(Quaternion.Identity(), back, share).multiplyToRef(pelvis, pelvis);
};

/** One killed under way lets the gait's clip go: the death lays its own body and arms, and the back stayed bent and turned as it was in the last step. */
export const dropUpper = (rig: CharacterRig, dt: number): void => {
  const s = states.get(rig);
  if (!s || !rig.chest) return;
  const was = smooth(s.chest);
  [s.w, s.chest] = [follow(s.w, 0, dt * EASE), follow(s.chest, 0, dt * EASE)];
  if (was > 0) Quaternion.SlerpToRef(Quaternion.Identity(), rig.chest.rotationQuaternion!, smooth(s.chest) / was, rig.chest.rotationQuaternion!);
};
