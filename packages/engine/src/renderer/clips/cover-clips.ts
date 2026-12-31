import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, sampleBody } from "./body-sample";
import { calmOver, easeOver } from "./cut-blow";
import { fightFrame } from "./fist-clips";
import { fullDrop } from "./ground";
import { yawFor } from "./lay-frame";
import { RIG_LEG } from "./leg-pose";

/*
 * Cover (ADR-0129) from the Action Adventure pack's clips. `Transform.cover.amount` rising starts the
 * way in, falling the way out; each plays at its clip's own pace (the way out to its end after the
 * cover is gone), the turn to the cover being the root's yaw (the clips have theirs taken out, `inPlace`).
 * A gunner standing up to fire is not left to the way out's 1.2 s: the simulation has it up in 0.3 s and
 * firing over the cover, so the figure comes up from the way in's last frame as its crouch does (G-2120).
 * The clip itself has it bent forward past half way, the gun under the cover's edge.
 *
 * Behind a low cover the way in ends down on the crouch's height (its hips laid as deep as the rig's
 * full crouch) and holds its last frame while in, the rig standing under it (the rig's own crouch
 * would come down later, by its kneel's time); the way out starts from the same height and ends
 * standing. The clip's figure sits with its back to the cover and looks round over the shoulder, its
 * chest 36° to one side and its head 42° to the other; the game's faces the cover and whoever is over
 * it (the simulation's yaw), so the clips are turned to face ahead (`lowFrame`) and their feet put on
 * the ground.
 * Behind a high one the figure stands with its back to the wall as in the sneak clips: still, the
 * frame it stopped on; moving along it, the clip the way it goes, as fast as the root moves.
 */

/** A figure's cover in the picture: the way in or out and the seconds into it, how low, the sneak's clip and time. */
interface CoverState {
  amount: number;
  out: boolean;
  t: number;
  /** The way in's time and the crouch told as it was turned back out of: the way out goes from there as that crouch comes up (0: none told, as of the preview). */
  from: number;
  led: number;
  /** The crouch last told. */
  crouch: number;
  /** How much of a way out so led is left (1..0): as the crouch has it, by its own time once the cover's field is gone (G-1388). */
  left: number;
  low: boolean;
  sneak: number;
  clip: BodyClip;
}
const states = new WeakMap<CharacterRig, CoverState>();

/** Seconds the way in's clip takes to come in over the pose it starts from. */
const IN = 0.12;
/** Seconds the way out's clip takes to come in over the way in's last frame (both face ahead, but the two clips' crouches differ). */
const SWAP = 0.25;
/** Seconds before the end of the way out its clip eases off into standing. */
const OUT = 0.3;
/** Seconds it takes to come up all the way at the least: as the simulation's crouch (`COVER_CROUCH_TIME`), which half way in has less of the way to go in less time (G-1387). */
const UP = 0.3;
/** Seconds the figure takes out of a cover that is gone all at once, where its clip has no way out of its own: as the simulation's (`EXIT_COVER_TIME`). */
const GONE = 0.4;
/** The fastest the head and the hips go from a cover to the pose of a man knocked out, grabbed or struck in it (m/s), whose own come over it: 7 cm in a frame of 1/30 s. */
const DOWN = 2;
/** Below this speed (m/s) along a high cover the figure stands still in it. */
const STILL = 0.05;

const smooth = (k: number): number => k * k * (3 - 2 * k);
const clamp01 = (k: number): number => Math.min(1, Math.max(0, k));

/** The hips' drop (leg lengths, negative) a clip ends (`end`) or starts at against its other end. */
const dropOf = (clip: BodyClip, end: boolean): number => {
  const y0 = clip.hips[1]!;
  const y1 = clip.hips[(clip.frames - 1) * 3 + 1]!;
  return end ? y1 - y0 : y0 - y1;
};

/** How many times as deep as in the file a low cover's clip has the hips so that its crouched end is as low as this rig's full crouch. */
const coverDepth = (rig: CharacterRig, clip: BodyClip, end: boolean): number => -fullDrop(rig) / (dropOf(clip, end) * RIG_LEG);

/** Metres a sneak clip moves along the wall in a loop, over its time: its own speed (m/s). */
const sneakSpeed = (clip: BodyClip): number => {
  const x0 = clip.hips[0]!;
  const x1 = clip.hips[(clip.frames - 1) * 3]!;
  return (Math.abs(x1 - x0) * RIG_LEG * clip.frames) / (clip.frames - 1) / clip.cycle;
};

/** The sneak clip for a step along the cover: positive `lateral` is to the right looking at it, her left with her back to it. */
export const sneakClipFor = (lateral: number): BodyClip => (lateral > 0 ? BODY_CLIPS.coverSneakL : BODY_CLIPS.coverSneakR);

/** The low cover's clip on its way: in or out. */
const wayOf = (s: CoverState): BodyClip => (s.out ? BODY_CLIPS.coverExit : BODY_CLIPS.coverEnter);

/** The low cover clip's weight, linear 0..1: in over IN at the way in's start, held, off over OUT at the way out's end or as the crouch it is led by comes up. */
const rampOf = (s: CoverState): number => (s.led > 0 ? 1 - s.t / wayOf(s).cycle : s.out ? clamp01((wayOf(s).cycle - s.t) / OUT) : clamp01(s.t / IN));

/** Turns the way in or out by the amount's direction, and steps its clip (the way out by `crouch`) and the sneak's by `dt`. */
const stepState = (rig: CharacterRig, s: CoverState, amount: number, lateral: number, crouch: number, dt: number, told = true): void => {
  const out = amount < s.amount - 1e-6 ? true : amount > s.amount + 1e-6 ? false : s.out;
  if (out !== s.out) {
    // Turned back part way: the other clip from its start, over the pose the first was left in (G-2062).
    const led = out && s.low && crouch > 0 ? Math.max(s.crouch, crouch) : 0;
    // Out as the crouch comes up it goes on from the way in's frame it was in (G-1387).
    if (s.low && (!out || s.t < (led > 0 ? IN : wayOf(s).cycle))) easeOver(rig, SWAP);
    [s.out, s.from, s.t, s.led, s.left] = [out, s.t, 0, led, 1];
  }
  [s.amount, s.crouch] = [amount, crouch];
  const { cycle } = wayOf(s);
  if (s.led > 0) s.left = told ? Math.max(clamp01(crouch / s.led), s.left - dt / UP) : Math.max(0, s.left - dt / GONE);
  s.t = s.led > 0 ? cycle * (1 - s.left) : Math.min(cycle, s.t + dt);
  if (Math.abs(lateral) > STILL) {
    const clip = sneakClipFor(lateral);
    if (clip !== s.clip) [s.clip, s.sneak] = [clip, 0];
    s.sneak = (s.sneak + (dt * Math.abs(lateral)) / sneakSpeed(clip)) % clip.cycle;
  }
};

/**
 * Steps the figure's cover (`rig.cover`) by `dt` and returns the crouch the rig is posed with under
 * the clips: behind a low cover none where they have the body or go by it, the simulation's as they ease off.
 * The way out plays on to its end after the cover is gone, and begins if it is gone all at once (G-1388), unless the figure is
 * `down` (knocked out, in a grab or struck by a car): their poses have the body at once
 * (G-1480, G-1485), over the cover's own giving way (`calmOver`).
 */
export const stepCover = (rig: CharacterRig, crouch: number, dt: number, down = false): number => {
  const c = rig.cover;
  let s = states.get(rig);
  if (!c) {
    if (s && down) calmOver(rig, DOWN);
    if (!s || down || (s.low && s.out ? s.t >= wayOf(s).cycle : s.amount <= 0)) {
      states.delete(rig);
      return crouch;
    }
    stepState(rig, s, s.low ? 0 : s.amount - dt / GONE, 0, crouch, dt, false);
  } else {
    if (!s) {
      s = { amount: 0, out: false, t: 0, from: 0, led: 0, crouch: 0, left: 1, low: c.low, sneak: 0, clip: BODY_CLIPS.coverSneakL };
      states.set(rig, s);
    }
    s.low = c.low;
    stepState(rig, s, c.amount, c.lateral, crouch, dt);
  }
  if (s.led > 0) return Math.max(0, crouch - rampOf(s) * s.led);
  return s.low ? crouch * (1 - rampOf(s)) : crouch;
};

/** One clip frame laid over the rig: the frame, its weight and whether it is a low cover's. */
export interface CoverFrame {
  readonly frame: BodyFrame;
  readonly w: number;
  readonly low: boolean;
}

/** How far each of the low cover's clips is turned: its chest faces ahead crouched, the way in's at its end, the way out's at its start. */
const ENTER_YAW = yawFor(BODY_CLIPS.coverEnter, BODY_CLIPS.coverEnter.cycle, Vector3.Forward(), 0);
const EXIT_YAW = yawFor(BODY_CLIPS.coverExit, 0, Vector3.Forward(), 0);

/**
 * The low cover's way in (`end`: it ends crouched) or out at `t`, `w` of the way: turned to face ahead,
 * looking level. The hips go down to the full crouch, the legs bend or straighten for it as the feet
 * are put on the ground (`poseCover`).
 */
const lowFrame = (rig: CharacterRig, end: boolean, t: number, w: number): CoverFrame => {
  const clip = end ? BODY_CLIPS.coverEnter : BODY_CLIPS.coverExit;
  const f = fightFrame(clip, t, false, end ? ENTER_YAW : EXIT_YAW);
  return { frame: { ...f, head: Quaternion.Inverse(f.chest), hips: f.hips.scale(coverDepth(rig, clip, end)) }, w, low: true };
};

/**
 * The cover's frames for the figure this frame (after `stepCover`), laid in turn; none outside cover.
 * On the way out from a low cover the way in's last frame gives way to the way out's over SWAP.
 */
export const coverFrames = (rig: CharacterRig): readonly CoverFrame[] => {
  const s = states.get(rig);
  if (!s || rig.dying !== null) return [];
  if (!s.low) {
    if (s.amount <= 0) return [];
    const f = sampleBody(s.clip, s.sneak, true);
    // The clip's figure looks along the wall, 67-98° off whoever is over it (G-2060).
    return [{ frame: { ...f, head: Quaternion.Inverse(f.chest) }, w: smooth(clamp01(s.amount)), low: false }];
  }
  const w = smooth(rampOf(s));
  if (w < 1e-3) return [];
  if (!s.out) return [lowFrame(rig, true, s.t, w)];
  if (s.led > 0) return [lowFrame(rig, true, s.from, w)];
  // The hips are laid on by both (`layPose` adds them), so the two weights share the whole.
  const k = smooth(clamp01(s.t / SWAP));
  return [lowFrame(rig, true, BODY_CLIPS.coverEnter.cycle, w * (1 - k)), lowFrame(rig, false, s.t, w * k)];
};
