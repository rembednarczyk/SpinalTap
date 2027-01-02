import type { EntityId, Transform } from "@seki/core";
import { type TransformNode, Vector3 } from "../src/babylon";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import type { CharacterDescriptor } from "../src/renderer/character-views";
import { legOver } from "../src/renderer/clips/ground";
import { STAND, fingerStage } from "./finger-measure";

/*
 * The dressed model about crouched as the game poses it (ADR-0145 stage 5a), for the tests: where its hips, knees,
 * ankles and toes are in the world and how high its boots are, frame by frame.
 */

/** As the game's Seki walks crouched, m/s. */
export const CROUCHED = 1.75;
export const DEG = Math.PI / 180;
const BONES = ["C_Hips", "L_LowerLeg", "R_LowerLeg", "L_Foot", "R_Foot", "L_ToeBase", "R_ToeBase", "C_Head"] as const;
export const [HIPS, KNEE_L, KNEE_R, ANKLE_L, ANKLE_R, TOE_L, TOE_R, HEAD] = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export interface Frame {
  readonly t: number;
  readonly yaw: number;
  /** In the world (m), by the numbers above. */
  readonly joints: readonly Vector3[];
  /** How high the lowest point of each boot is (m). */
  readonly boots: readonly [number, number];
}
/** What the simulation tells of a moment; `way`: where it goes against the way it faces (radians, to its right positive). */
export type Told = Partial<Omit<Transform, "position">> & { readonly way?: number };

export const SEKI: CharacterDescriptor = { kind: "heroine" };

/** From 0 to 1 in `over` seconds from `at` on, slow at both ends, as a hand moves the mouse. */
export const swept = (t: number, at: number, over: number): number => {
  const k = Math.min(1, Math.max(0, (t - at) / over));
  return k * k * (3 - 2 * k);
};

/** A figure on a stage of its own, `fps` frames a second. */
export const crouchCourse = async (who: CharacterDescriptor = SEKI, armed = false) => {
  const id = 1 as EntityId;
  const stage = fingerStage(() => id);
  stage.views.spawn(id, who, STAND);
  await stage.ready();
  const rig = stage.views.rigOf(id)!;
  setWeaponDrawn(rig, armed, true);
  const nodes = BONES.map((b) => rig.root.getDescendants(false).find((n): n is TransformNode => n.name.endsWith(`J_Bip_${b}`))!);
  const at = new Vector3();
  const step = (told: Told, dt: number): Omit<Frame, "t"> => {
    const { way = 0, ...rest } = told;
    const yaw = told.yaw ?? 0;
    at.addInPlaceFromFloats(Math.sin(yaw + way) * (told.speed ?? 0) * dt, (told.air ?? 0) * dt, Math.cos(yaw + way) * (told.speed ?? 0) * dt);
    if (told.air === undefined) at.y = 0;
    stage.cam.set(at.x, 1.6, at.z - 4);
    stage.views.move(id, { ...STAND, ...rest, position: { x: at.x, y: at.y, z: at.z } } as Transform);
    stage.views.update(dt);
    rig.root.computeWorldMatrix(true);
    return { yaw, joints: nodes.map((n) => n.computeWorldMatrix(true).getTranslation().clone()), boots: [legOver(rig, 0).boot, legOver(rig, 1).boot] };
  };
  /** `told` for so many seconds after `before` of them that are not looked at; the last of those is the first of the frames. */
  const go = (fps: number, seconds: number, told: (t: number) => Told, before = 1.5): Frame[] => {
    const out: Frame[] = [];
    for (let i = -Math.round(before * fps); i < Math.round(seconds * fps); i++) {
      const frame = { t: i / fps, ...step(told(i / fps), 1 / fps) };
      if (i >= -1) out.push(frame);
    }
    return out;
  };
  return { rig, stage, id, at, step, go, close: () => stage.scene.getEngine().dispose() };
};
export type Course = Awaited<ReturnType<typeof crouchCourse>>;

/** How far joint `j` goes in each frame (m). */
export const goes = (f: readonly Frame[], j: number): number[] => f.slice(1).map((q, i) => Vector3.Distance(q.joints[j]!, f[i]!.joints[j]!));
/** The same along the ground only. */
export const slides = (f: readonly Frame[], j: number): number[] => f.slice(1).map((q, i) => Math.hypot(q.joints[j]!.x - f[i]!.joints[j]!.x, q.joints[j]!.z - f[i]!.joints[j]!.z));
/** How much faster or another way joint `j` goes than the frame before (m a frame). */
export const jolts = (f: readonly Frame[], j: number): number[] => f.slice(2).map((q, i) => q.joints[j]!.subtract(f[i + 1]!.joints[j]!).subtractInPlace(f[i + 1]!.joints[j]!).addInPlace(f[i]!.joints[j]!).length());
/** How far a boot goes over the ground in each frame: of its heel and its toes the one that stands. */
export const bootSlides = (f: readonly Frame[], side: 0 | 1): number[] => {
  const [heel, toes] = [slides(f, ANKLE_L + side), slides(f, TOE_L + side)];
  return heel.map((v, i) => Math.min(v, toes[i]!));
};
