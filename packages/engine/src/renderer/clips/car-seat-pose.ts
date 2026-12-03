import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { poseLeg } from "./leg-pose";

/*
 * Seated low, as in a Countach (user's notes of 3.12: her head through the roof, then her legs
 * under the floor). The street car's close-up is 1.07 m tall with its floor 0.21 m over the road;
 * Mixamo's "Driving" sits on a chair, the thighs level and the shins hanging, so in our car her
 * feet went half a metre through the floor. A supercar's seat lays the driver back with the legs
 * nearly straight to the pedals (as the packaging of low sports cars: a low hip point, a reclined
 * back, the heels on the floor ahead). Over the clip's pose: the torso laid back about the hips by
 * `RECLINE` with the head turned back level, and the legs out ahead, the thighs a little up to the
 * knees and the shins down to the heels on the floor. The arms keep the clip's (at the wheel). Until
 * out of the door the head stays a little lower over the seat than laid back at the wheel (`underRoof`).
 */

/** How far her back is laid back (rad) from the clip's sitting. */
export const RECLINE = (30 * Math.PI) / 180;

/** The legs out to the pedals in the root's frame (leg lengths): hip, knee, ankle and toe, left then right. */
const leg = (x: number): number[] => {
  const thigh = new Vector3(0, Math.sin((10 * Math.PI) / 180), Math.cos((10 * Math.PI) / 180)).scale(0.5);
  const shin = new Vector3(0, -Math.sin((8 * Math.PI) / 180), Math.cos((8 * Math.PI) / 180)).scale(0.5);
  const knee = thigh;
  const ankle = knee.add(shin);
  return [x, 0, 0, x + knee.x, knee.y, knee.z, x + ankle.x, ankle.y, ankle.z, x, ankle.y + 0.05, ankle.z + 0.12];
};
const LEGS = [...leg(-0.1), ...leg(0.1)];

/**
 * How much lower than at the wheel the head is held (m): the roof falls behind the seat (1.05 m over it,
 * 1.03 m 0.3 m behind), and a head kept no higher by laying the torso back moves back under it.
 */
const ROOF_FALL = 0.02;

/**
 * The torso turned on about the hips, as little as it takes, so that the head (`toHead`, from the hips
 * in the body's frame) is `ROOF_FALL` lower than with the torso `seated` (laid back at the wheel) and the hips
 * on the seat, the hips now `risen` over it: under the low roof (verifier,
 * 3.12: the pulled driver, bent forward by his clip, came upright on the seat and his head went through
 * the roof). Forward where the head is ahead of the hips, back where it is behind; `w` how far it holds
 * (0 free, as out of the door). A clearance constraint as in procedural animation's look-at and reach limits.
 */
export const underRoof = (chest: Quaternion, seated: Quaternion, toHead: Vector3, risen: number, w: number): Quaternion => {
  if (w <= 0) return chest;
  const turned = (a: number): Quaternion => Quaternion.RotationAxis(new Vector3(1, 0, 0), a).multiply(chest);
  const height = (a: number): number => toHead.applyRotationQuaternion(turned(a)).y;
  const cap = toHead.applyRotationQuaternion(seated).y - risen - ROOF_FALL;
  if (height(0) <= cap) return chest;
  const way = toHead.applyRotationQuaternion(chest).z >= 0 ? 1 : -1;
  let [lo, hi] = [0, Math.PI / 2];
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (height(way * mid) > cap) lo = mid;
    else hi = mid;
  }
  return turned(way * hi * w);
};

/** The torso's turn laid back by `RECLINE` × `w` over the clip's `chest` (its back toward -z). */
export const laidBack = (chest: Quaternion, w: number): Quaternion => Quaternion.RotationAxis(new Vector3(1, 0, 0), -RECLINE * w).multiply(chest);

/** The legs out ahead to the pedals by `w` (0 the clip's, 1 the low seat's), the body turned `chest`. */
export const legsToPedals = (rig: CharacterRig, chest: Quaternion, w: number): void => {
  if (w <= 0) return;
  const unlean = Quaternion.Inverse(chest);
  poseLeg(rig.legL, rig.kneeL, LEGS, 0, w, unlean, 1);
  poseLeg(rig.legR, rig.kneeR, LEGS, 12, w, unlean, 1);
};

/** The head turned back level by the recline's share `w`, over the clip's `head`. */
export const headLevel = (head: Quaternion, w: number): Quaternion => Quaternion.RotationAxis(new Vector3(1, 0, 0), RECLINE * w).multiply(head);
