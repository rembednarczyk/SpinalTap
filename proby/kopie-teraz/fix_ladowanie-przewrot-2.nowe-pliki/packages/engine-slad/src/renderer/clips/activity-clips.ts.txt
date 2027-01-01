import type { ActivityId } from "@seki/core";
import { Quaternion, Vector3 } from "../../babylon";
import { armLean } from "../arm-room";
import { holdCrate } from "../carried-load";
import type { CharacterRig } from "../character-rig";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, mixFrames, sampleBody } from "./body-sample";
import { turnTowards } from "./leg-pose";
import { figureSeed, layPose, poseArms, rotationOf } from "./pose-lay";

/*
 * The passers-by's activities from Mixamo clips (ADR-0090; the user's clips of 18.11). Over the
 * procedural activity pose (ADR-0040) a clip lays the whole figure: a smoker draws on the
 * cigarette in the right hand, shifts and looks about; someone on the phone holds it to the right
 * ear and talks, types on it with both thumbs or paces restlessly as it talks (a third each;
 * “Talking Phone Pacing”, its 9.3 s from 31.9 s that close a loop, on the spot: the clip walks a
 * metre ahead and back, which at a spot 0.55 m off a wall or in a queue went into the wall or the
 * next one, so its hips keep only their height and its feet step on the spot under them); at a terminal the hands work a
 * screen; in a talk the hands and the head go through gestures one after another, each figure in
 * its own order (and the market's seller and shopper theirs, ADR-0128 stage 3); leaning, it stands at ease; drinking, it sways drunk while the procedural arm
 * lifts the can. The procedural poses of these put the hands up by the
 * head on the imported models (G-731: the phone's free hand, the lean's both). Each figure at its own point of its clip. The props stay in the hands they were
 * in, so they go where the clip's hands go.
 */

/** The clips an activity can show; a figure keeps its one. */
const CLIPS: Partial<Readonly<Record<ActivityId, readonly BodyClip[]>>> = {
  smoke: [BODY_CLIPS.smoke],
  phone: [BODY_CLIPS.phoneTalk, BODY_CLIPS.phoneText, BODY_CLIPS.phonePace],
  terminal: [BODY_CLIPS.tablet],
  // No lean against a wall in the packs: standing at ease with the weight shifting. The procedural
  // lean bent the arms up by the head on the models, as if the hands were up (G-731).
  lean: [BODY_CLIPS.idleShift],
};

const chosen = (clips: readonly BodyClip[], seed: number): BodyClip => clips[Math.floor(seed * clips.length)]!;

/** A talk's gestures, played one after another in the figure's own order. */
const GESTURES: readonly BodyClip[] = [
  BODY_CLIPS.talkHappy,
  BODY_CLIPS.talkAck,
  BODY_CLIPS.talkCocky,
  BODY_CLIPS.talkNod,
  BODY_CLIPS.talkShake,
  BODY_CLIPS.talkDismiss,
  BODY_CLIPS.talkLook,
  BODY_CLIPS.talkAngry,
  BODY_CLIPS.talkAnnoyed,
  BODY_CLIPS.talkSarcastic,
  BODY_CLIPS.talkSigh,
  BODY_CLIPS.talkNo,
  BODY_CLIPS.talkHardNod,
  BODY_CLIPS.talkLongNod,
];
/** A seller's gestures at the stall (ADR-0128 stage 3): inviting, agreeing, a shift of the weight between. */
const SELL: readonly BodyClip[] = [
  BODY_CLIPS.talkHappy,
  BODY_CLIPS.idleShift,
  BODY_CLIPS.talkAck,
  BODY_CLIPS.talkNod,
  BODY_CLIPS.idleShift,
  BODY_CLIPS.talkHardNod,
  BODY_CLIPS.talkCocky,
];
/** A shopper's at the stall: looking the goods over, weighing them up, unsure. */
const BROWSE: readonly BodyClip[] = [BODY_CLIPS.idleShift, BODY_CLIPS.talkLook, BODY_CLIPS.talkShake, BODY_CLIPS.idleShift, BODY_CLIPS.talkLongNod, BODY_CLIPS.talkNo];
/** The activities played as a run of gestures. */
const RUNS: Partial<Readonly<Record<ActivityId, readonly BodyClip[]>>> = { talk: GESTURES, sell: SELL, browse: BROWSE };
/** A drinker sways as the Male Drunk pack's idles do; its arms keep the procedural pose, which lifts the can. */
const DRUNK: readonly BodyClip[] = [BODY_CLIPS.drunkIdle, BODY_CLIPS.drunkIdle2];
/** How far of their reach from the hips the pacing's legs keep ahead, back and across: they step on the spot. */
const PACE_STEP = 0.3;
/** Seconds one gesture eases into the next. */
const GESTURE_EASE = 0.3;


/** The figure's order of the gestures: a turn of the list by its seed, every other one backwards. */
const gestureOrder = (list: readonly BodyClip[], seed: number): BodyClip[] => {
  const n = list.length;
  const start = Math.floor(seed * n);
  const back = Math.floor(seed * 2 * n) % 2 === 1;
  return Array.from({ length: n }, (_, i) => list[(start + (back ? n - i : i)) % n]!);
};

/** A run of gestures at `t` seconds: the gesture it is in, eased from the end of the one before. */
const gestureFrame = (list: readonly BodyClip[], seed: number, t: number): BodyFrame => {
  const order = gestureOrder(list, seed);
  const total = order.reduce((a, c) => a + c.cycle, 0);
  let at = (((t + seed * total) % total) + total) % total;
  let i = 0;
  while (at >= order[i]!.cycle) at -= order[i++]!.cycle;
  const now = sampleBody(order[i]!, at, false);
  if (at >= GESTURE_EASE) return now;
  const before = order[(i + order.length - 1) % order.length]!;
  const k = at / GESTURE_EASE;
  return mixFrames(sampleBody(before, before.cycle, false), now, k * k * (3 - 2 * k));
};

/**
 * The smoking clip was cut into a loop where the left hand drops from the hip within three frames, 10 cm in a frame of
 * the game: the end eases over so many seconds into where the hand has come down, so many into the clip.
 */
const SMOKE_SEAM = { over: 0.8, to: 0.4 } as const;
const smokeFrame = (t: number): BodyFrame => {
  const clip = BODY_CLIPS.smoke;
  const at = ((t % clip.cycle) + clip.cycle) % clip.cycle;
  const down = Math.max(at, SMOKE_SEAM.to);
  const k = (at - clip.cycle) / SMOKE_SEAM.over + 1;
  return k > 0 ? mixFrames(sampleBody(clip, at, false), sampleBody(clip, SMOKE_SEAM.to, false), k * k * (3 - 2 * k)) : sampleBody(clip, down, false);
};

/** Whether the clip a figure has on the phone types on it before the eyes; the others hold it at the ear. */
export const typesOnPhone = (rig: CharacterRig): boolean => chosen(CLIPS.phone!, figureSeed(rig)) === BODY_CLIPS.phoneText;

/** The frame of `activity` for this figure at `t` seconds into it, or null when it has no clip. */
export const activityFrame = (rig: CharacterRig, activity: ActivityId, t: number): BodyFrame | null => {
  const seed = figureSeed(rig);
  const run = RUNS[activity];
  if (run) return gestureFrame(run, seed, t);
  if (activity === "drink") {
    const clip = DRUNK[Math.floor(seed * DRUNK.length)]!;
    return sampleBody(clip, t + seed * clip.cycle, true);
  }
  const choices = CLIPS[activity];
  if (!choices) return null;
  const clip = chosen(choices, seed);
  if (clip === BODY_CLIPS.smoke) return smokeFrame(t + seed * clip.cycle);
  const f = sampleBody(clip, t + seed * clip.cycle, true);
  if (clip !== BODY_CLIPS.phonePace) return f;
  // On the spot: the hips stay over it and the feet step under them, not sliding where the clip walked.
  return { ...f, hips: new Vector3(0, f.hips.y, 0), legs: f.legs.map((v, i) => (i % 3 === 1 ? v : v * PACE_STEP)) };
};

/**
 * Lays the clip of the activity the figure does over its procedural pose, `w` of the way (the
 * activity's own blend weight), its arms `armsW`. Call after the activity pose. The hips do not shift sideways: the
 * body's x is the idle's to keep (`body-pose.ts`).
 */
export const layActivityClip = (rig: CharacterRig, activity: ActivityId | null, t: number, w: number, armsW = w): void => {
  if (activity === null || Math.max(w, armsW) <= 1e-3 || rig.dying !== null) return;
  const f = activityFrame(rig, activity, t);
  if (!f) return;
  // Drinking, the procedural arm lifts the can; the clip sways the rest.
  const arms = rig.handsBusy || activity === "drink" ? 0 : armsW;
  if (w > 1e-3) layPose(rig, f, w, [0, 0], false);
  poseArms(rig, f, arms, arms, armLean(rig, 0));
};

/** How near the right hand is to the head, 0 far (0.5 m and more) .. 1 at the lips: the cigarette's glow follows the drags. */
export const handAtLips = (rig: CharacterRig): number => {
  rig.root.computeWorldMatrix(true);
  const hand = rig.wristR.computeWorldMatrix(true).getTranslation();
  const head = rig.head.computeWorldMatrix(true).getTranslation();
  const d = Vector3.Distance(hand, head) / (Math.abs(rig.root.scaling.y) || 1);
  return Math.max(0, Math.min(1, (0.5 - d) / 0.3));
};

/** The carrier's clips (ADR-0128, Mixamo's Farming pack): shopping held before the hips, a crate before the chest. */
const CARRY: Readonly<Record<"carry_bag" | "carry_box", { readonly stand: BodyClip; readonly walk: BodyClip }>> = {
  carry_bag: { stand: BODY_CLIPS.carryBagIdle, walk: BODY_CLIPS.carryBagWalk },
  carry_box: { stand: BODY_CLIPS.carryBoxIdle, walk: BODY_CLIPS.carryBoxWalk },
};

/** The arm a bag hangs from, and how far it keeps still. */
const HANGS = { arm: Quaternion.RotationAxis(new Vector3(0, 0, 1), 0.2), fore: Quaternion.RotationAxis(new Vector3(1, 0, 0), -0.12) } as const;
const LADEN = 0.7;

/**
 * Lays a carry over the walk, `w` of the way (the activity's blend weight), `stride` 0 standing ..
 * 1 walking. Of the walking clip only the chest and the head: the legs and the hips stay
 * the walk animation's, so a carrier steps as anyone does. Standing, the stand clip lays all of
 * the figure over that, `1 - stride` of the way. The arms are the load's (`carried-load.ts`): the clips' hands meet no thing.
 */
export const layCarryClip = (rig: CharacterRig, activity: "carry_bag" | "carry_box", t: number, w: number, stride: number): void => {
  if (w <= 1e-3 || rig.dying !== null) return;
  const seed = figureSeed(rig);
  const c = CARRY[activity];
  const none = [0, 0] as const;
  // Both laid over the turns of the walk under them, so the stand replaces the walk's chest and head instead of turning on from them.
  const over = { body: rotationOf(rig.body).clone(), head: rotationOf(rig.head).clone() };
  layPose(rig, sampleBody(c.walk, t + seed * c.walk.cycle, true), w, none, false, { legs: false, depth: 0, over });
  const still = w * (1 - stride);
  if (still > 1e-3) layPose(rig, sampleBody(c.stand, t + seed * c.stand.cycle, true), still, none, false, { over });
  if (rig.handsBusy) return;
  // A hand holding an umbrella keeps holding it up (ADR-0041): the load goes in the other one.
  if (activity === "carry_box") holdCrate(rig, w, rig.leftHold ? 0 : 1);
  else {
    // A loaded arm swings less.
    turnTowards(rig.armR, HANGS.arm, w * LADEN);
    turnTowards(rig.elbowR, HANGS.fore, w * LADEN);
  }
};
