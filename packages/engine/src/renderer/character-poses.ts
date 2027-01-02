import { handWay } from "./hand-way";
import { Quaternion, Vector3 } from "../babylon";
import { bodyAimTurn } from "./aim-point";
import { outBy } from "./arm-out";
import { armLean, freeArm } from "./arm-room";
import { recoilBack } from "./clips/recoil";
import type { CharacterRig } from "./character-rig";
import { npcBlowEase } from "./melee-timing";
import { reloadDown, tickReload } from "./reload-motion";

/** Seconds to draw or holster the pistol (matches the simulation's DRAW_TIME). */
export const DRAW_SECONDS = 0.4;
/** Seconds the weapon stays up after a shot before dropping back to low ready. */
export const AIM_HOLD = 1.4;
/** How fast the weapon comes up to aim after a shot (the share of the way left, per second). */
export const AIM_RISE = 14;

export interface ArmPose {
  armX: number;
  armZ: number;
  elbowX: number;
}

export const mixPose = (a: ArmPose, b: ArmPose, t: number): ArmPose => ({
  armX: a.armX + (b.armX - a.armX) * t,
  armZ: a.armZ + (b.armZ - a.armZ) * t,
  elbowX: a.elbowX + (b.elbowX - a.elbowX) * t,
});

export const smooth = (t: number): number => t * t * (3 - 2 * t);

/**
 * Draws or holsters towards the weapon's state; on a ladder or pulling up onto a ledge (the
 * ladder pose, ADR-0021) both hands are on the rungs, so the weapon goes back in the holster
 * for the climb and comes out again after it. So it does while both hands are taken
 * (`handsBusy`: a takedown grab, a body on the shoulder; G-459).
 */
export const easeDrawn = (rig: CharacterRig, dt: number): void => {
  const target = rig.drawTarget && !handWay(rig).putsAway && handWay(rig).reaching !== "back" && !rig.handsBusy && !rig.emptyHand && rig.climbBlend < 0.5 ? 1 : 0;
  rig.drawn = rig.snapDraw ? target : rig.drawn + Math.sign(target - rig.drawn) * Math.min(Math.abs(target - rig.drawn), dt / DRAW_SECONDS);
  rig.snapDraw = false;
};

/**
 * Right arm of an armed character. Holstered it swings like anyone's; drawn it carries the
 * pistol at low ready (muzzle down and forward, the arm loose and swaying with the walk) and
 * comes up to aim after a shot, the left hand joining to support it. Drawing reaches for the
 * hip, then brings the pistol up; holstering plays the same backwards. The pistol swaps from
 * holster to hand at the middle of the move.
 */
export const poseWeaponArms = (rig: CharacterRig, swing: number, amount: number, dt: number, run = 0, aiming = 0): void => {
  easeDrawn(rig, dt);
  rig.aimHold = Math.max(0, rig.aimHold - dt);
  const aimTarget = rig.aimHold > 0 && rig.drawTarget ? 1 : 0;
  // Snap up to aim, ease back down.
  rig.aim += (aimTarget - rig.aim) * Math.min(1, dt * (aimTarget > rig.aim ? AIM_RISE : 3));
  // Aiming down sights (or an NPC in a fight) holds the weapon up as long as it lasts.
  if (rig.drawTarget) rig.aim = Math.max(rig.aim, Math.min(1, Math.max(0, aiming)));
  // An NPC's blow of the fists turns the chest up to 70° with the arm on it: the empty gun goes down for it, or it would point out to the side.
  const sw = rig.swing;
  if (sw?.nth !== undefined) rig.aim *= 1 - npcBlowEase(sw.elapsed, sw.windup, sw.recovery);

  const sway = Math.cos(rig.phase) * amount;
  const free: ArmPose = { ...freeArm(-swing, run), armZ: armLean(rig, run) };
  // To the holster at the hip, past the clothes: the same way out as the hanging arm.
  const reach: ArmPose = { armX: 0.12, armZ: armLean(rig, run), elbowX: -0.55 };
  // At a run the pistol is carried close to the chest, muzzle down, still moving with the stride.
  const lowReady: ArmPose = { armX: -0.32 + swing * (0.22 + 0.12 * run) - 0.1 * run, armZ: armLean(rig, run) - 0.12 - 0.12 * run, elbowX: -0.62 + sway * 0.12 - 0.55 * run };
  const aimed: ArmPose = { armX: -1.42 + Math.abs(sway) * 0.05, armZ: 0, elbowX: -0.05 };
  // Reloading: pistol down to the chest, tipped in, while the left hand fetches a magazine.
  tickReload(rig, dt);
  const reloading = reloadDown(rig);
  if (reloading > 0) rig.aim *= 1 - reloading;
  const chest: ArmPose = { armX: -0.55, armZ: -0.18, elbowX: -1.35 };
  const ready = mixPose(mixPose(lowReady, aimed, smooth(rig.aim)), chest, reloading);
  const d = rig.drawn;
  const pose = d < 0.5 ? mixPose(free, reach, smooth(d / 0.5)) : mixPose(reach, ready, smooth((d - 0.5) / 0.5));
  rig.armR.rotation.x = pose.armX;
  rig.armR.rotation.z = pose.armZ;
  rig.elbowR.rotation.x = pose.elbowX;
  rig.gunHand?.scaling.setAll(d >= 0.5 ? 1 : 0);
  rig.gunHip?.scaling.setAll(d >= 0.5 ? 0 : 1);

  if (reloading > 0 && !rig.leftHold) {
    rig.armL.rotation.x += (-1.05 - rig.armL.rotation.x) * reloading;
    rig.armL.rotation.z += (outBy(0, -0.5) - rig.armL.rotation.z) * reloading;
    rig.elbowL.rotation.x += (-1.5 - rig.elbowL.rotation.x) * reloading;
    return;
  }
  // Support hand under the pistol while aiming.
  const support = smooth(rig.aim) * (d >= 0.5 ? 1 : 0);
  if (support > 0 && !rig.leftHold) {
    rig.armL.rotation.x += (-1.3 - rig.armL.rotation.x) * support;
    rig.armL.rotation.z += (outBy(0, -0.42) - rig.armL.rotation.z) * support;
    rig.elbowL.rotation.x += (-0.42 - rig.elbowL.rotation.x) * support;
  }
};

/** The share of a stagger of `seconds` that throws the body back: a light blow's (0.3 s) was over in three frames, a wrist 35 cm in one (G-2052). */
const staggerHit = (seconds: number): number => Math.min(0.5, Math.max(0.15, 0.14 / seconds));

/** Knocked off balance: the body rocks back, the head snaps, the arms fly out, then it recovers. */
export const applyStagger = (rig: CharacterRig, dt: number): void => {
  if (rig.stagger <= 0) return;
  rig.stagger = Math.max(0, rig.stagger - dt);
  const t = 1 - rig.stagger / Math.max(1e-3, rig.staggerTotal);
  // Quick to hit, slow to recover.
  const hit = staggerHit(rig.staggerTotal);
  const k = t < hit ? smooth(t / hit) : 1 - smooth((t - hit) / (1 - hit));
  rig.body.rotation.x -= 0.32 * k;
  rig.body.rotation.z += 0.12 * k * Math.sin(rig.time * 9);
  rig.head.rotation.x -= 0.35 * k;
  rig.armR.rotation.z += outBy(1, 0.5 * k);
  rig.armL.rotation.z += outBy(0, 0.5 * k);
  rig.armR.rotation.x += 0.4 * k;
  rig.armL.rotation.x += 0.3 * k;
};

/** Shoulder to the pistol's grip, aimed (the rig's arm, m), to turn the gun's way back into a flip of the arm. */
const PISTOL_ARM = 0.6;
/** The aimed pose holds the pistol's barrel 5.8° below level (measured, with and without a dressed model): this lifts it. */
const PISTOL_LEVEL = Quaternion.RotationAxis(new Vector3(1, 0, 0), -Math.atan2(0.1006, 0.9949));

/**
 * The pistol raised to aim points at the aim point (`aim-point.ts`): the gun arm turns about the
 * shoulder from straight ahead to it, as far as it is aimed, and the supporting left arm with it.
 * Call once the arms are posed and the lean is out of them.
 */
export const pointPistol = (rig: CharacterRig): void => {
  if (!rig.aiming || rig.melee || rig.drawn < 0.5) return;
  const k = smooth(Math.min(1, Math.max(0, rig.aim)));
  // A shot's kick (`clips/recoil.ts`): the gun goes back, and in an outstretched arm that is a flip up.
  const flip = Quaternion.RotationAxis(new Vector3(1, 0, 0), -Math.atan2(recoilBack(rig), PISTOL_ARM));
  const turn = k > 0 ? bodyAimTurn(rig, PISTOL_LEVEL) : null;
  const aimed = turn ? Quaternion.Slerp(Quaternion.Identity(), turn, k) : Quaternion.Identity();
  // Both arms turn alike about the line of the shoulders, so the supporting hand stays on the grip.
  const q = aimed.multiply(flip);
  const arms = rig.leftHold ? [rig.armR] : [rig.armR, rig.armL];
  for (const arm of arms) {
    const own = Quaternion.FromEulerAngles(arm.rotation.x, arm.rotation.y, arm.rotation.z);
    arm.rotation.copyFrom(q.multiply(own).toEulerAngles());
  }
};
