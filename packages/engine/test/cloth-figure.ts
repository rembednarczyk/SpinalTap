import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Bone, Matrix, type Mesh, MeshClass, Scene, Skeleton, Vector3, VertexBuffer, VertexData } from "../src/babylon";

/*
 * A figure of plain shapes for the clothes' thresholds (G-2110): its skin, its top and its trousers are tubes round one
 * axis, so how far one lies from another is known to the millimetre, on a skeleton with a VRoid file's names.
 */

export type Part = "skin" | "torso" | "legs";
/** The bones' names and where they stand (m). */
const BONES = {
  J_Bip_C_Hips: [0, 0.9, 0], J_Bip_C_Head: [0, 1.4, 0], J_Bip_L_UpperLeg: [-0.08, 0.85, 0], J_Bip_R_UpperLeg: [0.08, 0.85, 0],
  J_Bip_L_UpperArm: [-0.15, 1.3, 0], J_Bip_R_UpperArm: [0.15, 1.3, 0], J_Bip_L_LowerArm: [-0.4, 1.3, 0], J_Bip_L_Hand: [-0.65, 1.3, 0],
  J_Bip_L_LowerLeg: [-0.08, 0.5, 0],
} as const;
export type BoneName = keyof typeof BONES;
/** A vertex's weights by bone. */
export type On = Partial<Record<BoneName, number>>;
type P3 = readonly [number, number, number];

export const clothScene = (): Scene => new Scene(new NullEngine());

let count = 0;
export const clothBones = (scene: Scene): Skeleton => {
  const skeleton = new Skeleton(`figure-${count++}`, `figure-${count}`, scene);
  for (const [name, [x, y, z]] of Object.entries(BONES)) new Bone(name, skeleton, null, Matrix.Translation(x, y, z));
  return skeleton;
};

/** A mesh of these points, facing `out`, as a file's of this part. */
export const clothMesh = (skeleton: Skeleton, part: Part, points: readonly P3[], triangles: readonly number[], out: (p: P3) => P3, on: (p: P3) => On): Mesh => {
  const mesh = new MeshClass(`${part}-${count++}`, skeleton.getScene());
  const data = new VertexData();
  data.positions = points.flat();
  data.normals = points.flatMap(out);
  data.indices = [...triangles];
  const names = Object.keys(BONES);
  const by = points.map((p) => Object.entries(on(p)));
  data.matricesIndices = by.flatMap((w) => [0, 1, 2, 3].map((k) => (w[k] ? names.indexOf(w[k][0]) : 0)));
  data.matricesWeights = by.flatMap((w) => [0, 1, 2, 3].map((k) => w[k]?.[1] ?? 0));
  data.applyToMesh(mesh, true);
  mesh.skeleton = skeleton;
  mesh.metadata = { toonSource: { source: { part } } };
  return mesh;
};

export interface Tube {
  readonly from: number;
  readonly to: number;
  readonly radius: number | ((y: number) => number);
  /** Rows so far apart (m). */
  readonly row?: number;
  readonly on?: (p: P3) => On;
  readonly columns?: number;
  /** Points left out: a jacket open in front. */
  readonly open?: (p: P3) => boolean;
}
/** A tube round the body's axis; the columns of one are over those of another. */
export const tube = (skeleton: Skeleton, part: Part, { from, to, radius, row = 0.01, columns = 36, on = () => ({ J_Bip_C_Hips: 1 }), open = () => false }: Tube): Mesh => {
  const rows = Math.round((to - from) / row);
  const points: P3[] = [];
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c < columns; c++) {
      const y = from + r * row;
      const [a, by] = [(2 * Math.PI * c) / columns, typeof radius === "number" ? radius : radius(y)];
      points.push([Math.sin(a) * by, y, Math.cos(a) * by]);
    }
  const triangles: number[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < columns; c++) {
      const [a, b] = [r * columns + c, r * columns + ((c + 1) % columns)];
      for (const t of [[a, b, b + columns], [a, b + columns, a + columns]]) if (!t.some((v) => open(points[v]!))) triangles.push(...t);
    }
  return clothMesh(skeleton, part, points, triangles, ([x, , z]) => { const l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; }, on);
};

/** A flat sheet across the body at `z`, facing ahead, a point every centimetre. */
export const sheet = (skeleton: Skeleton, part: Part, z: number, [x0, x1, y0, y1]: readonly [number, number, number, number], on: (p: P3) => On = () => ({ J_Bip_C_Hips: 1 })): Mesh => {
  const [columns, rows] = [Math.round((x1 - x0) * 100), Math.round((y1 - y0) * 100)];
  const points: P3[] = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) points.push([x0 + c / 100, y0 + r / 100, z]);
  const triangles: number[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) { const a = r * (columns + 1) + c; triangles.push(a, a + 1, a + columns + 2, a, a + columns + 2, a + columns + 1); }
  return clothMesh(skeleton, part, points, triangles, () => [0, 0, 1], on);
};

export const pointOf = (mesh: Mesh, v: number): Vector3 => Vector3.FromArray(mesh.getVerticesData(VertexBuffer.PositionKind)!, v * 3);
/** The first vertex nearest to a place. */
export const vertexAt = (mesh: Mesh, at: P3): number => {
  const to = new Vector3(...at);
  let [best, near] = [0, Infinity];
  for (let v = 0; v < mesh.getTotalVertices(); v++) {
    const off = Vector3.DistanceSquared(pointOf(mesh, v), to);
    if (off < near - 1e-12) [best, near] = [v, off];
  }
  return best;
};
export const weightsAt = (mesh: Mesh, v: number): number[] => Array.from(mesh.getVerticesData(VertexBuffer.MatricesWeightsKind)!.slice(v * 4, v * 4 + 4));
/** A vertex's share on a bone. */
export const shareOf = (mesh: Mesh, v: number, bone: BoneName): number => {
  const bones = mesh.getVerticesData(VertexBuffer.MatricesIndicesKind)!;
  return weightsAt(mesh, v).reduce((sum, w, k) => sum + (mesh.skeleton!.bones[bones[v * 4 + k]!]!.name === bone ? w : 0), 0);
};
/** Each triangle a mesh draws, by its corners' numbers. */
export const drawnOf = (mesh: Mesh): Set<string> => {
  const ix = mesh.getIndices()!;
  return new Set(Array.from({ length: ix.length / 3 }, (_, i) => `${ix[i * 3]},${ix[i * 3 + 1]},${ix[i * 3 + 2]}`));
};
/** The corners of the triangles in `before` and not drawn any more. */
export const goneOf = (mesh: Mesh, before: ReadonlySet<string>): Vector3[][] => {
  const now = drawnOf(mesh);
  return [...before].filter((t) => !now.has(t)).map((t) => t.split(",").map((v) => pointOf(mesh, Number(v))));
};
/** The lowest and the highest corner among them (m). */
export const spanOf = (gone: readonly (readonly Vector3[])[]): [number, number] => [Math.min(...gone.flat().map((p) => p.y)), Math.max(...gone.flat().map((p) => p.y))];
