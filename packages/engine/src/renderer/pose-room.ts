import { type AbstractMesh, type Bone, type Skeleton, Vector3, VertexBuffer } from "../babylon";
import { isHeadBone } from "./bone-names";

/**
 * How far past its box at rest a mesh gets, across, up and ahead or behind (m in the file's own size, G-2131), the same on
 * either side, so the see-through ones are sorted as they were. `easy`: while its figure stands, walks, runs and goes about
 * its day, as nearly all on a street do (measured 0.03, 0.02 and 0.82 m for the body, 0.03, 0.06 and 0.16 for the head, 0.19,
 * 0.08 and 0.27 for hair on its springs). `wide`: in anything else it does (`figure-room.ts`), a kick, a fall or a car's
 * throw, which turns it about its hips (0.40, 0.32 and 1.04 m for the body, 0.05, 0.07 and 0.16 for the head). `parts` is the figure built of parts, which
 * stands in while its file is on the way and swings its umbrella, its bag and its gun with it (1.05, 0.82 and 1.22 m, and
 * 2.70, 1.62 and 1.86 at a car).
 */
const ROOM = {
  body: { easy: new Vector3(0.05, 0.1, 0.85), wide: new Vector3(0.45, 0.45, 1.15) },
  head: { easy: new Vector3(0.05, 0.08, 0.165), wide: new Vector3(0.1, 0.12, 0.25) },
  hair: { easy: new Vector3(0.25, 0.2, 0.35), wide: new Vector3(0.25, 0.2, 0.35) },
  // Hair in one box with what the neck carries (Seki's and her ports, ADR-0132 E8s): leaned with the body, swung on its springs.
  mane: { easy: new Vector3(0.25, 0.2, 0.85), wide: new Vector3(0.45, 0.45, 1.15) },
  parts: { easy: new Vector3(1.15, 0.9, 1.35), wide: new Vector3(2.9, 1.8, 2.05) },
} as const;
type RoomOf = keyof typeof ROOM;

const BY_BONES = [
  [VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind],
  [VertexBuffer.MatricesIndicesExtraKind, VertexBuffer.MatricesWeightsExtraKind],
] as const;

/** What a bone carries: a lock of hair, the head it hangs on, or the body under it. */
const partOf = (bone: Bone): RoomOf => {
  let hair = false;
  for (let at: Bone | null = bone; at; at = at.getParent()) {
    if (isHeadBone(at.name)) return hair ? "hair" : "head";
    hair ||= /hair/i.test(at.name);
  }
  return "body";
};

/** What of the figure a mesh is of: the head or its hair when nothing else carries any vertex of it. */
const roomOf = (mesh: AbstractMesh): RoomOf => {
  const parts = mesh.skeleton!.bones.map(partOf);
  const by = new Set<RoomOf | undefined>();
  for (const [joints, weights] of BY_BONES) {
    const at = mesh.getVerticesData(joints);
    mesh.getVerticesData(weights)?.forEach((w, i) => w > 0 && by.add(parts[at?.[i] ?? 0]));
  }
  return by.has("body") || by.size === 0 ? "body" : by.has("hair") ? "hair" : "head";
};

/** The meshes hung on a skeleton that have room, and whether it is the easy one now. */
interface Hung {
  easy: boolean;
  readonly meshes: Map<AbstractMesh, RoomOf>;
}
const hung = new WeakMap<Skeleton, Hung>();
const hang = (mesh: AbstractMesh, of: RoomOf): Hung => {
  const on = hung.get(mesh.skeleton!) ?? { easy: false, meshes: new Map<AbstractMesh, RoomOf>() };
  hung.set(mesh.skeleton!, on);
  on.meshes.set(mesh, of);
  mesh.onDisposeObservable.addOnce(() => on.meshes.delete(mesh));
  return on;
};

const widen = (mesh: AbstractMesh, by: Vector3): void => {
  const { minimum, maximum } = mesh.getBoundingInfo();
  mesh.buildBoundingInfo(minimum.subtract(by), maximum.add(by), mesh.worldMatrixFromCache);
};

/** Widens the box of a skinned mesh, as it is at rest, by what its figure's poses take. Once, as it is made: nothing measures it again. */
export const roomToMove = (mesh: AbstractMesh, of: RoomOf = roomOf(mesh)): void => {
  widen(mesh, ROOM[of][hang(mesh, of).easy ? "easy" : "wide"]);
};

/** A copy of a mesh with room, whose box it has taken over, has the same on its own skeleton. */
export const roomAsOf = (copy: AbstractMesh, from: AbstractMesh): void => {
  const of = hung.get(from.skeleton!)?.meshes.get(from);
  if (of) hang(copy, of);
};

/** Gives the meshes on a figure's skeleton the easy room or the wide one; nothing to do as long as it is the one they have. */
export const setRoom = (skeleton: Skeleton, easy: boolean): void => {
  const on = hung.get(skeleton);
  if (!on || on.easy === easy) return;
  on.easy = easy;
  for (const [mesh, of] of on.meshes) widen(mesh, ROOM[of].easy.subtract(ROOM[of].wide).scaleInPlace(easy ? 1 : -1));
};

/** The skeletons a figure's meshes hang on, each once. */
export const skeletonsOf = (meshes: readonly AbstractMesh[]): Skeleton[] => [...new Set(meshes.flatMap((m) => m.skeleton ?? []))];

/**
 * One box, room and all, for the body of a loaded file and all that hangs on its skeleton: the room is measured on a body of
 * one mesh, whose box has the whole figure in it, and boots or trousers in a box of their own left it at a step aside, the
 * hair at a turn (ADR-0132 E7). A VRoid file's body is one mesh, with the face and the hair on skeletons of their own, so
 * nothing of it changes.
 */
export const shareBodyBox = (meshes: readonly AbstractMesh[]): void => {
  for (const skeleton of skeletonsOf(meshes)) {
    const on = hung.get(skeleton)?.meshes;
    const of = new Set(on?.values());
    if (!on || !of.has("body")) continue;
    const boxes = [...on.keys()].map((mesh) => mesh.getBoundingInfo());
    const lo = boxes.reduce((least, { minimum }) => Vector3.Minimize(least, minimum), boxes[0]!.minimum);
    const hi = boxes.reduce((most, { maximum }) => Vector3.Maximize(most, maximum), boxes[0]!.maximum);
    for (const mesh of on.keys()) {
      mesh.buildBoundingInfo(lo, hi, mesh.worldMatrixFromCache);
      on.set(mesh, of.has("hair") ? "mane" : "body");
    }
  }
};
