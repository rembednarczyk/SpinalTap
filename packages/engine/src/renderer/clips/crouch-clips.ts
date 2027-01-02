import { Quaternion, type Vector3 } from "../../babylon";
import { fullCrouchDrop } from "../character-animation";
import type { CharacterRig } from "../character-rig";
import type { BodyClip } from "./body-clip";
import { BODY_CLIPS } from "./body-clips.generated";
import { type BodyFrame, sampleBody } from "./body-sample";
import { easeOver } from "./cut-blow";
import { footUnder, plantFeet } from "./ground";
import { kneelLegs } from "./kneel-legs";
import { RIG_LEG } from "./leg-pose";
import { figureSeed, layPose, rotationOf } from "./pose-lay";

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
/** Seconds a move takes to come in over the pose it finds the figure in: the clip's legs and free arms are up to a metre from the idle's (G-2059). */
const MOVE_IN = 0.15;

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
  /** How far it is down on the knee this frame (0..1): its legs are the kneel's. */
  knee: number;
  /** The kneel's clips, chosen as it goes down (a pistol in the hand or not). */
  set: KneelSet;
}
const states = new WeakMap<CharacterRig, CrouchState>();

/** A clip's mean drop of the hips in leg lengths (negative). */
const meanDrop = ({ hips, frames }: BodyClip): number => {
  let sum = 0;
  for (let f = 0; f < frames; f++) sum += hips[f * 3 + 1]!;
  return sum / frames;
};

/**
 * A kneel's clips: down onto the knee (`back`: the rise played backwards), the kneel and up again,
 * and the kneel's mean drop (leg lengths, negative), which its depth is scaled from.
 */
interface KneelSet {
  readonly down: BodyClip;
  readonly back: boolean;
  readonly idle: BodyClip;
  readonly up: BodyClip;
  readonly kneel: number;
}
/** The rifle pack's kneel, for anyone with no pistol in the hand. */
const RIFLE: KneelSet = { down: BODY_CLIPS.crouchDown, back: false, idle: BODY_CLIPS.crouchIdle, up: BODY_CLIPS.crouchUp, kneel: meanDrop(BODY_CLIPS.crouchIdle) };
/**
 * With the pistol drawn (stage B, candidate 1): “Pistol Kneeling Idle” and “Pistol Kneel To Stand”,
 * which starts from that kneel (the rifle's rise from a deeper squat); the pack's “stand to kneel”
 * does not load, so the rise played backwards takes her down. The kneel is 15 cm higher in the file
 * than the rifle's: laid as deep as the crouch, it is laid deeper.
 */
const PISTOL: KneelSet = { down: BODY_CLIPS.pistolKneelUp, back: true, idle: BODY_CLIPS.pistolKneelIdle, up: BODY_CLIPS.pistolKneelUp, kneel: meanDrop(BODY_CLIPS.pistolKneelIdle) };
/** A pistol in the hand, drawn (not a long gun, a melee weapon or bare fists). */
const pistolDrawn = (rig: CharacterRig): boolean => rig.aiming && rig.grip === null && !rig.melee && !rig.emptyHand && rig.drawn >= 0.5;
export const kneelSetOf = (rig: CharacterRig): KneelSet => (pistolDrawn(rig) ? PISTOL : RIFLE);

/** The move's clip `t` seconds in: the down clip played backwards where it is the rise. */
const sampleMove = (set: KneelSet, move: "down" | "up", t: number): BodyFrame =>
  move === "up" ? sampleBody(set.up, t, false) : sampleBody(set.down, set.back ? set.down.cycle - t : t, false);

const depths = new WeakMap<CharacterRig, { readonly hip: number; readonly knee: number; readonly kneel: number; readonly depth: number }>();
/**
 * How deep the clips are laid for this rig: the kneel as low as its full crouch, no lower. Kept per
 * rig while its build stays: the hips' height and the thigh (`fullCrouchDrop` reads both).
 */
export const crouchDepth = (rig: CharacterRig, kneel = RIFLE.kneel): number => {
  const [hip, knee] = [rig.legL.position.y, rig.kneeL.position.y];
  const kept = depths.get(rig);
  if (kept?.hip === hip && kept.knee === knee && kept.kneel === kneel) return kept.depth;
  const depth = Math.min(1, Math.max(0, fullCrouchDrop(rig) / (kneel * RIG_LEG)));
  depths.set(rig, { hip, knee, kneel, depth });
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
  const { down, up, idle } = s.set;
  if (s.move === "up") return { frame: sampleMove(s.set, "up", s.t), out: s.t >= up.cycle, kneel: Math.max(0, 1 - s.t / up.cycle) };
  if (s.crouch < HALF) return null;
  if (s.move === "down" && s.t < down.cycle) return { frame: sampleMove(s.set, "down", s.t), out: false, kneel: s.t / down.cycle };
  return { frame: sampleBody(idle, rig.time + figureSeed(rig) * idle.cycle, true), out: false, kneel: 1 };
};

/** Which move the crouch `c` starts, from `before`: down past half way, up back below it. */
const moveFrom = (before: number, c: number): Move | undefined => (before < HALF && c >= HALF ? "down" : before >= HALF && c < HALF ? "up" : undefined);

/** Steps the state by a frame: a move started where its clip's hips are as high as shown, or time on. Whether one started. */
const step = (rig: CharacterRig, s: CrouchState, crouch: number, dt: number, standing: number): boolean => {
  const started = moveFrom(s.crouch, crouch);
  s.crouch = crouch;
  if (started === undefined) {
    s.t += dt;
    return false;
  }
  s.move = started;
  // The kneel goes down with the hands as they are now, and up as it went down.
  if (started === "down") s.set = kneelSetOf(rig);
  const depth = crouchDepth(rig, s.set.kneel);
  const clip = started === "down" ? s.set.down : s.set.up;
  const at = timeAtHeight(clip, s.shown, depth);
  s.t = started === "down" && s.set.back ? clip.cycle - at : at;
  // Still, the clip has the figure from the height it stood at, not eased in under the procedural crouch.
  s.w = Math.max(s.w, standing);
  return true;
};

/**
 * Lays this frame's kneel on the figure after the idle, its weight `standing` (0..1: how far it
 * stands still and free, as the idle's) eased; `arms` as free as the idle's. A figure first seen
 * crouched is down on its knee at once. `up` is the way the body stood before the idle's clips bent it:
 * they keep the hips where they were and the body's origin goes aside for it, so the crouch's height is
 * told without that (bent over a wound by 60°, the hips went 80 cm down, G-2057). Returns the hips'
 * sideways shift (none: across they stay). `now`: the kneel has it at once, as it steps down into it (`kneel-stop.ts`).
 */
export const layCrouch = (rig: CharacterRig, dt: number, crouch: number, standing: number, arms: readonly [number, number], up: Vector3, now = false): number => {
  const b = rig.body;
  const hip = rig.legL.position.y;
  const q = rotationOf(b);
  const asideY = (up.y - 1 + 2 * (q.x * q.x + q.z * q.z)) * hip;
  const asideZ = (up.z - 2 * (q.y * q.z + q.w * q.x)) * hip;
  let s = states.get(rig);
  if (!s) {
    s = { crouch, move: null, t: 0, w: standing, shown: b.position.y - asideY, off: 0, down: crouch, knee: 0, set: kneelSetOf(rig) };
    states.set(rig, s);
  }
  const started = step(rig, s, crouch, dt, standing);
  const depth = crouchDepth(rig, s.set.kneel);
  const before = s.shown;
  const f = frameOf(rig, s);
  if (f && now) s.w = standing;
  else if (f) s.w += ((f.out ? 0 : standing) - s.w) * Math.min(1, dt * EASE);
  if (!f || (f.out && s.w < 1e-3)) [s.move, s.w] = [null, 0];
  if (!f || s.w < 1e-3) {
    s.shown = b.position.y - asideY;
    s.off = 0;
    s.down = crouch;
    s.knee = 0;
    return 0;
  }
  const stands = b.position.y - asideY;
  const under = f.kneel < 1 ? footUnder(rig) : 0;
  // The clip's height (and none of the crouch's shift ahead) in place of the procedural crouch's.
  b.position.y += (asideY - b.position.y) * s.w;
  b.position.z += (asideZ - b.position.z) * s.w;
  const legsAndArms = { ...f.frame, chest: Quaternion.Identity(), head: Quaternion.Identity() };
  const x = layPose(rig, legsAndArms, s.w, arms, true, { hips: "height", depth });
  // The rise's clip starts higher than the kneel is (no frame of it is as low): the difference eases away.
  if (started) s.off = before - (b.position.y - asideY);
  else s.off *= Math.exp(-dt * EASE);
  b.position.y += s.off;
  s.shown = b.position.y - asideY;
  // The clip's legs were bent for its deeper kneel: down on the knee, they go onto the ground.
  // The rise outlasts the simulation's crouch: the hips are still down while it is back to 0.
  // Not so what the idle itself has them down by, bent over a wound: it shows as the rise eases out.
  s.down = Math.max(crouch, Math.min(1, Math.max(0, (s.shown - stands * (1 - s.w)) / fullCrouchDrop(rig))));
  s.knee = s.w * f.kneel * f.kneel;
  kneelLegs(rig, s.knee);
  // Between standing and the knee neither the clip's legs nor the kneel's reach the ground just so (G-2058); down on it the kneel's do.
  if (f.kneel < 1) plantFeet(rig, under, s.w);
  if (started) easeOver(rig, MOVE_IN);
  return x;
};

/** How far down the hips were shown this frame (0..1, the full crouch's drop): the crouch's, or its clips' while they play. */
export const crouchShown = (rig: CharacterRig): number => states.get(rig)?.down ?? 0;

/** How far down on the knee it was shown this frame (0..1). */
export const kneelShown = (rig: CharacterRig): number => states.get(rig)?.knee ?? 0;
