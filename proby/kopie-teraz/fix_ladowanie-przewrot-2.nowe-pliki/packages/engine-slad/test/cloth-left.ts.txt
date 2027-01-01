import { type AbstractMesh, type Matrix, type Skeleton, type TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import { worldOf } from "./arm-scene";

/*
 * Where an arm still is in the clothes once they have given way to it (G-2110): the arms as the skeletons of the clothes
 * carry them, against every point of the cloth, posed as the engine poses it.
 */

/** The hand is told a centimetre thicker than it is: a finger's play. */
const PLAY = 0.01;
/** Cloth further through the arm than this is on its other side (m). */
const ACROSS = 0.11;

/** The matrices of a skeleton's bones in the space of its mesh; `done`: the nodes worked out in this pose already. */
export const posesOf = (mesh: AbstractMesh, skeleton: Skeleton, done = new Set<TransformNode>()): (Matrix | null)[] => {
  worldOf(mesh as never, done);
  const back = mesh.getWorldMatrix().clone().invert();
  return skeleton.bones.map((b) => {
    if (b.name === "skirt") return b.getLocalMatrix();
    const node = b.getTransformNode();
    if (!node) return null;
    worldOf(node, done);
    return b.getAbsoluteInverseBindMatrix().multiply(node.getWorldMatrix()).multiply(back);
  });
};

/** An arm this deep in the cloth is in it (m). */
const IN = 0.005;

interface Cloth { readonly weights: ArrayLike<number>; readonly indices: ArrayLike<number>; readonly give: readonly (readonly [v: number, sum: number, room: number])[] }

/** The points of a mesh with room to give way, picked once for as long as it keeps its triangles and its weights: a figure is looked at frame after frame. */
const cloths = new WeakMap<AbstractMesh, Cloth>();
const givingWay = (m: AbstractMesh, weights: ArrayLike<number>): Cloth["give"] => {
  const indices = m.getIndices()!;
  const known = cloths.get(m);
  if (known?.weights === weights && known.indices === indices) return known.give;
  const give = [...new Set(indices)].flatMap((v) => {
    const sum = weights[v * 4]! + weights[v * 4 + 1]! + weights[v * 4 + 2]! + weights[v * 4 + 3]!;
    const room = (sum - 2) / 10;
    return room > 0.001 ? [[v, sum, room] as const] : [];
  });
  cloths.set(m, { weights, indices, give });
  return give;
};

/** `need`: how far (m) the clothes must give way to the arms now; `left`: how far an arm is in them all the same, in which, and at how many of their points. */
export const clothLeft = (meshes: readonly AbstractMesh[]): { need: number; left: number; into: string; points: number } => {
  const out = { need: 0, left: 0, into: "", points: 0 };
  const [p, own, at, inward, w] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const done = new Set<TransformNode>();
  for (const m of meshes) {
    const rows = ["dent-left", "dent-right"].map((name) => m.skeleton?.bones.find((b) => b.name === name)?.getLocalMatrix().m);
    const weights = m.getVerticesData(VertexBuffer.MatricesWeightsKind);
    const [left, right] = rows;
    if (!left || !right || !weights || !m.skeleton) continue;
    const [points, bones] = [m.getVerticesData(VertexBuffer.PositionKind)!, m.getVerticesData(VertexBuffer.MatricesIndicesKind)!];
    const poses = posesOf(m, m.skeleton, done);
    const limbs = [left, right].flatMap((r) => ([[0, 4, r[3]!], [4, 8, r[7]! - PLAY]] as const).map(([a, b, thick]) => ({ from: new Vector3(r[a], r[a + 1], r[a + 2]), along: new Vector3(r[b]! - r[a]!, r[b + 1]! - r[a + 1]!, r[b + 2]! - r[a + 2]!), thick })));
    for (const [v, sum, room] of givingWay(m, weights)) {
      p.set(points[v * 3]!, points[v * 3 + 1]!, points[v * 3 + 2]!);
      at.setAll(0);
      for (let k = v * 4; k < v * 4 + 4; k++) {
        const pose = poses[bones[k]!];
        if (weights[k]! > 0 && pose) at.addInPlace(Vector3.TransformCoordinatesToRef(p, pose, own).scaleInPlace(weights[k]! / sum));
      }
      inward.set(left[11]! - at.x, 0, right[11]! - at.z).normalize();
      for (const { from, along, thick } of limbs) {
        at.subtractToRef(from, w);
        const t = Math.max(0, Math.min(1, Vector3.Dot(w, along) / along.lengthSquared()));
        w.subtractInPlace(along.scaleToRef(t, own));
        const through = Vector3.Dot(w, inward);
        const aside2 = w.lengthSquared() - through * through;
        if (aside2 >= thick * thick || through < -thick - ACROSS) continue;
        const deep = Math.sqrt(thick * thick - aside2) - through;
        out.need = Math.max(out.need, deep);
        if (deep - room > IN) out.points++;
        if (deep - room > out.left) [out.left, out.into] = [deep - room, m.name];
      }
    }
  }
  return out;
};
