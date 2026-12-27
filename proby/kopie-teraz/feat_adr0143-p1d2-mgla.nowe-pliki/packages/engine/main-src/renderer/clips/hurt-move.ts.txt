import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { AIM_RISE } from "../character-poses";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, mixFrames, sampleBody } from "./body-sample";
import { gaitOf, limpOf, runOf } from "./leg-pose";
import { layPose, rotationOf } from "./pose-lay";

/*
 * Moving hurt (ADR-0090 point 14, G-1594): the legs limp (`leg-pose.ts`) and the torso and the head
 * go as in the same Male Injured Pack clips, bent forward and dipping with the bad leg's step in
 * time with the legs. The clips' arms flail out wide for balance; the left hand instead holds the
 * wound as in the injured idle, the right swings as ever. The legs stay where the leg clips put
 * them: the body (the whole figure's node) only bends about the hips, its twist goes to the head,
 * and the thighs turn back by as much as it bends (twisted, it would swing the hips aside, G-1594).
 */

/** Sets `node`'s rotation, whether it turns by a quaternion or by angles. */
const setRotation = (node: CharacterRig["legL"], q: Quaternion): void => {
  if (node.rotationQuaternion) node.rotationQuaternion.copyFrom(q);
  else node.rotation.copyFrom(q.toEulerAngles());
};

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/**
 * The share of the injured clips' forward lean the torso takes on the move: the user's decision of
 * 18.12 (G-1594) halved it, at 30% of health the whole clip bent her 38° on average and 55° mid-step.
 * Only the lean forward or back is scaled; the dip aside with the bad leg's step stays the clip's.
 * Aiming, none of it (`straightOf`).
 */
export const HURT_MOVE_LEAN = 0.5;

/**
 * How far a gun is raised to aim (0..1, eased): aiming, the hurt torso leans no more than the
 * unhurt one, or the arms, which aim before the clips are laid, would hold the gun 20° and more
 * below the target (G-1594, G-1608). The rest of the hurt pose stays.
 */
const aimShare = (rig: CharacterRig): number => {
  if (!rig.aiming || rig.melee) return 0;
  const a = clamp01(rig.aim);
  return clamp01(rig.drawn) * a * a * (3 - 2 * a);
};

const straight = new WeakMap<CharacterRig, number>();

/**
 * Moves how far the hurt torso straightens towards `aimShare` by `AIM_RISE` a second at most, up
 * and down; once a frame, before the clips are laid. An NPC in a fight raises the gun in one frame
 * (`aim` 0 to 1), and straightened at once the torso turned 21° in it (G-1594). A shot's aim rising
 * at `AIM_RISE` eases `aimShare` by less than that (12.4 a second at most), so the player's
 * straightens with the gun, as it was (the user's decision of 18.12); and so does lowering it.
 */
export const easeStraighten = (rig: CharacterRig, dt: number): void => {
  const to = aimShare(rig);
  const was = straight.get(rig) ?? to;
  straight.set(rig, was + Math.sign(to - was) * Math.min(Math.abs(to - was), dt * AIM_RISE));
};

/** How far the hurt torso straightens over the gun now (0..1, `easeStraighten`). */
export const straightOf = (rig: CharacterRig): number => straight.get(rig) ?? aimShare(rig);

/** The bend about the hips that tilts the body's up as `chest` does (its twist left out), its lean forward `keep` of the clip's. */
export const bendOf = (chest: Quaternion, keep: number): Quaternion => {
  const up = Vector3.Up().applyRotationQuaternion(chest);
  const lean = -Math.atan2(up.z, up.y) * (1 - keep);
  const bent = up.applyRotationQuaternion(Quaternion.RotationAxis(Vector3.Right(), lean)).normalize();
  const q = new Quaternion();
  Quaternion.FromUnitVectorsToRef(Vector3.Up(), bent, q);
  return q;
};

/**
 * `q` with `share` of its lean forward or back taken off, the lean as seen past `frame` (its twist
 * and its tilt aside kept): a long gun's blade turns the body, and the head's tilt aside then
 * read as a lean in the body's own frame (G-1594).
 */
const leanLess = (q: Quaternion, share: number, frame: Quaternion): Quaternion => {
  if (share <= 0) return q;
  const seen = frame.multiply(q).multiply(Quaternion.Inverse(frame));
  const up = Vector3.Up().applyRotationQuaternion(seen);
  const less = Quaternion.RotationAxis(Vector3.Right(), -Math.atan2(up.z, up.y) * share).multiply(seen);
  return Quaternion.Inverse(frame).multiply(less).multiply(frame);
};

/** The injured walk's and run's chest and head at the legs' `phase`, ahead or back by `heading` (sideways as ahead). */
const gaitFrame = (phase: number, heading: number, speed: number): BodyFrame => {
  const c = Math.cos(heading);
  const back = Math.max(0, -c) / (Math.abs(c) + Math.abs(Math.sin(heading)) || 1);
  const run = clamp01(runOf(speed));
  const at = (clip: BodyClip): BodyFrame => sampleBody(clip, phase * clip.cycle, true);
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
  const full = new Quaternion();
  Quaternion.FromUnitVectorsToRef(Vector3.Up(), Vector3.Up().applyRotationQuaternion(f.chest).normalize(), full);
  const k = straightOf(rig);
  const bend = bendOf(f.chest, HURT_MOVE_LEAN * (1 - k));
  // The head keeps the clip's twist, from the halved bend it then leans as much less as the torso.
  // Aiming, its lean back over the bent chest goes as the bend does, or it looks up over the gun.
  const before = rotationOf(rig.body).clone();
  const head = leanLess(Quaternion.Inverse(full).multiply(f.chest).multiply(f.head), k, before);
  const thighs = [rig.legL, rig.legR].map((t) => rotationOf(t).clone());
  const x = layPose(rig, { ...f, chest: bend, head, arms: hold.arms, fingers: hold.fingers }, w, [free[0], 0], false, { legs: false, hips: "height", depth: 0 });
  const back = Quaternion.Inverse(rotationOf(rig.body)).multiply(before);
  [rig.legL, rig.legR].forEach((t, i) => setRotation(t, back.multiply(thighs[i]!)));
  return x;
};
