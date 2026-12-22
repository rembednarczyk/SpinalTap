import type { MeleeMove } from "@seki/core";
import { Quaternion, Vector3 } from "../babylon";
import { BODY_CLIPS } from "../renderer/clips/body-clips.generated";
import { fightFrame } from "../renderer/clips/fist-clips";
import { swing as swingFrom } from "../renderer/clips/leg-pose";
import { MOVE_IMPACT, type MoveClipId, dodgeWeight, moveClipOf, moveTime } from "../renderer/clips/move-clips";
import { swingEnd } from "../renderer/melee-timing";

/**
 * Her kicks and her dodge in first person (ADR-0125 4b2a). The kicking leg comes up into the frame
 * from under it, posed by the kick's own clip; the dodge ducks the eye under the blow and tips it
 * to the side she steps to.
 */

/** A part of the leg: the way it runs and the way its front faces (unit vectors, the viewmodel's space). */
export interface LegPart {
  readonly along: Vector3;
  readonly front: Vector3;
}

/** The kicking (left) leg in the viewmodel's space: where the hip is and how the thigh, the shin and the foot run. */
export interface LegInView {
  readonly hip: Vector3;
  readonly thigh: LegPart;
  readonly shin: LegPart;
  readonly foot: LegPart;
}

/** The leg's bones as the view counts them (m), the view's figure being hers (`VIEW_ARMS_SCALE`). */
const THIGH = 0.48;
const SHIN = 0.46;
/** Where the blow lands in the view (camera frame, m): the knee driven in, the foot of the flying kick. A real hip-high leg passes under the frame, so the view carries it higher. */
const LANDS: Readonly<Partial<Record<MoveClipId, readonly [number, number, number]>>> = {
  kickKnee: [-0.2, -0.25, 0.78],
  kickFlying: [0, -0.2, 1.05],
};
/**
 * The knee comes in from beside her, tipped up and turned inwards (radians) from the clip's: seen along the thigh it was
 * a bare cone in the middle of the frame. So the thigh leaves by the bottom edge and the shin hangs clear of it.
 */
const KNEE_TIP = 0.35;
const KNEE_TURN = 0.75;
/**
 * The flying kick's leg is tipped up about its foot (radians): the hip, and the end the leg is cut at, stay under the
 * frame on a 4:3 screen and an upright one, which see the most up and down.
 */
const FLYING_TIP = 0.15;
/** The most the knee folds in the view (radians): further, the skin about the joint collapses into a point. */
const FOLD = 1.4;
/** The leg comes up from this far under its place (m) and goes back there, over this many seconds. */
const UNDER = 0.45;
const RISE = 0.2;
const SINK = 0.3;

export interface ViewSwing {
  readonly strike: number;
  readonly windup: number;
  readonly recovery: number;
  readonly elapsed: number;
  readonly move?: MeleeMove;
  /** Begun off the ground. */
  readonly air?: boolean;
}

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

const legOf = (id: MoveClipId, t: number): Omit<LegInView, "hip"> => {
  const { legs } = fightFrame(BODY_CLIPS[id], t, false, 0);
  const at = (i: number): Vector3 => new Vector3(legs[i * 3]!, legs[i * 3 + 1]!, legs[i * 3 + 2]!);
  const way = (from: number, to: number): Vector3 => at(to).subtractInPlace(at(from)).normalize();
  const part = (along: Vector3): LegPart => ({ along, front: Vector3.Forward().applyRotationQuaternion(swingFrom(along)) });
  const [thigh, shin, foot] = [way(0, 1), way(1, 2), way(2, 3)];
  // The knee bends one way: bent, the shin's fold says where the thigh's front is.
  const fold = shin.subtract(thigh.scale(Vector3.Dot(shin, thigh))).scaleInPlace(-1);
  const front = fold.lengthSquared() > 0.05 ? fold.normalize() : part(thigh).front;
  const over = Math.acos(Math.min(1, Math.max(-1, Vector3.Dot(shin, thigh)))) - FOLD;
  if (over > 0) {
    // Back out about the knee, the foot with the shin.
    const open = Quaternion.RotationAxis(Vector3.Cross(shin, thigh).normalize(), over);
    for (const v of [shin, foot]) v.applyRotationQuaternionInPlace(open);
  }
  const shinFront = front.subtract(shin.scale(Vector3.Dot(front, shin))).normalize();
  const turn = id === "kickKnee" ? Quaternion.RotationYawPitchRoll(KNEE_TURN, -KNEE_TIP, 0) : Quaternion.RotationYawPitchRoll(0, -FLYING_TIP, 0);
  const seen = (along: Vector3, face: Vector3): LegPart => ({ along: along.applyRotationQuaternion(turn), front: face.applyRotationQuaternion(turn) });
  return { thigh: seen(thigh, front), shin: seen(shin, shinFront), foot: seen(foot, shin.scale(-1)) };
};

/** Where the hip is for the blow to land at `LANDS`, per clip. */
const HIPS = new Map<MoveClipId, Vector3>();
const hipOf = (id: MoveClipId, lands: readonly [number, number, number]): Vector3 => {
  let hip = HIPS.get(id);
  if (!hip) {
    const leg = legOf(id, MOVE_IMPACT[id]);
    hip = new Vector3(...lands).subtractInPlace(leg.thigh.along.scale(THIGH));
    if (id === "kickFlying") hip.subtractInPlace(leg.shin.along.scale(SHIN));
    HIPS.set(id, hip);
  }
  return hip;
};

/** The kicking leg `sw.elapsed` seconds into her kick; null when no kick is under way. */
export const kickInView = (sw: ViewSwing | null): LegInView | null => {
  if (sw?.move !== "kick") return null;
  const id = moveClipOf("kick", true, sw.air ?? false);
  const lands = LANDS[id];
  if (!lands) return null;
  const left = swingEnd(sw.windup, sw.recovery) - sw.elapsed;
  const up = smooth(Math.min(sw.elapsed / RISE, left / SINK));
  const hip = hipOf(id, lands).add(new Vector3(0, -UNDER * (1 - up), 0));
  return { hip, ...legOf(id, moveTime(id, sw.elapsed, sw.windup, sw.recovery)) };
};

/** How far the dodge ducks the eye (m) and tips it to its side (radians). */
const DUCK = 0.16;
const TIP = 0.09;

/** The eye's drop and roll of a dodge `t` seconds in to `side` (1 right); still outside one and with the camera's motion off. */
export const dodgeEye = (dodge: { readonly t: number; readonly side: 1 | -1 } | undefined, motion: number): { readonly drop: number; readonly roll: number } => {
  const w = dodge ? dodgeWeight(dodge.t) * motion : 0;
  return { drop: DUCK * w, roll: dodge ? -TIP * dodge.side * w : 0 };
};
