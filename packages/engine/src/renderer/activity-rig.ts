import type { ActivityJoints } from "./activity-poses";
import { outBy } from "./arm-out";
import { HAND_LONG, armLean, leanLacking } from "./arm-room";
import { crouchOffset } from "./character-animation";
import type { CharacterRig } from "./character-rig";

/** Knee bend of the standing pose (character-animation.ts). */
const KNEE_REST = 0.04;

/**
 * Body offset that keeps the feet planted under the root for these legs and this lean, relative
 * to standing: a seated pose drops the hips and moves them back over the seat.
 */
export const plantedOffset = (rig: CharacterRig, j: ActivityJoints): { y: number; z: number } => {
  const rest = crouchOffset(rig, 0, KNEE_REST, 0);
  const thigh = (j.legLX + j.legRX) / 2;
  const knee = (j.kneeL + j.kneeR) / 2;
  const pose = crouchOffset(rig, thigh, knee, j.lean);
  return { y: pose.y - rest.y, z: pose.z - rest.z };
};

/**
 * How much further an arm of the pose leans out (radians) for the figure's clothes, as far as it hangs: the poses
 * are for bare hips (G-2011). None over a lap: the hands of a seated figure rest on it.
 */
const hangingLean = (rig: CharacterRig, armX: number, aside: number, elbow: number, legX: number): number => {
  // Down the arm and the forearm bent ahead, leant aside, then swung about x (`poseParts` in `crowd-pose.ts` turns them alike).
  const [along, bent] = [1 + (1 + HAND_LONG) * Math.cos(elbow), -(1 + HAND_LONG) * Math.sin(elbow)];
  const down = along * Math.cos(aside);
  const y = -down * Math.cos(armX) - bent * Math.sin(armX);
  return leanLacking(along * Math.sin(aside), y, bent * Math.cos(armX) - down * Math.sin(armX), armLean(rig, 0)) * Math.max(0, Math.cos(legX));
};

/** The arms alone of an activity's pose, by `w`. */
const applyActivityArms = (rig: CharacterRig, j: ActivityJoints, w: number): void => {
  const mix = (from: number, to: number): number => from + (to - from) * w;
  const armed = rig.aiming && rig.drawn > 0.5;
  // A hand holding an umbrella keeps holding it up (ADR-0041), and one on a long gun's fore-end stays there.
  if (!rig.leftHold && !(armed && rig.grip)) {
    rig.armL.rotation.x = mix(rig.armL.rotation.x, j.armLX - j.lean);
    rig.armL.rotation.z = mix(rig.armL.rotation.z, outBy(0, j.armLOut + hangingLean(rig, j.armLX, j.armLOut, j.elbowL, j.legLX)));
    rig.elbowL.rotation.x = mix(rig.elbowL.rotation.x, j.elbowL);
  }
  if (!armed) {
    rig.armR.rotation.x = mix(rig.armR.rotation.x, j.armRX - j.lean);
    rig.armR.rotation.z = mix(rig.armR.rotation.z, outBy(1, j.armROut + hangingLean(rig, j.armRX, j.armROut, j.elbowR, j.legRX)));
    rig.elbowR.rotation.x = mix(rig.elbowR.rotation.x, j.elbowR);
  }
};

/**
 * Lays an activity's pose over what the walk animation set this frame, by `w` (0..1). Run after
 * `animateRig` and before the retarget copies the rig onto an imported model. A drawn weapon
 * keeps its arm (a guard on watch holds the rifle where the aim put it). `arms`: how far the arms are in it, which
 * come down slower than the rest (`ARMS_DOWN_SECONDS`).
 */
export const applyActivityPose = (rig: CharacterRig, j: ActivityJoints, w: number, arms = w): void => {
  // The walk only opens the legs in a crouch, so the pose blends them from there (w = 0 leaves the walk's).
  // The rig's left is -X: a negative turn about Z opens the left leg (G-511).
  rig.legL.rotation.z += (-j.spread - rig.legL.rotation.z) * w;
  rig.legR.rotation.z += (j.spread - rig.legR.rotation.z) * w;
  // The walk never turns these: they rest at 0, so the pose scales them from there (and w = 0 puts them back).
  rig.head.rotation.y = j.headY * w;
  rig.head.rotation.z = j.headZ * w;
  if (arms > 0) applyActivityArms(rig, j, arms);
  if (w <= 0) return;
  const mix = (from: number, to: number): number => from + (to - from) * w;
  // Legs are relative to the leaning body, like the walk's.
  rig.legL.rotation.x = mix(rig.legL.rotation.x, j.legLX - j.lean);
  rig.legR.rotation.x = mix(rig.legR.rotation.x, j.legRX - j.lean);
  rig.kneeL.rotation.x = mix(rig.kneeL.rotation.x, j.kneeL);
  rig.kneeR.rotation.x = mix(rig.kneeR.rotation.x, j.kneeR);
  const offset = plantedOffset(rig, j);
  const breathe = Math.sin(rig.time * 1.7) * 0.006;
  rig.body.position.y = mix(rig.body.position.y, offset.y + breathe);
  rig.body.position.z = mix(rig.body.position.z, offset.z - j.back);
  rig.body.rotation.x = mix(rig.body.rotation.x, rig.stoop + j.lean);
  rig.body.rotation.y = mix(rig.body.rotation.y, j.twist);
  rig.head.rotation.x = mix(rig.head.rotation.x, j.headX - j.lean * 0.5);
};
