import type { GrabPhase } from "@seki/core";
import { crouchOffset } from "./character-animation";
import type { CharacterRig } from "./character-rig";
import { smooth } from "./character-poses";
import { type JointPose, type MutablePose, mixPose } from "./joint-pose";

/**
 * The player's side of the takedown grab (ADR-0075 stage 2) as joint targets of the rig, like the
 * knockout poses (G-449). Pure: each pose is a function of the rig's build, the phase and the
 * seconds into it. The target held moves as Mixamo's "Stealth Assassination" (`clips/takedown-clips`,
 * ADR-0125 etap 3c).
 *
 * - hold: the player behind the target, the right forearm across its throat, the left hand on
 *   the back of its head (the arms are put there by `grab-clip`);
 * - choke: over `CHOKE_TIME` the player goes down on one knee with the target sinking onto its knees;
 * - kill: a short struggle, the neck snapped (`SNAP`, a wrench of the player's shoulders), then
 *   down on one knee the same way.
 */

/** The target is pulled this far in front of the player, metres between the roots (ADR-0075). */
export const GRAB_PULL = 0.45;
/** Seconds the choke and the kill take in the picture (TAKEDOWN_TIME without Quick Takedown). */
export const CHOKE_TIME = 1.2;
export const KILL_TIME = 1.2;
/** When the neck snaps in the kill, seconds; the body is limp `LIMP` later. */
export const SNAP = 0.4;
export const SNAP_TURN = 0.12;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

/** The player standing up into the hold, leaning a little over the target, the head turned to its side. */
const holdingUp = (t: number): JointPose => {
  const brace = Math.sin(t * 5.3 + 1) * 0.03;
  return {
    x: 0,
    y: 0,
    z: 0,
    pitch: 0.06 + brace,
    yaw: 0,
    roll: 0,
    thighL: -0.3,
    thighR: 0.2,
    kneeL: 0.3,
    kneeR: 0.15,
    armLX: -1.6,
    armLZ: -0.3,
    armLY: 0,
    armRX: -1.3,
    armRZ: 0.6,
    armRY: 0,
    elbowL: -1.3,
    elbowR: -1.8,
    headX: 0.1,
    headY: -0.45,
  };
};

/**
 * Down on one knee behind the kneeling target, leaning over it. The front thigh and the lean
 * together keep her left hip bent by under 70°: past that the thigh goes through the front of a
 * short skirt (`seki.vrm`, G-514). The body sits high enough for the front foot to stay on the ground.
 */
const holdingDown = (rig: CharacterRig): JointPose => {
  const lean = 0.15;
  const drop = crouchOffset(rig, -0.7, 1.45, lean);
  return { ...holdingUp(0), y: drop.y, z: drop.z, pitch: lean, thighL: -1 - lean, thighR: -0.2 - lean, kneeL: 0.8, kneeR: 1.9, headX: 0.35 };
};

const HOLDING_MIX: MutablePose = { ...holdingUp(0) };

/** Where the player is `t` seconds into `phase`. */
export const holderPose = (rig: CharacterRig, phase: GrabPhase, t: number): JointPose => {
  const up = holdingUp(t);
  if (phase === "hold") return up;
  const sink = phase === "choke" ? smooth(clamp01((t - 0.2) / (CHOKE_TIME - 0.2))) : smooth(clamp01((t - SNAP - SNAP_TURN) / (KILL_TIME - SNAP - SNAP_TURN - 0.1)));
  const pose = mixPose(up, holdingDown(rig), sink, HOLDING_MIX) as MutablePose;
  if (phase === "kill") {
    // The snap: the shoulders wrench round to the left and back.
    const wrench = Math.sin(Math.PI * clamp01((t - SNAP + 0.05) / (SNAP_TURN + 0.15)));
    pose.yaw -= 0.3 * wrench;
    pose.pitch -= 0.08 * wrench;
  }
  return pose;
};
