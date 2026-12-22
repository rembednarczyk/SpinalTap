import { type AbstractMesh, Matrix, type Mesh, MeshClass, type Scene, type TransformNode, Vector3, VertexBuffer } from "../babylon";
import { toonSourceOf } from "./model-library";
import { type Blend, blendSkin } from "./model-shell-clip";

/**
 * Hair under a helmet (G-2015): VRoid hair is bulkier than the skull, and its ink hull bulkier still, so
 * strands and black patches of the hull came through the shell. While a hat is worn the hair is drawn by
 * a mesh of its own, cut along the hat's rim: every instance of a file shares the hair's buffers.
 */
export interface CutHair {
  readonly hidden: Mesh[];
  readonly rest: Mesh[];
  /** Shows the whole hair again. */
  readonly undo: () => void;
}

/** One hair mesh's triangles below the rim, the ones across it cut; `over` is a vertex's height over the rim. */
const below = (scene: Scene, src: Mesh, over: readonly number[], name: string): Mesh | null => {
  const idx = src.getIndices();
  const [pos, nor, uv, joints, weights] = [VertexBuffer.PositionKind, VertexBuffer.NormalKind, VertexBuffer.UVKind, VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind].map((k) => src.getVerticesData(k));
  if (!idx || !pos || !nor || !joints || !weights) return null;
  const out = { p: [] as number[], n: [] as number[], uv: [] as number[], j: [] as number[], w: [] as number[], i: [] as number[] };
  const mix = (data: ArrayLike<number>, size: number, b: Blend): number[] => Array.from({ length: size }, (_, k) => b.reduce((s, [v, share]) => s + data[v * size + k]! * share, 0));
  const made = new Map<string, number>();
  const put = (b: Blend): number => {
    const key = b.map(([v, share]) => `${v}:${share.toFixed(4)}`).join("|");
    let at = made.get(key);
    if (at === undefined) {
      at = out.p.length / 3;
      made.set(key, at);
      const skin = blendSkin(b, joints, weights, null, 4);
      out.p.push(...mix(pos, 3, b));
      out.n.push(...mix(nor, 3, b));
      if (uv) out.uv.push(...mix(uv, 2, b));
      out.j.push(...skin.bones);
      out.w.push(...skin.weights);
    }
    return at;
  };
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const tri = [idx[t]!, idx[t + 1]!, idx[t + 2]!];
    const poly: number[] = [];
    tri.forEach((a, k) => {
      const b = tri[(k + 1) % 3]!;
      const [ha, hb] = [over[a]!, over[b]!];
      if (ha <= 0) poly.push(put([[a, 1]]));
      // The lower vertex first, so both triangles of an edge get the same point.
      if (ha <= 0 !== hb <= 0) {
        const [lo, hi] = ha <= 0 ? [a, b] : [b, a];
        const share = over[hi]! / (over[hi]! - over[lo]!);
        poly.push(put([[lo, share], [hi, 1 - share]]));
      }
    });
    for (let k = 1; k + 1 < poly.length; k++) out.i.push(poly[0]!, poly[k]!, poly[k + 1]!);
  }
  if (out.i.length === 0) return null;
  const mesh = new MeshClass(name, scene);
  mesh.setVerticesData(VertexBuffer.PositionKind, out.p, false, 3);
  mesh.setVerticesData(VertexBuffer.NormalKind, out.n, false, 3);
  if (uv) mesh.setVerticesData(VertexBuffer.UVKind, out.uv, false, 2);
  mesh.setVerticesData(VertexBuffer.MatricesIndicesKind, out.j, false, 4);
  mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, out.w, false, 4);
  mesh.setIndices(out.i);
  mesh.sideOrientation = src.sideOrientation;
  mesh.skeleton = src.skeleton;
  mesh.numBoneInfluencers = 4;
  mesh.parent = src.parent;
  mesh.position.copyFrom(src.position);
  mesh.rotationQuaternion = src.rotationQuaternion?.clone() ?? null;
  mesh.rotation.copyFrom(src.rotation);
  mesh.scaling.copyFrom(src.scaling);
  mesh.material = src.material;
  mesh.metadata = src.metadata as unknown;
  mesh.renderOutline = src.renderOutline;
  mesh.outlineColor = src.outlineColor;
  mesh.outlineWidth = src.outlineWidth;
  mesh.isPickable = false;
  return mesh;
};

/** Cuts the model's hair along the rim of `hat`; `overRim` is the height over it of a point in the hat's own space. */
export const cutHair = (scene: Scene, hat: TransformNode, meshes: readonly AbstractMesh[], overRim: (p: Vector3) => number): CutHair => {
  const toHat = Matrix.Invert(hat.computeWorldMatrix(true));
  const hidden: Mesh[] = [];
  const rest: Mesh[] = [];
  for (const m of meshes) {
    if (!(m instanceof MeshClass) || toonSourceOf(m)?.source.part !== "hair" || !m.skeleton || !m.isEnabled(false)) continue;
    // Where the bones hold the hair now, not its bind pose: the hat stands on the head bone as it is now.
    m.skeleton.prepare(true);
    const at = m.getPositionData(true, false);
    if (!at) continue;
    const local = m.computeWorldMatrix(true).multiply(toHat);
    const p = Vector3.Zero();
    const over = Array.from({ length: at.length / 3 }, (_, v) => overRim(Vector3.TransformCoordinatesFromFloatsToRef(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!, local, p)));
    if (!over.some((h) => h > 0)) continue;
    const left = below(scene, m, over, `${m.name}-under`);
    m.setEnabled(false);
    hidden.push(m);
    if (left) rest.push(left);
  }
  return {
    hidden,
    rest,
    undo: () => {
      for (const m of hidden) if (!m.isDisposed()) m.setEnabled(true);
      for (const r of rest) r.dispose(false, false);
    },
  };
};
