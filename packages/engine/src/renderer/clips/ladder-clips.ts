import { Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, sampleBody } from "./body-sample";

/*
 * The way out over a ladder's top (ADR-0127) from Mixamo's “Climbing To Top”, cut to 1.9-3.4 s of
 * the file: the left foot onto the roof's edge, the pull up, the right foot over and standing. The
 * simulation moves her along the clip's hips, up and across (`Transform.ladderOut` seconds in), so
 * the clip lays the whole body over the rig with only its hips' sway to the side (and as low as its
 * bent knees hold them): their height and their way forward are the root's. It comes in over the ladder pose at the start and, held on its
 * last frame, eases out into standing once she is on the roof, with the ladder pose gone under it.
 */

/** The simulation's `LADDER_TOP_TIME` (s): the clip is played to fit it. */
export const LADDER_TOP_TIME = 1.2;
/**
 * Leg lengths the clip's hips stand lower over its feet than straight legs do (the root's height):
 * 0.894 m over the ankle on the roof at its end, 0.879 m over the rung at its start, 0.956 m in
 * Mixamo's bind pose. Without it the feet in the clip's bent knees float 6 cm over the roof.
 */
const KNEES = 0.07;
/** Seconds the clip takes to come in over the ladder pose. */
const IN = 0.12;
/** Seconds it takes to ease out into standing after the way out. */
const OUT = 0.12;

interface TopState {
  /** Seconds into the way out, as last sent. */
  t: number;
  /** Seconds since it ended (0 while on the way). */
  after: number;
}
const states = new WeakMap<CharacterRig, TopState>();

/** How much of the figure the clip has `t` seconds into the way out and `after` seconds past its end. */
export const ladderTopWeight = (t: number, after: number): number => {
  const k = Math.max(0, Math.min(1, t / IN, 1 - after / OUT));
  return k * k * (3 - 2 * k);
};

/**
 * The way out's frame and weight for the figure this frame (`rig.ladderOut`), or null when there
 * is none. Easing out, it keeps the ladder pose under it no stronger than itself.
 */
export const ladderTopFrame = (rig: CharacterRig, dt: number): { readonly frame: BodyFrame; readonly w: number } | null => {
  if (rig.dying !== null) {
    states.delete(rig);
    return null;
  }
  let s = states.get(rig);
  if (rig.ladderOut?.kind === "top") {
    s = { t: rig.ladderOut.t, after: 0 };
    states.set(rig, s);
  } else if (s) s.after += dt;
  else return null;
  const w = ladderTopWeight(s.t, s.after);
  if (w < 1e-3) {
    if (s.after > 0) states.delete(rig);
    return null;
  }
  if (s.after > 0) rig.climbBlend = Math.min(rig.climbBlend, w);
  const clip = BODY_CLIPS.ladderTop;
  const f = sampleBody(clip, Math.min(1, s.t / LADDER_TOP_TIME) * clip.cycle, false);
  return { frame: { ...f, hips: new Vector3(f.hips.x, -KNEES, 0) }, w };
};
