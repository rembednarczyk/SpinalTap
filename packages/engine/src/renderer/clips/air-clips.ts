import { Vector3 } from "../../babylon";
import type { CharacterRig, Swing } from "../character-rig";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, mixFrames, sampleBody } from "./body-sample";
import { calmOver } from "./cut-blow";
import { ROLL_OVER, ROLL_TIME, ROLL_UP, rollCrouch, rollWeight, stepRoll } from "./roll-clips";
import { hopOf } from "./move-clips";
import { landingRollAt, outOfLanding, setLandingRoll } from "./roll-at";

/*
 * Jumps, falls and hard landings from Mixamo's Action Adventure pack (ADR-0090, the user's clips
 * of 18.11). Off the ground the figure tucks its legs as it springs up (“jumping up”, from the
 * take-off) and flails them a little as it falls (“falling idle”), mixed by how fast it rises.
 * A landing from a drop of 7 m/s and more is a hard one (“hard landing”): down on bent knees,
 * a hand to the ground, and up again over two seconds, eased out as soon as it moves on; a
 * lighter landing keeps the procedural dip. Running into the drop (stage B, 2.5 m/s and more, as the
 * dodge roll), the figure rolls out of it over the shoulder as in “falling to roll”, the dodge roll's
 * clip (`roll-clips.ts`) in its time, and comes up running. A hurt figure springs as the Male Injured pack's
 * “injured standing jump” does, off one leg, as far as it is hurt (`rig.hurt`).
 */

/** Falling at least this fast (m/s) when it lands, the landing is a hard one. */
export const HARD_LANDING = 7;
/** Below this many m/s it stands (`body-pose.ts`): a landing eases out over the next 1.5 m/s. */
const STANDING = 0.3;
/** Seconds into the hard landing when the feet touch the ground. */
const TOUCH = 0.13;
/** Moving this fast (m/s) and more off the ground, a hard landing is a roll (the simulation's dodge roll from a run, ADR-0126). */
export const LANDING_ROLL_SPEED = 2.5;
/** Rising this fast (m/s) and more, the figure is all in the jump's tuck; falling, in the fall. */
const RISE = 2;

interface AirState {
  /** Seconds off the ground. */
  air: number;
  /** Seconds since a hard landing, or null. */
  landed: number | null;
  /** The last vertical speed off the ground. */
  lastAir: number | null;
  /** The last speed along the ground off it (m/s): the simulation slows the steps after a hard landing. */
  airSpeed: number;
  /** The hard landing is a roll. */
  roll: boolean;
}
const states = new WeakMap<CharacterRig, AirState>();

/** Her kick at a sprint that had her off the ground as she was last posed (`hopOf`). */
const hops = new WeakMap<CharacterRig, Swing>();
/** The fastest the head and the hips go over out of a landing's roll into a dodge (m/s): up from the ground and round before the dodge's clip has them head down again. */
const DODGE_IN = 8.4;
/** The same dodge's clip is this late (s) half way through it, in time at both its ends: at its own pace it was head down with the figure not over into it yet, and threw the head by 0.4 m. */
const LATE = 0.11;
/** Those in a dodge out of a landing's roll. */
const dodging = new WeakSet<CharacterRig>();

/** The frame of a figure off the ground, its weight the rig's air blend; null on the ground. */
const offGround = (rig: CharacterRig, s: AirState): BodyFrame | null => {
  if (rig.lastAir === null || rig.airBlend < 1e-3) return null;
  const h = rig.hurt ?? 0;
  const plain = sampleBody(BODY_CLIPS.jumpUp, s.air, false);
  // The injured jump from its take-off; the simulation lifts the figure, so its hips' rise goes.
  const up = h > 1e-3 ? mixFrames(plain, { ...sampleBody(BODY_CLIPS.jumpHurt, s.air, false), hips: Vector3.Zero() }, h) : plain;
  const fall = sampleBody(BODY_CLIPS.fall, s.air, true);
  const rise = Math.max(0, Math.min(1, rig.lastAir / RISE));
  return mixFrames(fall, up, rise);
};

/** A frame of the figure off the ground or landing, its weight, and whether it is the landing roll (its hips' height only). */
export interface AirFrame {
  readonly frame: BodyFrame;
  readonly w: number;
  readonly roll: boolean;
}

/** The hard landing's frame `t` seconds after the feet touch: the roll's or the crouch's, eased out as it moves on (`moving` 0..1). */
const landedFrame = (s: AirState, t: number, moving: number): AirFrame | null => {
  if (s.roll) {
    if (t >= ROLL_TIME) return null;
    const clip = BODY_CLIPS.dodgeRoll;
    return { frame: sampleBody(clip, (t / ROLL_TIME) * clip.cycle, false), w: rollWeight(t), roll: true };
  }
  if (TOUCH + t >= BODY_CLIPS.hardLanding.cycle) return null;
  const w = 1 - Math.max(0, Math.min(1, moving));
  return w > 1e-3 ? { frame: sampleBody(BODY_CLIPS.hardLanding, TOUCH + t, false), w, roll: false } : null;
};

/** Before the frame is posed: `air` told (off the ground again) in the middle of a landing's roll cuts it short (G-2273). */
const leaveLandingRoll = (rig: CharacterRig, air: number | undefined): void => {
  const s = states.get(rig);
  if (air !== undefined && s?.roll && s.landed !== null && s.landed < ROLL_TIME - ROLL_OVER) calmOver(rig, ROLL_UP);
};

/** A dodge takes the place of a landing's roll: laid over that half way round, its clip threw the head aside by up to 0.9 m (G-2303). Returns how far into the dodge to pose the figure (s). */
const dodgeOutOfLanding = (rig: CharacterRig, roll: number | null): number | null => {
  if (roll === null) dodging.delete(rig);
  else if (landingRollAt(rig) !== null) {
    calmOver(rig, DODGE_IN);
    states.get(rig)!.landed = null;
    dodging.add(rig);
  }
  return roll !== null && dodging.has(rig) ? roll - LATE * Math.sin((Math.PI * roll) / ROLL_TIME) : roll;
};

/** The fastest the head and the hips go over out of a landing's roll into a kick or a heavy blow, or out of a kick's hop (m/s). */
const KICK_IN = 7.2;
/** A kick or a heavy blow begun on the ground takes its place too: with the roll still under it the hips went the roll's way with the kick's legs, 28 cm in a frame, and a hit gave her back to it, 2 m in a frame (G-2303). One begun in the air goes into the roll as it ends. */
const strikeOutOfLanding = (rig: CharacterRig): void => {
  if (!rig.swing?.move || rig.swing.air || landingRollAt(rig) === null) return;
  calmOver(rig, KICK_IN);
  states.get(rig)!.landed = null;
  outOfLanding.add(rig.swing);
};

/** The landing's roll and the dodge's (`stepRoll`) before the frame is posed; returns the crouch to pose it with: none under a landing's either (G-2303). */
export const stepRolls = (rig: CharacterRig, air: number | undefined, roll: number | null, crouch: number): number => {
  leaveLandingRoll(rig, air);
  const dodge = dodgeOutOfLanding(rig, roll);
  strikeOutOfLanding(rig);
  const hopped = hops.get(rig);
  // Cut short in its hop (a hit, a dodge), she comes down out of it: at once, she fell 28 to 52 cm in a frame (G-2368).
  if (hopped && hopped !== rig.swing) calmOver(rig, KICK_IN);
  if (rig.swing && hopOf(rig.swing) > 0) hops.set(rig, rig.swing);
  else hops.delete(rig);
  const t = landingRollAt(rig);
  // The dip it lands in goes as the clip comes: gone in a frame, she stood up straight before she went down (G-2303).
  rig.landing = Math.min(rig.landing, rollCrouch(1, t));
  return rollCrouch(stepRoll(rig, dodge, crouch), t);
};

/**
 * This frame's jump, fall or hard landing for the figure (after `animateRig`): the frame and its
 * weight, or null. `speed` (m/s along the ground) eases a landing out as the figure walks or runs
 * on, and running into the drop makes it a roll.
 */
export const airFrame = (rig: CharacterRig, dt: number, speed: number): AirFrame | null => {
  let s = states.get(rig);
  if (!s) {
    s = { air: 0, landed: null, lastAir: rig.lastAir, airSpeed: 0, roll: false };
    states.set(rig, s);
  }
  if (rig.lastAir !== null) {
    if (s.lastAir === null) s.air = 0;
    s.air += dt;
    s.landed = null;
    s.airSpeed = speed;
  } else if (s.lastAir !== null && -s.lastAir >= HARD_LANDING && rig.climbBlend < 0.5) {
    s.landed = 0;
    s.roll = s.airSpeed >= LANDING_ROLL_SPEED;
    // The clip's crouch takes the place of the procedural dip; a roll's comes in from it (`stepRolls`).
    if (!s.roll) rig.landing = 0;
  } else if (s.landed !== null) s.landed += dt;
  s.lastAir = rig.lastAir;
  setLandingRoll(rig, s.roll && s.landed !== null && s.landed < ROLL_TIME ? s.landed : null);
  const off = offGround(rig, s);
  if (off) return { frame: off, w: rig.airBlend, roll: false };
  if (s.landed === null) return null;
  const f = rig.dying === null ? landedFrame(s, s.landed, (speed - STANDING) / 1.5) : null;
  if (!f) s.landed = null;
  return f && f.w > 1e-3 ? f : null;
};
