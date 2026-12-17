import { Quaternion } from "../../babylon";
import { fullCrouchDrop } from "../character-animation";
import type { CharacterRig } from "../character-rig";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, sampleBody } from "./body-sample";
import { kneelLegs } from "./kneel-legs";
import { RIG_LEG } from "./leg-pose";
import { figureSeed, layPose } from "./pose-lay";

/*
 * Crouched still from the rifle pack's clips (ADR-0090 point 15): a figure that crouches standing
 * goes down on one knee (“Rifle Stand To Kneel”), stays there breathing (“Rifle Kneel Idle”) and gets
 * up as in “Crouch To Stand” (its rise only). The simulation eases its crouch in 0.22 s; the clips
 * play in their own time from where the crouch crosses half way, so the kneel takes the clip's
 * 0.9 s and the rise its 1.3 s. The clips' hips are how far down from standing they are (the tool's
 * `hipsFrom: "stand"`), laid no deeper than the walk's crouch: the kneel is scaled (`depth`) to the
 * crouch's drop, and the chest and the head keep the crouch's lean (the rifle kneel's leans some
 * 28° further, 10 cm lower at the eyes), so her eyes stay where the simulation's crouched eye is
 * (`eyeHeightAt`, G-1095) and her figure as tall as its crouched one: the clips give the arms, and
 * the legs on the way down and up; kneeling, the legs are solved onto the ground (`kneel-legs.ts`). A move starts at the point of its clip where the hips
 * are as high as they were shown, so a quick tap, a rise cut short or a crouch again half way up do
 * not jump; the rise holds its last frame as it eases out. Walking crouched, the leg clips have it
 * (`leg-pose.ts`); the kneel eases out as the figure moves.
 */

/** The crouch (0..1) past which the figure is down and below which it gets up. */
const HALF = 0.5;
/** How fast the kneel eases in and out, and a move's start onto its clip's height, per second. */
const EASE = 8;

type Move = "down" | "up" | null;

interface CrouchState {
  crouch: number;
  move: Move;
  /** Seconds into the move's clip. */
  t: number;
  w: number;
  /** The body's height shown last frame (the rig's units). */
  shown: number;
  /** How far the shown height is still off the clip's since the move started (the rig's units), easing away. */
  off: number;
  /** How far down the hips are shown this frame, 0 standing to 1 as low as the full crouch. */
  down: number;
}
const states = new WeakMap<CharacterRig, CrouchState>();

/** The kneel's mean drop in leg lengths (negative). */
const KNEEL = (() => {
  const { hips, frames } = BODY_CLIPS.crouchIdle;
  let sum = 0;
  for (let f = 0; f < frames; f++) sum += hips[f * 3 + 1]!;
  return sum / frames;
})();

const depths = new WeakMap<CharacterRig, { readonly hip: number; readonly knee: number; readonly depth: number }>();
/**
 * How deep the clips are laid for this rig: the kneel as low as its full crouch, no lower. Kept per
 * rig while its build stays: the hips' height and the thigh (`fullCrouchDrop` reads both).
 */
export const crouchDepth = (rig: CharacterRig): number => {
  const [hip, knee] = [rig.legL.position.y, rig.kneeL.position.y];
  const kept = depths.get(rig);
  if (kept?.hip === hip && kept.knee === knee) return kept.depth;
  const depth = Math.min(1, Math.max(0, fullCrouchDrop(rig) / (KNEEL * RIG_LEG)));
  depths.set(rig, { hip, knee, depth });
  return depth;
};

/** The time in `clip` at which its hips, laid `depth` deep, are nearest `y` (the rig's units); the earliest of equals. */
const timeAtHeight = (clip: BodyClip, y: number, depth: number): number => {
  let best = 0;
  for (let f = 1; f < clip.frames; f++) {
    if (Math.abs(clip.hips[f * 3 + 1]! * depth * RIG_LEG - y) < Math.abs(clip.hips[best * 3 + 1]! * depth * RIG_LEG - y)) best = f;
  }
  return (best * clip.cycle) / clip.frames;
};

/** The frame of the crouch, whether it is easing out (the rise over) and how far down on the knee it is (0..1); null standing. */
const frameOf = (rig: CharacterRig, s: CrouchState): { readonly frame: BodyFrame; readonly out: boolean; readonly kneel: number } | null => {
  const { crouchDown: down, crouchUp: up, crouchIdle: idle } = BODY_CLIPS;
  if (s.move === "up") return { frame: sampleBody(up, s.t, false), out: s.t >= up.cycle, kneel: Math.max(0, 1 - s.t / up.cycle) };
  if (s.crouch < HALF) return null;
  if (s.move === "down" && s.t < down.cycle) return { frame: sampleBody(down, s.t, false), out: false, kneel: s.t / down.cycle };
  return { frame: sampleBody(idle, rig.time + figureSeed(rig) * idle.cycle, true), out: false, kneel: 1 };
};

/** Which move the crouch `c` starts, from `before`: down past half way, up back below it. */
const moveFrom = (before: number, c: number): Move | undefined => (before < HALF && c >= HALF ? "down" : before >= HALF && c < HALF ? "up" : undefined);

/** Steps the state by a frame: a move started where its clip's hips are as high as shown, or time on. Whether one started. */
const step = (s: CrouchState, crouch: number, dt: number, standing: number, depth: number): boolean => {
  const started = moveFrom(s.crouch, crouch);
  s.crouch = crouch;
  if (started === undefined) {
    s.t += dt;
    return false;
  }
  s.move = started;
  s.t = timeAtHeight(started === "down" ? BODY_CLIPS.crouchDown : BODY_CLIPS.crouchUp, s.shown, depth);
  // Still, the clip has the figure from the height it stood at, not eased in under the procedural crouch.
  s.w = Math.max(s.w, standing);
  return true;
};

/**
 * Lays this frame's kneel on the figure after the idle, its weight `standing` (0..1: how far it
 * stands still and free, as the idle's) eased; `arms` as free as the idle's. A figure first seen
 * crouched is down on its knee at once. Returns the hips' sideways shift (none: across they stay).
 */
export const layCrouch = (rig: CharacterRig, dt: number, crouch: number, standing: number, arms: readonly [number, number]): number => {
  const b = rig.body;
  let s = states.get(rig);
  if (!s) {
    s = { crouch, move: null, t: 0, w: standing, shown: b.position.y, off: 0, down: crouch };
    states.set(rig, s);
  }
  const depth = crouchDepth(rig);
  const started = step(s, crouch, dt, standing, depth);
  const before = s.shown;
  const f = frameOf(rig, s);
  if (f) s.w += ((f.out ? 0 : standing) - s.w) * Math.min(1, dt * EASE);
  if (!f || (f.out && s.w < 1e-3)) [s.move, s.w] = [null, 0];
  if (!f || s.w < 1e-3) {
    s.shown = b.position.y;
    s.off = 0;
    s.down = crouch;
    return 0;
  }
  // The clip's height (and none of the crouch's shift ahead) in place of the procedural crouch's.
  b.position.y *= 1 - s.w;
  b.position.z *= 1 - s.w;
  const legsAndArms = { ...f.frame, chest: Quaternion.Identity(), head: Quaternion.Identity() };
  const x = layPose(rig, legsAndArms, s.w, arms, true, { hips: "height", depth });
  // The rise's clip starts higher than the kneel is (no frame of it is as low): the difference eases away.
  if (started) s.off = before - b.position.y;
  else s.off *= Math.exp(-dt * EASE);
  b.position.y += s.off;
  s.shown = b.position.y;
  // The clip's legs were bent for its deeper kneel: down on the knee, they go onto the ground.
  // The rise outlasts the simulation's crouch: the hips are still down while it is back to 0.
  s.down = Math.max(crouch, Math.min(1, Math.max(0, s.shown / fullCrouchDrop(rig))));
  kneelLegs(rig, s.w * f.kneel * f.kneel);
  return x;
};

/** How far down the hips were shown this frame (0..1, the full crouch's drop): the crouch's, or its clips' while they play. */
export const crouchShown = (rig: CharacterRig): number => states.get(rig)?.down ?? 0;
