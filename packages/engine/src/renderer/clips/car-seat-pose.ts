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
 * knees and the shins down to the heels on the floor. The arms keep the clip's (at the wheel). A pulled
 * driver's head stays under the roof till he is out of the door (`underRoof`).
 */

/** How far her back is laid back (rad) from the clip's sitting. */
export const RECLINE = (30 * Math.PI) / 180;

/**
 * The shins' fall from level to the heels (rad). User's decision of 18.12 (G-1557): as in a real car the heel 15-20 cm
 * under the hip, the thighs as they were (10 degrees up). At 8 degrees (3.12) her heel was 7.8 cm under her hips;
 * at 19 it is 17.5 cm (the street's driver 16.6 cm), the cabins' floors under it at 0.13-0.15 m.
 */
const SHIN_FALL = (19 * Math.PI) / 180;

/** The legs out to the pedals in the root's frame (leg lengths): hip, knee, ankle and toe, left then right. */
const leg = (x: number): number[] => {
  const thigh = new Vector3(0, Math.sin((10 * Math.PI) / 180), Math.cos((10 * Math.PI) / 180)).scale(0.5);
  const shin = new Vector3(0, -Math.sin(SHIN_FALL), Math.cos(SHIN_FALL)).scale(0.5);
  const knee = thigh;
  const ankle = knee.add(shin);
  return [x, 0, 0, x + knee.x, knee.y, knee.z, x + ankle.x, ankle.y, ankle.z, x, ankle.y + 0.05, ankle.z + 0.12];
};
const LEGS = [...leg(-0.1), ...leg(0.1)];

/**
 * Toward the door the roof falls (the close-up: 1.06 m over the seat, 0.90 m over the sill 0.25 m out):
 * the head is held this much lower per metre it is out of the seat (m/m).
 */
const ROOF_SIDE = 0.8;
/**
 * The head never goes lower over the hips than half the torso (laid back at most 60 degrees): out by the
 * door the limit falls under the hips, and leaning past it bent a pulled driver back over the road, his
 * head jumping as `acos` ran to its end (verifier 3.12).
 */
const LEAN_FLOOR = 0.5;

/**
 * The torso turned back about the hips, as little as it takes, so that the head (`toHead`, from the hips
 * in the body's frame) is no higher than with the torso `seated` (laid back at the wheel) and the hips on
 * the seat, the hips now `risen` over it and the head `out` (m) of the seat toward the door: under the low
 * roof (verifier, 3.12: the pulled driver, bent forward by his clip, came upright on the seat and his head
 * went through the roof). Always back, the way the seated figure already lies: a head that the clip
 * carries forward over the hips is laid back too, so it never passes over the top under the roof (picking
 * the nearer side turned the torso over in one frame, the head 0.4-0.8 m, verifier 3.12). `w` how far it
 * holds (0 free, out of the door). A clearance constraint as in procedural animation's look-at and reach
 * limits, kept to one side so that it is continuous.
 */
export const underRoof = (chest: Quaternion, seated: Quaternion, toHead: Vector3, risen: number, out: number, w: number): Quaternion => {
  if (w <= 0) return chest;
  const cap = Math.max(LEAN_FLOOR * toHead.length(), toHead.applyRotationQuaternion(seated).y - risen - ROOF_SIDE * Math.max(0, out));
  const now = toHead.applyRotationQuaternion(chest);
  const r = Math.hypot(now.y, now.z);
  if (r <= cap) return chest;
  // In the body's y-z plane the head is `lean` from straight up (forward +), and must be at least `clear`
  // from it on the back side.
  const lean = Math.atan2(now.z, now.y);
  const clear = Math.acos(Math.max(-1, Math.min(1, cap / r)));
  const back = Math.min(0, -clear - lean);
  return Quaternion.RotationAxis(new Vector3(1, 0, 0), back * w).multiply(chest);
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
