import { Quaternion, type TransformNode, Vector3 } from "../babylon";
import type { ArmSpot } from "./body-room";
import type { CharacterRig } from "./character-rig";
import { RIG_LEG } from "./clips/leg-pose";
import { rigReach, solveArm } from "./two-hand-hold";

/*
 * A hand resting on its own thigh, seated (G-2097) or bent over a wound: the palm on the cloth and the fingers to the
 * knee, solved from where the thigh is now, so it stays there however the torso sways over it.
 */

/** From the hip joint to the knee (m). */
const THIGH = RIG_LEG / 2;
/** How much of it down the wrists lie at most: seated, and holding up a body bent over them. */
export const [LAP, KNEES] = [0.6, 0.9];
/** Nearer the hip than this it does not come, and the arm is never quite straight. */
const [NEAR, STRETCH] = [0.1, 0.97];
/** The fingers point in over the thigh and down on it (radians). */
const [IN, DIP] = [0.2, 0.15];
/** Out from the middle of the thigh (m): the arm comes from further out than it. */
const ASIDE = 0.02;

/** How far each hand rests on its thigh, left and right (0..1), and how far down it at most (of the way to the knee). */
interface Resting {
  readonly hands: readonly [number, number];
  readonly far: number;
}

const FREE: Resting = { hands: [0, 0], far: 0 };
const rests = new WeakMap<CharacterRig, Resting>();

/** The hands of a figure resting on their thighs this frame. */
export const restingOf = (rig: CharacterRig): Resting => rests.get(rig) ?? FREE;

/** Has the hands rest on the thighs this frame. */
export const restHands = (rig: CharacterRig, hands: readonly [number, number], far: number): void => {
  rests.set(rig, { hands, far });
};

/** Has them rest in the lap, `w` of the way from where they rest already: one hurt sits down with the hands on the knees. */
export const seatHands = (rig: CharacterRig, w: number): void => {
  const { hands, far } = restingOf(rig);
  const [left, right] = [hands[0] + (1 - hands[0]) * w, hands[1] + (1 - hands[1]) * w];
  restHands(rig, [left, right], hands[0] + hands[1] > 0 ? far + (LAP - far) * w : LAP);
};

const turnOf = (n: TransformNode): Quaternion => n.rotationQuaternion?.clone() ?? Quaternion.FromEulerAngles(n.rotation.x, n.rotation.y, n.rotation.z);

/** Where a hand on its thigh is, in the body's frame. */
export interface OnThigh {
  readonly shoulder: Vector3;
  /** The wrist and the hand's axes: +X to the right, +Y back up the arm, +Z to the thumb. */
  readonly wrist: Vector3;
  /** Up off the thigh. */
  readonly up: Vector3;
  /** How far down the thigh the wrist is (m). */
  readonly at: number;
  readonly hand: { readonly x: Vector3; readonly y: Vector3; readonly z: Vector3 };
}

/** A hand on its thigh, the wrist `lift` (m) off the thigh's middle: as near the knee as the arm reaches. */
export const onThigh = (rig: CharacterRig, side: 0 | 1, lift: number, held?: number): OnThigh => {
  const sign = side === 0 ? -1 : 1;
  const reach = rig.reach ?? rigReach(rig);
  const { down = 0, ahead = 0 } = rig.armsOut.figure ?? {};
  const shoulder = (side === 0 ? reach.shoulderL : reach.shoulderR).add(new Vector3(0, -down, ahead));
  const leg = side === 0 ? rig.legL : rig.legR;
  const turn = turnOf(leg);
  const along = new Vector3(0, -1, 0).applyRotationQuaternionInPlace(turn);
  const up = new Vector3(0, 0, 1).applyRotationQuaternionInPlace(turn);
  const from = leg.position.clone();
  from.y = rig.hips ?? from.y;
  from.addInPlaceFromFloats(sign * ASIDE, 0, 0).addInPlace(up.scale(lift));
  // Where the line along the thigh leaves the arm's reach.
  const to = from.subtract(shoulder);
  const middle = -Vector3.Dot(to, along);
  const spare = middle * middle - to.lengthSquared() + ((reach.upper + reach.fore) * STRETCH) ** 2;
  const at = held ?? Math.max(NEAR * THIGH, Math.min(restingOf(rig).far * THIGH, middle + Math.sqrt(Math.max(0, spare))));
  const fingers = along.scale(Math.cos(IN)).addInPlaceFromFloats(-sign * Math.sin(IN), 0, 0).subtractInPlace(up.scale(DIP)).normalize();
  const back = up.subtract(fingers.scale(Vector3.Dot(up, fingers))).normalize();
  const [x, y] = [back.scale(sign), fingers.negate()];
  return { shoulder, up, at, wrist: from.addInPlace(along.scale(at)), hand: { x, y, z: Vector3.Cross(x, y) } };
};

/** A spot of the hand (`hand-spots.ts`, the file's metres, `size` of them in one of the rig's) from its shoulder. */
export const spotOnThigh = ({ shoulder, wrist, hand }: OnThigh, side: 0 | 1, spot: ArmSpot, size: number, out: Vector3): Vector3 => {
  const aside = side === 0 ? -spot.out : spot.out;
  const { x, y, z } = hand;
  return out.set(
    (wrist.x - shoulder.x) * size + x.x * aside - y.x * spot.down + z.x * spot.ahead,
    (wrist.y - shoulder.y) * size + x.y * aside - y.y * spot.down + z.y * spot.ahead,
    (wrist.z - shoulder.z) * size + x.z * aside - y.z * spot.down + z.z * spot.ahead,
  );
};

/** The turns of the upper arm, the forearm and the hand that put it there: the elbow out and back. */
export const reachThigh = (rig: CharacterRig, side: 0 | 1, { shoulder, wrist, hand }: OnThigh): readonly [Quaternion, Quaternion, Quaternion] => {
  const reach = rig.reach ?? rigReach(rig);
  // Past a wide skirt the elbow stays by the waist.
  const elbowOut = (rig.armsOut.room?.flare ?? 1) < 0.5 ? 2 : 0.6;
  const s = solveArm(shoulder, reach.upper, reach.fore, wrist, new Vector3((side === 0 ? -1 : 1) * elbowOut, -0.6, -1), hand);
  return [Quaternion.FromEulerAngles(s.arm.x, s.arm.y, s.arm.z), Quaternion.RotationAxis(Vector3.Right(), s.elbow), s.wrist];
};
