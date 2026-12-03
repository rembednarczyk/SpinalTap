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
 * knees and the shins down to the heels on the floor. The arms keep the clip's (at the wheel).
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

/** How far (0..1 of `RECLINE`) the clip's `chest` bends the body forward itself: the recline gives way to it. */
export const forwardLean = (chest: Quaternion): number => Math.min(1, Math.max(0, chest.toEulerAngles().x / RECLINE));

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
