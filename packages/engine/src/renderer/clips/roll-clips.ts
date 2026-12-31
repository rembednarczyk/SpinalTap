import { Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, sampleBody } from "./body-sample";
import { calmOver } from "./cut-blow";

/*
 * The dodge roll (ADR-0126) from Mixamo's “falling to roll”, cut to the roll (0.1-1.17 s of the
 * file): down from the run, over the shoulder and up to a crouch. The simulation moves her along
 * the clip's path and holds her crouched through it (`Transform.moves.roll` seconds in); the clip lays
 * the whole body over the procedural rig, its hips' height only (the way forward is the root's).
 * Its hips are measured from its first frame, as high as standing, so under it the rig stands; as
 * the clip eases out at the end the rig's crouch takes over at the same height, the clip's last
 * frame being as low as a crouch.
 * One cut short (off an edge, into a car; a jump out of a landing's, `air-clips.ts`) gives way from the pose it
 * was in (G-2273): at once, it took the head up by a metre in a frame.
 */

/** The simulation's `ROLL_TIME` (s): the clip is played to fit it. */
export const ROLL_TIME = 0.9;
/** Seconds the clip takes to come in at the start, from the run's pose. */
const IN = 0.12;
/** Seconds before the end of the roll the clip starts to ease out into the crouch. */
const OUT = 0.3;
/** The same for a figure that shows every bone of the clip (G-2252): she comes up from the ground with it, on a knee and a hand, and not over them. */
const OUT_FULL = 0.25;

/** The clip's ramp, 0..1 linear in time: in over IN at the start, out over OUT at the end; 0 outside a roll. */
const rampOf = (roll: number | null, full = false): number =>
  roll === null || roll >= ROLL_TIME ? 0 : Math.min(1, Math.max(0, roll / IN), Math.max(0, (ROLL_TIME - roll) / (full ? OUT_FULL : OUT)));

/** How much of the figure the roll clip has, `roll` seconds into it (null: none): the ramp, smoothed. */
export const rollWeight = (roll: number | null, full = false): number => {
  const k = rampOf(roll, full);
  return k * k * (3 - 2 * k);
};

/**
 * The crouch the rig is posed with under the roll: none where the clip has the body, the
 * simulation's as the clip eases out. The rig smooths its crouch as the weight is smoothed, so the
 * crouch goes as 1 - ramp: the rig's hips go down as much as the clip's weight goes, and the two
 * together stay between the clip's height and the crouch's.
 */
export const rollCrouch = (crouch: number, roll: number | null, full = false): number => crouch * (1 - rampOf(roll, full));

/** This near its end (s) a roll is over in its time: its clip has eased out. */
export const ROLL_OVER = 0.1;
/** The fastest the head and the hips come up from a roll cut short (m/s), slower than in the roll itself: 9 cm in a frame of 1/60 s. */
export const ROLL_UP = 5.4;
/** A figure further off than this from one frame to the next (m) was put there (the cinema, the metro): it shows its new pose at once. */
const PUT = 2;
/** The last frame of a roll under way: seconds in and where the figure was. */
const lasts = new WeakMap<CharacterRig, { readonly at: number; readonly place: Vector3 }>();

/**
 * Takes the simulation's roll (seconds in, null: none) onto the rig before the frame is posed, and returns the
 * crouch to pose it with (`rollCrouch`). One that ends before its time was cut short.
 */
export const stepRoll = (rig: CharacterRig, roll: number | null, crouch: number): number => {
  rig.roll = roll;
  const { position } = rig.root;
  const last = lasts.get(rig);
  if (roll !== null) lasts.set(rig, { at: roll, place: position.clone() });
  else if (last) {
    lasts.delete(rig);
    if (last.at < ROLL_TIME - ROLL_OVER && Vector3.Distance(position, last.place) < PUT) calmOver(rig, ROLL_UP);
  }
  return rollCrouch(crouch, roll, rig.full);
};

/** The roll's frame and weight for the figure this frame (`rig.roll`), or null outside a roll. */
export const rollFrame = (rig: CharacterRig): { readonly frame: BodyFrame; readonly w: number } | null => {
  const w = rollWeight(rig.roll, rig.full);
  if (w < 1e-3 || rig.roll === null || rig.dying !== null) return null;
  const clip = BODY_CLIPS.dodgeRoll;
  return { frame: sampleBody(clip, (rig.roll / ROLL_TIME) * clip.cycle, false), w };
};
