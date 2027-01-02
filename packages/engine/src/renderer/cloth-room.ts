import { type AbstractMesh, Bone, Matrix, type Mesh, type Skeleton, Vector3, VertexBuffer } from "../babylon";
import { DENT_FLAG, DENT_SCALE, LOOSE, MOST_ROOM, plainWeights } from "../npr/cloth-dent";
import { toonSourceOf } from "./model-library";
import { armBoneOf, isHeadBone } from "./model-rig";
import type { DentArm, GivingCloth } from "./upper-rig";

/*
 * Where a file's clothes may give way under an arm (`npr/cloth-dent.ts`), read once from its own body under them: how far
 * each vertex of the cloth is from the skin, level and in to the middle of the body.
 */

/** Cloth is kept this far off the skin (m); a skirt and trousers further: a thigh and a hip stepping out come nearer to them. */
const OFF_SKIN = 0.005;
const OFF_LEGS = 0.012;
/** ... and what is worn over them all further than either. */
const OFF_CLOTHES = 0.016;
/** ... and off those as they are, where they have no skin under them to be pressed in to (Seki from the generator, her belt). */
const OFF_WORN = 0.006;
/** ... looked for so far (m) up and down too: a belt lies between two rows of a jacket's points. */
const WORN_ROWS = [-0.03, -0.015, 0, 0.015, 0.03] as const;
/** A vertex with more of its weight than this on an arm is a sleeve's and does not give way. */
const SLEEVE = 0.3;
/** ... and with more than this on a leg it is a trouser leg's, not a skirt's. */
const TROUSERS = 0.5;
/** A collar stands: so near the neck's axis (m) cloth does not give way, from the second on it does; and from so far under the neck's joint up. Aiming, the forearms before the chest pressed a jacket's collar in through the nape. */
const COLLAR = [0.115, 0.15] as const;
const COLLAR_LOW = [0.1, 0.07] as const;
/** The skin is told in slices this high (m). */
const SLICE = 0.02;

export interface Skinned {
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
export class Skin {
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

  /** How far the skin is from (x, y, z) level towards (dx, dz); nothing within `most`: `most`. `over`: skin on the other side of the point too is in the way. */
  from(x: number, y: number, z: number, dx: number, dz: number, most: number, over = false): number {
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
      if (over || along > -OFF_SKIN) near = Math.min(near, along);
    }
    return near;
  }

  /** How far the cloth at (x, y, z) may give way level in to the middle of the body (m); `over`: none where the skin is out through it. */
  roomAt(x: number, y: number, z: number, [mx, mz]: readonly [number, number], over = false): number {
    const long = Math.hypot(mx - x, mz - z) || 1;
    const room = this.from(x, y, z, (mx - x) / long, (mz - z) / long, Math.min(long, MOST_ROOM + OFF_SKIN), over) - OFF_SKIN;
    return Math.max(0, Math.min(MOST_ROOM, room));
  }
}

const jointOf = (skeleton: Skeleton, name: RegExp): Vector3 | undefined => skeleton.bones.find((b) => name.test(b.name))?.getAbsoluteInverseBindMatrix().clone().invert().getTranslation();
const hipsOf = (skeleton: Skeleton): Vector3 | undefined => jointOf(skeleton, /_C_Hips$/);

const smooth = (from: number, to: number, v: number): number => {
  const s = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return s * s * (3 - 2 * s);
};

/** How much of its room the cloth at a place may use: none round the neck, where a collar stands, all of it away from there (0..1). */
export const offCollar = (neck: { readonly x: number; readonly y: number; readonly z: number } | undefined, x: number, y: number, z: number): number =>
  neck ? Math.max(smooth(COLLAR[0], COLLAR[1], Math.hypot(x - neck.x, z - neck.z)), 1 - smooth(-COLLAR_LOW[0], -COLLAR_LOW[1], y - neck.y)) : 1;

/** The middle of the body the cloth goes in to, level with the hips (the file's metres). */
export const middleOf = (skeleton: Skeleton): readonly [number, number] => {
  const at = hipsOf(skeleton);
  return at ? [at.x, at.z] : [0, 0];
};

const onArm = (skeleton: Skeleton): boolean[] =>
  skeleton.bones.map((bone) => {
    for (let b: Bone | null = bone; b; b = b.getParent()) if (armBoneOf(b.name) || isHeadBone(b.name)) return true;
    return false;
  });

const onLeg = (skeleton: Skeleton): boolean[] => skeleton.bones.map((bone) => /_(Upper|Lower)Leg$/.test(bone.name));

/** A wide sleeve is pressed to the arm this far at least (m). */
const MOST_THICK = 0.055;
/** ... and that of a jacket put on over it this far (m): its cuff stands off the hand. */
const MOST_WORN = 0.065;

const done = new WeakSet<object>();

/** The skin of the file's own meshes, in the space of its skeleton. */
export const skinOf = (meshes: readonly AbstractMesh[]): Skin => {
  const skin = new Skin();
  for (const m of meshes) {
    const s = toonSourceOf(m)?.source.part === "skin" ? read(m) : null;
    if (s) skin.add(s);
  }
  return skin;
};

/** The file's top and what is cut of it and worn over it (`shells`: a vest), told as the skin is. */
export const topOf = (meshes: readonly AbstractMesh[], shells: readonly AbstractMesh[]): Skin => {
  const top = new Skin();
  for (const m of [...meshes.filter((o) => toonSourceOf(o)?.source.part === "torso"), ...shells]) {
    const s = read(m);
    if (s) top.add(s);
  }
  return top;
};

/** Cloth on more than four bones a point (the generator's apron on chains) stays stiff: the dent is told in the first four's weights. */
export const isStiff = (mesh: AbstractMesh): boolean => mesh.isVerticesDataPresent(VertexBuffer.MatricesWeightsExtraKind);

/** How much of the way each vertex of a mesh goes with the top over it (0..1). */
export type Tucked = ReadonlyMap<AbstractMesh, Float32Array>;

/** The weights of cloth on `skeleton` with the room of each vertex it draws in them: `roomOf` tells it (m), a sleeve's is none and a trouser leg's no more than `onLegs`. */
const giving = (s: Skinned, skeleton: Skeleton, onLegs: number, roomOf: (x: number, y: number, z: number, v: number) => number): Float32Array => {
  const [arm, leg] = [onArm(skeleton), onLeg(skeleton)];
  const weights = plainWeights(s.weights);
  const neck = jointOf(skeleton, /_C_Neck$/);
  for (const v of new Set(Array.from(s.triangles))) {
    let [sleeve, trousers, sum] = [0, 0, 0];
    for (let k = v * 4; k < v * 4 + 4; k++) {
      sum += weights[k]!;
      if (arm[s.bones[k]!]) sleeve += weights[k]!;
      if (leg[s.bones[k]!]) trousers += weights[k]!;
    }
    if (sum <= 0) continue;
    const [x, y, z] = [s.at[v * 3]!, s.at[v * 3 + 1]!, s.at[v * 3 + 2]!];
    const room = sleeve > SLEEVE ? 0 : Math.max(0, roomOf(x, y, z, v)) * offCollar(neck, x, y, z);
    const by = (DENT_FLAG + DENT_SCALE * (trousers > TROUSERS ? Math.min(room, onLegs) : room)) / sum;
    for (let k = v * 4; k < v * 4 + 4; k++) weights[k]! *= by;
  }
  return weights;
};

/** Writes the room of every vertex of the clothes into its weights, once for the file's own geometry; what is `tucked` under the top may go right to the skin, or a hand pressed the top through it. */
export const readClothRoom = (meshes: readonly AbstractMesh[], skin: Skin, tucked: Tucked): void => {
  for (const mesh of meshes) {
    const part = toonSourceOf(mesh)?.source.part;
    const geometry = (mesh as Mesh).geometry;
    if (!geometry || !mesh.skeleton || done.has(geometry) || (part !== "torso" && part !== "legs") || isStiff(mesh)) continue;
    const s = read(mesh);
    if (!s) continue;
    done.add(geometry);
    const middle = middleOf(mesh.skeleton);
    const under = tucked.get(mesh);
    const weights = giving(s, mesh.skeleton, LOOSE[0], (x, y, z, v) => skin.roomAt(x, y, z, middle) + OFF_SKIN - (part === "legs" ? OFF_LEGS * (1 - (under?.[v] ?? 0)) : OFF_SKIN));
    mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, weights, false, 4);
  }
};

/** Whether what is worn on the skeleton may give way: it has the arms' rows after its bones (`DentRows`). */
export const hasDents = (skeleton: Skeleton): boolean => skeleton.bones.some((b) => b.name === DENTS[0]);

/** Everything the file's figure is made of but her hair, told as the skin is: what a garment put on over it meets first. */
export const wornOf = (meshes: readonly AbstractMesh[], skeleton: Skeleton): Skin => {
  const worn = new Skin();
  for (const m of meshes) {
    const s = m.skeleton === skeleton && toonSourceOf(m)?.source.part !== "hair" ? read(m) : null;
    if (s) worn.add(s);
  }
  return worn;
};

/**
 * The weights of a garment put on over a file's clothes (a jacket), with its room over them (G-2098): pressed in, it stays off what the clothes under it are pressed in to, and off those
 * themselves (`under`): a figure without skin under her clothes had the arm press it in through her belt and trousers in a walk (ADR-0132 E8s). Its hem goes by the legs and is no trouser leg for that.
 */
export const garmentRoom = (garment: Skinned, skeleton: Skeleton, skin: Skin, under: Skin): Float32Array => {
  const middle = middleOf(skeleton);
  return giving(garment, skeleton, Infinity, (x, y, z) => OFF_SKIN + Math.min(skin.roomAt(x, y, z, middle) - OFF_CLOTHES, ...WORN_ROWS.map((up) => under.roomAt(x, y + up, z, middle) - OFF_WORN)));
};

/** How thick the forearm is with its sleeve, from the line of the elbow and the wrist (m): most of its points are within it. `meshes`: the file's, or a garment's put on over them (`worn`). */
export const foreThick = (meshes: readonly AbstractMesh[], worn = false): number => {
  const off: number[] = [];
  for (const mesh of meshes) {
    const part = toonSourceOf(mesh)?.source.part;
    const s = mesh.skeleton && (worn || part === "torso" || part === "skin") ? read(mesh) : null;
    if (!s) continue;
    const weights = plainWeights(s.weights);
    const { bones } = mesh.skeleton!;
    const joint = (name: "lower" | "hand") => bones.findIndex((b) => armBoneOf(b.name)?.side === 0 && armBoneOf(b.name)?.joint === name);
    const [low, hand] = [joint("lower"), joint("hand")];
    if (low < 0 || hand < 0) continue;
    const [from, to] = [low, hand].map((i) => bones[i]!.getAbsoluteInverseBindMatrix().clone().invert().getTranslation()) as [Vector3, Vector3];
    const along = to.subtract(from).normalize();
    for (const v of new Set(Array.from(s.triangles))) {
      let own = 0;
      for (let k = v * 4; k < v * 4 + 4; k++) if (s.bones[k] === low) own += weights[k]!;
      if (own < 0.6) continue;
      const p = new Vector3(s.at[v * 3]!, s.at[v * 3 + 1]!, s.at[v * 3 + 2]!).subtractInPlace(from);
      off.push(p.subtract(along.scale(Vector3.Dot(p, along))).length());
    }
  }
  off.sort((a, b) => a - b);
  return Math.max(0.03, Math.min(worn ? MOST_WORN : MOST_THICK, off[Math.floor(off.length * 0.8)] ?? 0));
};

const DENTS = ["dent-left", "dent-right"] as const;
const row = new Matrix();
const wornPart = (mesh: AbstractMesh): boolean => ["torso", "legs"].includes(toonSourceOf(mesh)?.source.part ?? "");

/** The skeletons of a model's clothes: a file's face and body have one each. */
export const clothSkeletons = (meshes: readonly AbstractMesh[]): Skeleton[] => [...new Set(meshes.flatMap((m) => (wornPart(m) && m.skeleton ? [m.skeleton] : [])))];

/** The two rows of numbers after the bones of the clothes' skeletons the dent reads the arms from. */
export class DentRows implements GivingCloth {
  private readonly rows: readonly (readonly [Bone, Bone])[];
  /** How high the hips are (the file's metres). */
  private readonly hips: number;

  constructor(
    skeletons: readonly Skeleton[],
    private readonly middle: readonly [number, number],
  ) {
    const rowOf = (skeleton: Skeleton, name: string): Bone => skeleton.bones.find((b) => b.name === name) ?? new Bone(name, skeleton);
    this.hips = (skeletons[0] && hipsOf(skeletons[0])?.y) ?? 0;
    this.rows = skeletons.map((s) => [rowOf(s, DENTS[0]), rowOf(s, DENTS[1])]);
  }

  /** `kicked`: how far the figure is in a kick, 0..1. */
  set(arms: readonly [DentArm, DentArm], strength: number, turned: number, kicked = 0): void {
    for (const side of [0, 1] as const) {
      const { points: p, fore, hand } = arms[side];
      Matrix.FromValuesToRef(p[0]!, p[1]!, p[2]!, fore, p[3]!, p[4]!, p[5]!, hand, p[6]!, p[7]!, p[8]!, this.middle[side]!, side === 0 ? kicked : this.hips, 0, 0, side === 0 ? strength : turned, row);
      for (const bones of this.rows) bones[side].getLocalMatrix().copyFrom(row);
    }
  }
}
