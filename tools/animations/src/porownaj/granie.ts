import type { EntityId, Transform } from "../../../../packages/core/src/index.ts";
import { type AbstractMesh, type TransformNode, Vector3 } from "../../../../packages/engine/src/babylon.ts";
import { fullShown } from "../../../../packages/engine/src/renderer/clips/full-pose.ts";
import { setWeaponDrawn } from "../../../../packages/engine/src/renderer/character-animation.ts";
import { STAND, type fingerStage } from "../../../../packages/engine/test/finger-measure.ts";
import { lowest } from "./stopy.ts";
import { FISTS, UNARMED, type Take } from "./takes.ts";

/* The takes played on the heroine without a picture (G-2252), for `uwagi.run.ts` and the test of her heights. */

type Stage = ReturnType<typeof fingerStage>;
/** A picture of a take: the heights over the ground (cm) of the joints of the hips and the head and of the boots' lowest corners (`NaN` where nobody asked), and where in the clip it is. */
export interface Picture {
  readonly t: number;
  readonly clip: number | null;
  readonly head: number;
  readonly hips: number;
  readonly boots: readonly [number, number];
  /** The hands, left and right: `undefined` where nobody asked (`hands`). */
  readonly hands?: readonly [HandDown, HandDown];
}
export interface HandDown {
  /** How much of the weight the clip has on it (0..1). */
  readonly holds: number;
  /** Its lowest corner (cm), the wrist's place on the ground (cm) and bend (degrees), and how far the palm is off level (degrees). */
  readonly low: number;
  readonly at: readonly [number, number];
  readonly wrist: number;
  readonly palm: number;
}
const D = 180 / Math.PI;
const angle = (a: Vector3, b: Vector3): number => Math.acos(Math.min(1, Math.max(-1, Vector3.Dot(a.normalize(), b.normalize())))) * D;
const placeOf = (id: EntityId): Transform["position"] => ({ x: id * 10, y: 0, z: 0 });
/** The heroine for a take, ten metres from the next. */
export const dressHer = (stage: Stage, id: EntityId, take: Take): void => {
  stage.views.spawn(id, { kind: "heroine" } as never, { ...STAND, position: placeOf(id) });
  stage.views.setAppearance(id, take.fists ? FISTS : UNARMED);
};
/** She does a take, `fps` pictures a second (thirty before it). */
export const playTake = (stage: Stage, id: EntityId, take: Take, fps: number, corners: "boots" | "hands" | "none" = "boots", from = 0, seconds = take.seconds): Picture[] => {
  const rig = stage.views.rigOf(id)!;
  if (!take.fists) setWeaponDrawn(rig, false, true);
  let z = 0;
  const step = (t: number, dt: number): void => {
    const doing = take.doing(t);
    z += (doing.speed ?? 0) * dt;
    stage.cam.set(id * 10, 1.6, z - 4);
    stage.views.move(id, { ...STAND, ...doing, position: { ...placeOf(id), z } } as Transform);
    stage.views.update(dt);
  };
  for (let t = -take.before; t < -1 / 60; t += 1 / 30) step(t, 1 / 30);
  take.start?.(rig);
  const meshes = stage.scene.meshes.filter((m): m is AbstractMesh => m.name.startsWith(`e${id}-m-`) && m.getTotalVertices() > 0 && m.isEnabled());
  const high = (bone: string): number => stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_${bone}`)!.computeWorldMatrix(true).getTranslation().y * 100;
  const node = (bone: string): TransformNode => stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_${bone}`)!;
  const spot = (bone: string): Vector3 => node(bone).computeWorldMatrix(true).getTranslation();
  // The palm's level is told from three joints of the hand, whose knuckles and wrist lie flat as bound.
  const handOf = (side: 0 | 1): HandDown => {
    const k = side ? "R" : "L";
    const [fore, wrist, middle, index, little] = [spot(`${k}_LowerArm`), spot(`${k}_Hand`), spot(`${k}_Middle1`), spot(`${k}_Index1`), spot(`${k}_Little1`)] as [Vector3, Vector3, Vector3, Vector3, Vector3];
    const flat = angle(Vector3.Cross(middle.subtract(wrist), index.subtract(little)), Vector3.Up());
    return { holds: fullShown(rig)?.holds[side] ?? 0, low: lowest(meshes, "hand", k)[1], at: [(wrist.x - id * 10) * 100, wrist.z * 100], wrist: angle(wrist.subtract(fore), middle.subtract(wrist)), palm: Math.min(flat, 180 - flat) };
  };
  return Array.from({ length: Math.round(seconds * fps) }, (_, i) => i / fps).flatMap((t) => {
    step(t, 1 / fps);
    if (t < from) return [];
    rig.root.computeWorldMatrix(true);
    return { ...(corners === "hands" ? { hands: [handOf(0), handOf(1)] as const } : {}), t, clip: take.source(t, rig)?.t ?? null, head: high("C_Head"), hips: high("C_Hips"), boots: corners === "boots" ? [lowest(meshes, "foot", "L")[1], lowest(meshes, "foot", "R")[1]] : [NaN, NaN] };
  });
};
