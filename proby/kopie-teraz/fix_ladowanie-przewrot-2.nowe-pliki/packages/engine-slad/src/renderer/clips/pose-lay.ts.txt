import { Quaternion, Vector3 } from "../../babylon";
import { HAND_LONG, leanLacking } from "../arm-room";
import type { CharacterRig } from "../character-rig";
import { layFingers } from "../finger-pose";
import { offToes } from "../toes-up";
import type { BodyFrame } from "./body-sample";
import type { FullTurns } from "./full-clip";
import { fullArm, fullLeg, fullOf, layBack, layClavicle, layFeet } from "./full-pose";
import { RIG_LEG, poseLeg, swing, turnTowards } from "./leg-pose";

/*
 * Laying a body clip's frame on the rig (ADR-0090): the torso turned about the hips, the head, the
 * legs from the clip's joints and the arms along its directions, each `w` of the way from the pose
 * underneath. Shared by the idle and the hit (`body-pose.ts`) and the activities (`activity-clips.ts`).
 */

export const rotationOf = (node: CharacterRig["body"]): Quaternion => node.rotationQuaternion ?? Quaternion.FromEulerAngles(node.rotation.x, node.rotation.y, node.rotation.z);
const dir = (a: readonly number[], i: number): Vector3 => new Vector3(a[i]!, a[i + 1]!, a[i + 2]!);

/** How much more the clip's arm (left at 0, right at 9) has to lean out for `out`. */
const clipLacking = (a: readonly number[], at: number, out: number): number => {
  const [x, y, z] = [0, 1, 2].map((k) => a[at + k]! + a[at + 3 + k]! + HAND_LONG * a[at + 6 + k]!) as [number, number, number];
  return leanLacking((at === 0 ? -1 : 1) * x, y, z, out);
};

/** The turns of an arm's joints along the clip's directions of it (left at 0, right at 9), each in the frame of the one before. */
export const armTurns = (a: readonly number[], at: number): { readonly upper: Quaternion; readonly lower: Quaternion; readonly hand: Quaternion } => {
  const upper = swing(dir(a, at));
  const toUpper = Quaternion.Inverse(upper);
  const lower = swing(dir(a, at + 3).applyRotationQuaternion(toUpper));
  return { upper, lower, hand: swing(dir(a, at + 6).applyRotationQuaternion(toUpper).applyRotationQuaternion(Quaternion.Inverse(lower))) };
};

/** One arm along the clip's upper arm, forearm and hand (directions in the chest's frame), `w` of the way; hanging, leant out at least `out` radians. */
const poseArm = (rig: CharacterRig, a: readonly number[], at: number, w: number, out: number, full: FullTurns | null): void => {
  if (w <= 0) return;
  const side = at === 0 ? 0 : 1;
  const [arm, elbow, wrist] = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
  const turns = armTurns(a, at);
  const { upper: along, lower, hand } = full ? fullArm(full, side, turns) : turns;
  layClavicle(rig, side, full, w);
  let upper = along;
  if (out > 0) upper = Quaternion.RotationAxis(Vector3.Forward(), (at === 0 ? -1 : 1) * clipLacking(a, at, out)).multiply(upper);
  turnTowards(arm, upper, w);
  turnTowards(elbow, lower, w);
  turnTowards(wrist, hand, w);
};

/** Both arms along the frame's, `left` and `right` of the way, and the hands' fingers with them (G-2017). */
export const poseArms = (rig: CharacterRig, f: Pick<BodyFrame, "arms" | "fingers" | "full">, left: number, right: number, out = 0): void => {
  const full = fullOf(rig, f);
  poseArm(rig, f.arms, 0, left, out, full);
  poseArm(rig, f.arms, 9, right, out, full);
  layFingers(rig, f.fingers, left, right);
};

/**
 * Turns the body `w` of the way to `q` about the hips (the body's origin is at the feet), and moves
 * the hips by `by` (leg lengths). Returns the sideways part, which the caller keeps track of.
 */
export const turnAboutHips = (rig: CharacterRig, q: Quaternion, w: number, by: Vector3): number => {
  const b = rig.body;
  const hip = new Vector3(0, rig.legL.position.y, 0);
  const before = hip.applyRotationQuaternion(rotationOf(b));
  turnTowards(b, q, w);
  const after = hip.applyRotationQuaternion(rotationOf(b));
  return shiftHips(b, by.add(before.subtract(after).scale(1 / RIG_LEG)));
};

/** Both legs along the frame's, `w` of the way; `body` takes the body's lean back out (`poseLeg`), `chest` is the clip's own chest where the body is not laid by it. */
export const layLegs = (rig: CharacterRig, f: Pick<BodyFrame, "legs" | "chest" | "full">, w: number, body: Quaternion, chest = f.chest): void => {
  const full = fullOf(rig, f);
  layFeet(rig, full, w);
  const turn = full && body.multiply(chest);
  for (const side of [0, 1] as const) poseLeg(side ? rig.legR : rig.legL, side ? rig.kneeR : rig.kneeL, [...f.legs], side * 12, w, body, 1, full ? (old) => fullLeg(full, side, turn!, old) : undefined);
};

/** Turns the thighs back `w` of the way under a body that has turned from `before`: the legs keep their way in the root's frame (on the ground). */
export const keepLegs = (rig: CharacterRig, before: Quaternion, w: number): void => {
  const back = Quaternion.Inverse(rotationOf(rig.body)).multiply(before);
  for (const thigh of [rig.legL, rig.legR]) turnTowards(thigh, back.multiply(rotationOf(thigh)), w);
};

/** Moves the hips by `by` (leg lengths): y and z on the procedural rig's, set anew each frame; x is returned for the caller to keep track of. */
const shiftHips = (b: CharacterRig["body"], by: Vector3): number => {
  b.position.y += by.y * RIG_LEG;
  b.position.z += by.z * RIG_LEG;
  return by.x * RIG_LEG;
};

/**
 * What of a frame `layPose` lays: the legs too (default), and of the hips' shift all of it
 * (default) or only the height; `depth` (0..1, default 1) takes that share of the hips' shift and
 * of the legs' bend, for a clip that crouches deeper than the game wants.
 */
export interface LayOptions {
  readonly legs?: boolean;
  /**
   * The body's and the head's turns the clip's chest and head are laid over (default: theirs now).
   * Layers of one move (a stance, then a swing) give the same, so each replaces the one under it
   * instead of turning on from it.
   */
  readonly over?: { readonly body: Quaternion; readonly head: Quaternion };
  readonly hips?: "all" | "height";
  /** Arms that hang lean out from the body at least this much (radians): the clip's figure has narrower hips and no skirt (G-2011). */
  readonly armsOut?: number;
  readonly depth?: number;
}

/**
 * A pose clip's frame on the rig, `w` of the way, the arms `arms` (left, right) of that. With
 * `sideways` the hips' shift to the side is returned for the caller to track (the body's x is set
 * by nothing else); without, it is left out.
 */
export const layPose = (rig: CharacterRig, f: BodyFrame, w: number, arms: readonly [number, number], sideways: boolean, options: LayOptions = {}): number => {
  const b = rig.body;
  const depth = options.depth ?? 1;
  const by = f.hips.scale(w * depth);
  if (!sideways || options.hips === "height") by.x = 0;
  if (options.hips === "height") by.z = 0;
  const x = turnAboutHips(rig, f.chest.multiply(options.over?.body ?? rotationOf(b)), w, by);
  turnTowards(rig.head, f.head.multiply(options.over?.head ?? rotationOf(rig.head)), w);
  layBack(rig, fullOf(rig, f), w);
  if (options.legs !== false) {
    const unlean = Quaternion.Inverse(rotationOf(b));
    layLegs(rig, f, w * depth, unlean);
    offToes(rig, w * depth);
  }
  poseArms(rig, f, w * arms[0], w * arms[1], options.armsOut);
  return x;
};

/** A number 0..1 of the figure's own, from its name: the same figure the same each time, a crowd spread out. */
export const figureSeed = (rig: CharacterRig): number => {
  // FNV-1a, then the bits mixed (names that differ in one letter, “npc-12” and “npc-13”, land far apart).
  let h = 0x811c9dc5;
  for (const c of rig.root.name) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
