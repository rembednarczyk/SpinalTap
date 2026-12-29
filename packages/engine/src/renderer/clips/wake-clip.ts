import { WAKE_SCENE } from "@seki/core";
import { CLINIC_MATTRESS_TOP, EYE_HEIGHT } from "@seki/sim";
import { Quaternion, Vector3 } from "../../babylon";
import type { CharacterRig } from "../character-rig";
import { BODY_CLIPS } from "./body-clips.generated";
import { sampleBody } from "./body-sample";
import { RIG_LEG, poseLeg } from "./leg-pose";
import { poseArms } from "./pose-lay";

/*
 * The new game's first waking (decision of 17.12): Seki lies on the clinic's low mattress while the
 * picture comes back from a blur, then gets up with Mixamo's "Stand Up" (cut at 6.5 s, where she stands).
 * The clip gets up on the plane it lies on, the hips 0.8 m towards the feet, measured from where she
 * stands at its end (`hipsFrom: "last"`): the simulation keeps her there the whole time, the clip lays
 * her body behind. Lying, she is raised by the mattress; as she sits up (her feet on the floor past its
 * end) she comes down by its height, so that she stands on the floor. The FPP eye goes with her head.
 */

const smooth = (a: number, b: number, t: number): number => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Seconds of the clip at `t` s of the scene: its first frame while she lies, then on to its last. */
export const wakeClipTime = (t: number): number => Math.min(WAKE_SCENE.stand, Math.max(0, t - WAKE_SCENE.lie));

/** Seconds of the clip over which she comes down off the mattress: as she sits up, her feet going to the floor. */
export const WAKE_SINK = { from: 1.8, to: 3.4 } as const;

/** How high over the floor the clip's plane is at `t` s of the scene (m): the mattress's top lying, the floor once she sits. */
export const wakeLift = (t: number): number => CLINIC_MATTRESS_TOP * (1 - smooth(WAKE_SINK.from, WAKE_SINK.to, wakeClipTime(t)));

/** The blur over the picture at `t` s of the scene (1 at the start, 0 once it has come back). */
export const wakeBlur = (t: number): number => 1 - smooth(0, WAKE_SCENE.blur, t);

/** How much the FPP eye follows her head (1 through the scene, easing back to the standing eye over its last 0.4 s). */
export const wakeEyeWeight = (t: number): number => 1 - smooth(WAKE_SCENE.total - 0.4, WAKE_SCENE.total, t);

/** Lays the scene's frame at `t` s on the rig, after `animateRig` (the root stays upright where she will stand). */
export const poseWake = (rig: CharacterRig, t: number): void => {
  // As it was looked over, without every bone of the clip (`CharacterRig.full`).
  const f = { ...sampleBody(BODY_CLIPS.standUp, wakeClipTime(t), false), full: undefined };
  rig.root.position.y += wakeLift(t);
  const b = rig.body;
  const hip = new Vector3(0, rig.legL.position.y, 0);
  b.rotation.copyFrom(f.chest.toEulerAngles());
  b.position.copyFrom(hip.subtract(hip.applyRotationQuaternion(f.chest)).add(f.hips.scale(RIG_LEG)));
  rig.head.rotation.copyFrom(f.head.toEulerAngles());
  const unlean = Quaternion.Inverse(f.chest);
  poseLeg(rig.legL, rig.kneeL, [...f.legs], 0, 1, unlean, 1);
  poseLeg(rig.legR, rig.kneeR, [...f.legs], 12, 1, unlean, 1);
  for (const e of [rig.elbowL, rig.elbowR]) e.rotation.y = e.rotation.z = 0;
  poseArms(rig, f, 1, 1);
};

/** Where her eyes are on the posed rig and where they look (world): a little in front of the head, at its eye level standing. */
export const wakeEyeOf = (rig: CharacterRig): { readonly eye: Vector3; readonly look: Vector3 } => {
  rig.root.computeWorldMatrix(true);
  rig.body.computeWorldMatrix(true);
  const head = rig.head;
  head.computeWorldMatrix(true);
  const up = head.getDirection(Vector3.Up());
  const look = head.getDirection(Vector3.Forward());
  const eye = head.getAbsolutePosition().add(up.scale(EYE_HEIGHT - head.position.y)).add(look.scale(0.08));
  return { eye, look };
};

/** What the waking shows of the player the camera follows: her head's eye for the camera, the blur for the picture. */
export interface WakeSinks {
  wakeEye: { readonly eye: Vector3; readonly look: Vector3; readonly weight: number } | null;
  /** The blur over the picture (`GameplayFxState.wake`). */
  wake: number;
}

/** One frame of the camera's target's waking, after the characters were posed: `seconds` null when she is not waking. */
export const syncWake = (seconds: number | null, rig: CharacterRig | null, camera: Pick<WakeSinks, "wakeEye">, fx: Pick<WakeSinks, "wake">): void => {
  camera.wakeEye = seconds !== null && rig ? { ...wakeEyeOf(rig), weight: wakeEyeWeight(seconds) } : null;
  fx.wake = seconds === null ? 0 : wakeBlur(seconds);
};
