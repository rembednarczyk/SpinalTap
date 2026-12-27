import { type AbstractMesh, Bone, Matrix, type Mesh, type Skeleton, Vector3, VertexBuffer } from "../babylon";
import { DENT_FLAG, DENT_SCALE, MOST_ROOM } from "../npr/cloth-dent";
import { toonSourceOf } from "./model-library";
import { armBoneOf, isHeadBone } from "./model-rig";

/*
 * Where a file's clothes may give way under an arm (`npr/cloth-dent.ts`), read once from its own body under them: how far
 * each vertex of the cloth is from the skin, level and in to the middle of the body.
 */

/** Cloth is kept this far off the skin (m). */
const OFF_SKIN = 0.005;
/** A vertex with more of its weight than this on an arm is a sleeve's and does not give way. */
const SLEEVE = 0.3;
/** The skin is told in slices this high (m). */
const SLICE = 0.02;

interface Skinned {
  readonly at: ArrayLike<number>;
  readonly bones: ArrayLike<number>;
  readonly weights: ArrayLike<number>;
  readonly triangles: ArrayLike<number>;
}
const read = (mesh: AbstractMesh): Skinned | null => {
  const at = mesh.getVerticesData(VertexBuffer.PositionKind);
  const bones = mesh.getVerticesData(VertexBuffer.MatricesIndicesKind);
  const weights = mesh.getVerticesData(VertexBuffer.MatricesWeightsKind);
  const triangles = mesh.getIndices();
  return at && bones && weights && triangles ? { at, bones, weights, triangles } : null;
};

/** The skin's triangles by the slices they cross. */
class Skin {
  private readonly slices = new Map<number, number[][]>();

  add({ at, triangles }: Skinned): void {
    for (let i = 0; i < triangles.length; i += 3) {
      const t = [0, 1, 2].flatMap((k) => [0, 1, 2].map((c) => at[triangles[i + k]! * 3 + c]!));
      const [lo, hi] = [Math.min(t[1]!, t[4]!, t[7]!), Math.max(t[1]!, t[4]!, t[7]!)];
      for (let s = Math.floor(lo / SLICE); s <= Math.floor(hi / SLICE); s++) {
        const slice = this.slices.get(s);
        if (slice) slice.push(t);
        else this.slices.set(s, [t]);
      }
    }
  }

  /** How far the skin is from (x, y, z) level towards (dx, dz); nothing within `most`: `most`. */
  from(x: number, y: number, z: number, dx: number, dz: number, most: number): number {
    let near = most;
    for (const t of this.slices.get(Math.floor(y / SLICE)) ?? []) {
      const cut: number[] = [];
      for (let k = 0; k < 9; k += 3) {
        const n = (k + 3) % 9;
        const [ya, yb] = [t[k + 1]! - y, t[n + 1]! - y];
        if (ya < 0 === yb < 0) continue;
        const s = ya / (ya - yb);
        cut.push(t[k]! + (t[n]! - t[k]!) * s - x, t[k + 2]! + (t[n + 2]! - t[k + 2]!) * s - z);
      }
      if (cut.length < 4) continue;
      const [ax, az, bx, bz] = cut as [number, number, number, number];
      // Across the way in, then along it.
      const [ca, cb] = [ax * dz - az * dx, bx * dz - bz * dx];
      if (ca < 0 === cb < 0) continue;
      const s = ca / (ca - cb);
      const along = (ax + (bx - ax) * s) * dx + (az + (bz - az) * s) * dz;
      if (along > -OFF_SKIN) near = Math.min(near, along);
    }
    return near;
  }
}

/** The middle of the body the cloth goes in to, level with the hips (the file's metres). */
const middleOf = (skeleton: Skeleton): readonly [number, number] => {
  const hips = skeleton.bones.find((b) => /_C_Hips$/.test(b.name));
  const at = hips?.getAbsoluteInverseBindMatrix().clone().invert().getTranslation();
  return at ? [at.x, at.z] : [0, 0];
};

const onArm = (skeleton: Skeleton): boolean[] =>
  skeleton.bones.map((bone) => {
    for (let b: Bone | null = bone; b; b = b.getParent()) if (armBoneOf(b.name) || isHeadBone(b.name)) return true;
    return false;
  });

/** A wide sleeve is pressed to the arm this far at least (m). */
const MOST_THICK = 0.055;

const done = new WeakSet<object>();

/** Writes the room of every vertex of the clothes into its weights, once for the file's own geometry. */
export const readClothRoom = (meshes: readonly AbstractMesh[]): void => {
  const skin = new Skin();
  for (const m of meshes) {
    const s = toonSourceOf(m)?.source.part === "skin" ? read(m) : null;
    if (s) skin.add(s);
  }
  for (const mesh of meshes) {
    const part = toonSourceOf(mesh)?.source.part;
    const geometry = (mesh as Mesh).geometry;
    if (!geometry || !mesh.skeleton || done.has(geometry) || (part !== "torso" && part !== "legs")) continue;
    const s = read(mesh);
    if (!s) continue;
    done.add(geometry);
    const arm = onArm(mesh.skeleton);
    const [mx, mz] = middleOf(mesh.skeleton);
    const weights = Float32Array.from(s.weights);
    for (const v of new Set(Array.from(s.triangles))) {
      const [x, y, z] = [s.at[v * 3]!, s.at[v * 3 + 1]!, s.at[v * 3 + 2]!];
      let sleeve = 0;
      let sum = 0;
      for (let k = v * 4; k < v * 4 + 4; k++) {
        sum += weights[k]!;
        if (arm[s.bones[k]!]) sleeve += weights[k]!;
      }
      if (sleeve > SLEEVE || sum <= 0) continue;
      const long = Math.hypot(mx - x, mz - z) || 1;
      const room = Math.min(MOST_ROOM, skin.from(x, y, z, (mx - x) / long, (mz - z) / long, Math.min(long, MOST_ROOM + OFF_SKIN)) - OFF_SKIN);
      if (room <= 0.001) continue;
      const by = (DENT_FLAG + DENT_SCALE * room) / sum;
      for (let k = v * 4; k < v * 4 + 4; k++) weights[k]! *= by;
    }
    mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, weights, false, 4);
  }
};

/** How thick the file's forearm is with its sleeve, from the line of the elbow and the wrist (m): most of its points are within it. */
export const foreThick = (meshes: readonly AbstractMesh[]): number => {
  const off: number[] = [];
  for (const mesh of meshes) {
    const part = toonSourceOf(mesh)?.source.part;
    const s = mesh.skeleton && (part === "torso" || part === "skin") ? read(mesh) : null;
    if (!s) continue;
    const { bones } = mesh.skeleton!;
    const joint = (name: "lower" | "hand") => bones.findIndex((b) => armBoneOf(b.name)?.side === 0 && armBoneOf(b.name)?.joint === name);
    const [low, hand] = [joint("lower"), joint("hand")];
    if (low < 0 || hand < 0) continue;
    const [from, to] = [low, hand].map((i) => bones[i]!.getAbsoluteInverseBindMatrix().clone().invert().getTranslation()) as [Vector3, Vector3];
    const along = to.subtract(from).normalize();
    for (const v of new Set(Array.from(s.triangles))) {
      let own = 0;
      for (let k = v * 4; k < v * 4 + 4; k++) if (s.bones[k] === low) own += s.weights[k]!;
      if (own < 0.6) continue;
      const p = new Vector3(s.at[v * 3]!, s.at[v * 3 + 1]!, s.at[v * 3 + 2]!).subtractInPlace(from);
      off.push(p.subtract(along.scale(Vector3.Dot(p, along))).length());
    }
  }
  off.sort((a, b) => a - b);
  return Math.max(0.03, Math.min(MOST_THICK, off[Math.floor(off.length * 0.8)] ?? 0));
};

/** An arm as the cloth meets it, in the skeleton's space: from the elbow to the wrist and on to the knuckles, so thick (m). */
export interface DentArm {
  readonly points: Float32Array;
  readonly fore: number;
  readonly hand: number;
}

const row = new Matrix();
const wornPart = (mesh: AbstractMesh): boolean => ["torso", "legs"].includes(toonSourceOf(mesh)?.source.part ?? "");

/** The two rows of numbers after the bones of the clothes' skeletons the dent reads the arms from. */
export class DentRows {
  private readonly rows: readonly (readonly [Bone, Bone])[];
  private readonly middle: readonly [number, number];

  constructor(meshes: readonly AbstractMesh[]) {
    // A file's face and body have a skeleton each.
    const skeletons = [...new Set(meshes.flatMap((m) => (wornPart(m) && m.skeleton ? [m.skeleton] : [])))];
    this.middle = skeletons[0] ? middleOf(skeletons[0]) : [0, 0];
    const rowOf = (skeleton: Skeleton, name: string): Bone => skeleton.bones.find((b) => b.name === name) ?? new Bone(name, skeleton);
    this.rows = skeletons.map((s) => [rowOf(s, "dent-left"), rowOf(s, "dent-right")]);
  }

  /** The arms, and how far the cloth gives way to them (0..1). */
  set(arms: readonly [DentArm, DentArm], strength: number): void {
    for (const side of [0, 1] as const) {
      const { points: p, fore, hand } = arms[side];
      Matrix.FromValuesToRef(p[0]!, p[1]!, p[2]!, fore, p[3]!, p[4]!, p[5]!, hand, p[6]!, p[7]!, p[8]!, this.middle[side]!, 0, 0, 0, strength, row);
      for (const bones of this.rows) bones[side].getLocalMatrix().copyFrom(row);
    }
  }
}
