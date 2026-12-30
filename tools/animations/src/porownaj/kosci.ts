import type { EntityId } from "../../../../packages/core/src/index.ts";
import { Matrix, Quaternion, type TransformNode, Vector3 } from "../../../../packages/engine/src/babylon.ts";
import { BONE, FULL_BONES, type FullBone, fullTurns } from "../../../../packages/engine/src/renderer/clips/full-clip.ts";
import type { fingerStage } from "../../../../packages/engine/test/finger-measure.ts";
import { readModelFile } from "../../../../packages/engine/test/game-models.ts";
import type { Take } from "./takes.ts";

/* The bones of a figure in the game's renderer beside those of its clip (G-2252): what `porownaj.run.ts` measures and the test of it holds. */

type Stage = ReturnType<typeof fingerStage>;
const D = 180 / Math.PI;
export const VRM: Record<FullBone, string> = {
  pelvis: "C_Hips", spine: "C_Spine", chest: "C_Chest", upperChest: "C_UpperChest", neck: "C_Neck", head: "C_Head",
  clavicleL: "L_Shoulder", upperL: "L_UpperArm", foreL: "L_LowerArm", handL: "L_Hand", clavicleR: "R_Shoulder", upperR: "R_UpperArm", foreR: "R_LowerArm", handR: "R_Hand",
  thighL: "L_UpperLeg", shinL: "L_LowerLeg", footL: "L_Foot", toesL: "L_ToeBase", thighR: "R_UpperLeg", shinR: "R_LowerLeg", footR: "R_Foot", toesR: "R_ToeBase",
};
const NEXT: Partial<Record<FullBone, FullBone>> = { upperL: "foreL", foreL: "handL", upperR: "foreR", foreR: "handR", thighL: "shinL", shinL: "footL", thighR: "shinR", shinR: "footR" };
const DOWN = new Vector3(0, -1, 0);
const swing = (a: Vector3, b: Vector3): Quaternion => Quaternion.FromUnitVectorsToRef(a, b, new Quaternion());
export const apart = (a: Quaternion, b: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(a, b)))) * D;
/** The bones' own turns in the file, by name. */
const fileTurns = (url: string): Map<string, Quaternion> => {
  const b = readModelFile(url);
  const long = new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(12, true);
  const { nodes } = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + long))) as { nodes: { name?: string; rotation?: [number, number, number, number] }[] };
  return new Map(nodes.flatMap((n) => (n.name ? [[n.name, new Quaternion(...(n.rotation ?? [0, 0, 0, 1]))] as const] : [])));
};
export const linear = (n: TransformNode, frame: Matrix): Matrix => {
  const m = n.computeWorldMatrix(true).multiply(Matrix.Invert(frame));
  const rows = [0, 4, 8].map((i) => new Vector3(m.m[i]!, m.m[i + 1]!, m.m[i + 2]!).normalize());
  return Matrix.FromValues(rows[0]!.x, rows[0]!.y, rows[0]!.z, 0, rows[1]!.x, rows[1]!.y, rows[1]!.z, 0, rows[2]!.x, rows[2]!.y, rows[2]!.z, 0, 0, 0, 0, 1);
};

const boneOf = (stage: Stage, id: EntityId) => (b: string): TransformNode => stage.scene.getTransformNodeByName(`e${id}-m-J_Bip_${b}`)!;

/** How the model's bones are bound, against the rig's body (`bound`), and from how the clip's figure is bound to that, for the turn asked of the model (`fit`). */
export const bindOf = (stage: Stage, id: EntityId, file: string): { readonly bound: Map<FullBone, Matrix>; readonly fit: Map<FullBone, Quaternion> } => {
  // As the file binds it, against the rig's body.
  const own = fileTurns(file);
  const rig = stage.views.rigOf(id)!;
  const bone = boneOf(stage, id);
  const all = rig.root.getDescendants(false).filter((n): n is TransformNode => n.name.startsWith(`e${id}-m-J_`));
  const now = all.map((n) => n.rotationQuaternion?.clone() ?? null);
  for (const n of all) n.rotationQuaternion = own.get(n.name.replace(`e${id}-m-`, ""))!.clone();
  const body = rig.body.computeWorldMatrix(true);
  const bound = new Map(FULL_BONES.map((b) => [b, linear(bone(VRM[b]), body)]));
  const place = (b: FullBone): Vector3 => Vector3.TransformCoordinates(bone(VRM[b]).computeWorldMatrix(true).getTranslation(), Matrix.Invert(body));
  /** From how the clip's figure is bound to how the model is, for the turn asked of the model. */
  const fit = new Map(FULL_BONES.map((b) => {
    const on = NEXT[b];
    if (on) return [b, swing(place(on).subtract(place(b)).normalize(), DOWN)];
    return [b, b.startsWith("hand") ? swing(new Vector3(b === "handL" ? -1 : 1, 0, 0), DOWN) : Quaternion.Identity()];
  }));
  all.forEach((n, i) => (n.rotationQuaternion = now[i]!));
  return { bound, fit };
};

/** How far each of `FULL_BONES` is off its clip's at a moment of a take (degrees); null where the game shows more than that clip. */
export const offClip = (stage: Stage, id: EntityId, take: Take, t: number, { bound, fit }: ReturnType<typeof bindOf>): number[] | null => {
  const rig = stage.views.rigOf(id)!;
  const s = take.source(t, rig);
  const of = s?.frame.full && fullTurns(s.frame.full);
  if (!s || !of) return null;
  const frame = rig.root.computeWorldMatrix(true);
  return FULL_BONES.map((b) => apart(s.frame.chest.multiply(of.turns[BONE[b]]!).multiply(fit.get(b)!), Quaternion.FromRotationMatrix(Matrix.Invert(bound.get(b)!).multiply(linear(boneOf(stage, id)(VRM[b]), frame)))));
};
