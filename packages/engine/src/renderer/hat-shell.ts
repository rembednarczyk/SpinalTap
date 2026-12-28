import { type AbstractMesh, type Bone, Matrix, type Mesh, type TransformNode, Vector3, VertexBuffer } from "../babylon";
import { toonSourceOf } from "./model-library";

/**
 * The shell of a hat round a model's head (G-2015, G-2029): the top of an ellipsoid, in metres from
 * the head bone in the rig's axes, for a head of size 1. The whole hat, its place too, is drawn
 * `Hat.size` times that.
 */
export interface HatShell {
  readonly at: readonly [number, number, number];
  readonly half: readonly [number, number, number];
  /** Tilted back about +X, radians. */
  readonly tilt: number;
  /** The share of the ellipsoid kept, from its top. */
  readonly slice: number;
  /** Drawn in at the back where the head leaves room, as a helmet is (`Hat.back`). */
  readonly snug?: boolean;
}

/** A hat on a model: its shell, the retarget's anchor of the head bone it hangs on and its size for that head. */
export interface Hat {
  readonly anchor: TransformNode;
  readonly shell: HatShell;
  readonly size: number;
  /** The share of the shell's depth kept behind its middle. */
  readonly back: number;
}

/** The hair is cut this much inside the rim, so nothing shows under it. */
const RIM_INSIDE = 0.0013;

/** Room between the skull and the shell, for a head of size 1. */
const SPARE = 0.003;

/** Room between the hair left under the rim and the back of the shell, for the hair to swing in. */
const HAIR_ROOM = 0.008;

/** The normal of the rim's plane (its y and z) and the plane's height over the head bone along it. */
const rimOf = ({ at, half, tilt, slice }: HatShell) => {
  const [y, z] = [Math.cos(tilt), Math.sin(tilt)];
  return { y, z, height: at[1] * y + at[2] * z + half[1] * Math.cos(Math.PI * slice) };
};

/** Height over the plane of the rim, for a head of size 1: the hair over it is not drawn. */
export const overRim = (shell: HatShell): ((p: Vector3) => number) => {
  const rim = rimOf(shell);
  return (p) => p.y * rim.y + p.z * rim.z - rim.height - RIM_INSIDE;
};

/**
 * From a skinned mesh's vertices to the hat's anchor on the head bone. By the bind pose and not by the
 * pose of the moment: the strands swing on bones of their own and a hat goes on in the middle of a run too.
 */
export const toHead = (anchor: TransformNode, bones: readonly Bone[]): Matrix | null => {
  const head = bones.find((b) => b.getTransformNode() === anchor.parent);
  if (!head) return null;
  const local = Matrix.Compose(anchor.scaling, anchor.rotationQuaternion!, anchor.position);
  return head.getAbsoluteInverseBindMatrix().multiply(Matrix.Invert(local));
};

/** A point in the shell's own axes: aside, up from the rim's plane, ahead. */
const inAxes = (rim: ReturnType<typeof rimOf>, x: number, y: number, z: number): [number, number, number] => [x, y * rim.y + z * rim.z, z * rim.y - y * rim.z];

/** How many times its size a shell must be to hold every point of a head that is over its rim. */
const sizeFor = (shell: HatShell, back: number, head: readonly Vector3[]): number => {
  const rim = rimOf(shell);
  const [a, b, c] = [shell.half[0] - SPARE, shell.half[1] - SPARE, shell.half[2]];
  const mid = inAxes(rim, ...shell.at);
  /**
   * The smallest size at which a point lies on the shell with `depth` ahead of (or behind) its middle: |q / size - mid| = 1, in
   * halves of the ellipsoid. None for a point beside a shell that sits wholly over the head bone (a cap's), which only rises as it grows.
   */
  const held = (x: number, y: number, z: number, depth: number): number => {
    const d = depth - SPARE;
    const [mx, my, mz] = [mid[0] / a, mid[1] / b, mid[2] / d];
    const along = (x / a) * mx + (y / b) * my + (z / d) * mz;
    const far = (x / a) ** 2 + (y / b) ** 2 + (z / d) ** 2;
    const near = along + Math.sqrt(along * along + far * (1 - mx * mx - my * my - mz * mz));
    return near > 0 ? far / near : Infinity;
  };
  let size = 0;
  for (const p of head) {
    const [x, y, z] = inAxes(rim, p.x, p.y, p.z);
    // At this size the rim is over the point already.
    const under = y / rim.height;
    if (under <= size) continue;
    const ahead = held(x, y, z, c);
    size = Math.max(size, Math.min(under, z < mid[2] * ahead ? held(x, y, z, c * back) : ahead));
  }
  return size;
};

/** The share of its depth the shell needs behind its middle, over a head's `skin` and off the `hair` left under the rim; 1 for hair that fills it. */
const backFor = (shell: HatShell, size: number, skin: readonly Vector3[], hair: readonly Vector3[]): number => {
  const rim = rimOf(shell);
  const [a, b, c] = shell.half;
  const mid = inAxes(rim, ...shell.at);
  let need = 0;
  const behind = (p: Vector3, hairs: boolean): void => {
    const [x, y, z] = inAxes(rim, p.x / size, p.y / size, p.z / size);
    // Only the middle of the back: the ears beside it are `sizeFor`'s.
    if (z >= mid[2] || Math.abs(x) > a / 2 || y > rim.height === hairs) return;
    const across = Math.sqrt(1 - (x / a) ** 2 - ((hairs ? rim.height : y) - mid[1]) ** 2 / b ** 2);
    need = Math.max(need, ((mid[2] - z) / across + (hairs ? HAIR_ROOM : SPARE)) / c);
  };
  for (const p of skin) behind(p, false);
  for (const p of hair) behind(p, true);
  return Math.min(1, need);
};

/** The points of one part of a file's model in head space, before its scale. */
const pointsOf = (anchor: TransformNode, meshes: readonly AbstractMesh[], part: "skin" | "hair", scale: number): Vector3[] =>
  meshes.flatMap((m) => {
    if (toonSourceOf(m)?.source.part !== part) return [];
    const [at, idx] = [m.getVerticesData(VertexBuffer.PositionKind), m.getIndices()];
    const place = m.skeleton && toHead(anchor, m.skeleton.bones);
    if (!at || !idx || !place) return [];
    return [...new Set(idx)].map((v) => Vector3.TransformCoordinates(new Vector3(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!), place).scaleInPlace(1 / scale));
  });

/** The hats' sizes and backs for a file's head, before its scale, by the indices of its skin, which its instances share. */
const fits = new WeakMap<object, Map<HatShell, { readonly size: number; readonly back: number }>>();

/**
 * A hat fitted to a model's head (G-2029): the smallest shell its skull fits into with `SPARE` to spare.
 * Measured once per file and not taken from the figure's height: a tall man's skull is as big as Seki's.
 * `otherwise` is the size for a model with no skin on its head bone.
 */
export const fitHat = (anchor: TransformNode, shell: HatShell, meshes: readonly AbstractMesh[], otherwise: number): Hat => {
  const key = meshes.find((m) => toonSourceOf(m)?.source.part === "skin")?.getIndices();
  if (!key) return { anchor, shell, size: otherwise, back: 1 };
  // The figure's scale (the manifest's), which the anchor takes back.
  const scale = 1 / Math.abs(anchor.scaling.x);
  const known = fits.get(key) ?? new Map<HatShell, { size: number; back: number }>();
  fits.set(key, known);
  let fit = known.get(shell);
  if (!fit) {
    const skin = pointsOf(anchor, meshes, "skin", scale);
    let [size, back] = [sizeFor(shell, 1, skin), 1];
    if (size > 0 && shell.snug) {
      back = backFor(shell, size, skin, pointsOf(anchor, meshes, "hair", scale));
      size = sizeFor(shell, back, skin);
    }
    fit = { size, back };
    known.set(shell, fit);
  }
  return { anchor, shell, size: fit.size * scale || otherwise, back: fit.back };
};

/** Draws the back of a hat's mesh in to `hat.back` of its depth; `at` and `size` place the mesh on a head of size 1. */
export const drawInBack = (mesh: Mesh, { shell, back }: Hat, at: readonly [number, number, number], size: number): void => {
  if (back === 1) return;
  const rim = rimOf(shell);
  const mid = inAxes(rim, ...shell.at)[2];
  const [p, n] = [mesh.getVerticesData(VertexBuffer.PositionKind)!, mesh.getVerticesData(VertexBuffer.NormalKind)!];
  for (let i = 0; i < p.length; i += 3) {
    const ahead = inAxes(rim, at[0] + size * p[i]!, at[1] + size * p[i + 1]!, at[2] + size * p[i + 2]!)[2] - mid;
    if (ahead >= 0) continue;
    const move = (ahead * (back - 1)) / size;
    p[i + 1]! -= move * rim.z;
    p[i + 2]! += move * rim.y;
    const turn = (n[i + 2]! * rim.y - n[i + 1]! * rim.z) * (1 / back - 1);
    const normal = new Vector3(n[i]!, n[i + 1]! - turn * rim.z, n[i + 2]! + turn * rim.y).normalize();
    normal.toArray(n, i);
  }
  mesh.setVerticesData(VertexBuffer.PositionKind, p);
  mesh.setVerticesData(VertexBuffer.NormalKind, n);
};
