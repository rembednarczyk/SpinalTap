import type { CharacterRig } from "../character-rig";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, sampleBody } from "./body-sample";
import { figureSeed } from "./pose-lay";

/*
 * Crouched still from the rifle pack's clips (ADR-0090 point 15): a figure that crouches standing
 * goes down on one knee (“Rifle Stand To Kneel”), stays there breathing (“Rifle Kneel Idle”) and gets
 * up as in “Crouch To Stand” (its rise only). The simulation eases its crouch in 0.22 s; the clips
 * play in their own time from where the crouch crosses half way, so the kneel takes the clip's
 * 0.9 s and the rise its 1.3 s. The clips' hips are how far down from standing they are (the tool's
 * `hipsFrom: "stand"`): the caller lays that height in place of the procedural crouch's. Walking
 * crouched, the leg clips have it (`leg-pose.ts`); the kneel eases out as the figure moves.
 */

/** The crouch (0..1) past which the figure is down and below which it gets up. */
const HALF = 0.5;
/** How fast the kneel eases in and out with the figure standing still, per second. */
const EASE = 8;
/** Seconds at the end of the rise over which it gives way to the stance. */
const RISE_OUT = 0.25;

type Move = "down" | "up" | null;

interface CrouchState {
  crouch: number;
  move: Move;
  /** Seconds into the move. */
  t: number;
  w: number;
}
const states = new WeakMap<CharacterRig, CrouchState>();

/** The frame of the crouch for state `s`, and how far it holds (the rise gives way at its end); null standing. */
const frameOf = (rig: CharacterRig, s: CrouchState): { readonly frame: BodyFrame; readonly k: number } | null => {
  const { crouchDown: down, crouchUp: up, crouchIdle: idle } = BODY_CLIPS;
  if (s.move === "up") {
    if (s.t >= up.cycle) return null;
    return { frame: sampleBody(up, s.t, false), k: Math.min(1, (up.cycle - s.t) / RISE_OUT) };
  }
  if (s.crouch < HALF) return null;
  if (s.move === "down" && s.t < down.cycle) return { frame: sampleBody(down, s.t, false), k: 1 };
  return { frame: sampleBody(idle, rig.time + figureSeed(rig) * idle.cycle, true), k: 1 };
};

/** Which move the crouch `c` starts, from `before`: down past half way, up back below it. */
const moveFrom = (before: number, c: number): Move | undefined => (before < HALF && c >= HALF ? "down" : before >= HALF && c < HALF ? "up" : undefined);

/**
 * This frame's kneel for the figure, its weight `standing` (0..1: how far it stands still and
 * free, as the idle's) eased, or null. A figure first seen crouched is down on its knee at once.
 */
export const crouchFrame = (rig: CharacterRig, dt: number, crouch: number, standing: number): { readonly frame: BodyFrame; readonly w: number } | null => {
  let s = states.get(rig);
  if (!s) {
    s = { crouch, move: null, t: 0, w: standing };
    states.set(rig, s);
  }
  const started = moveFrom(s.crouch, crouch);
  if (started !== undefined) {
    [s.move, s.t] = [started, 0];
    // Going down still, the clip has the figure from its first frame (standing), not eased in under the procedural crouch.
    if (started === "down") s.w = Math.max(s.w, standing);
  } else s.t += dt;
  s.crouch = crouch;
  const f = frameOf(rig, s);
  if (!f) {
    s.move = null;
    s.w = 0;
    return null;
  }
  s.w += (standing - s.w) * Math.min(1, dt * EASE);
  const w = s.w * f.k;
  return w > 1e-3 ? { frame: f.frame, w } : null;
};
