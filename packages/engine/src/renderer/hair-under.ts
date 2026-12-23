import { type AbstractMesh, type Bone, Matrix, type Mesh, MeshClass, type Scene, type TransformNode, Vector3, VertexBuffer } from "../babylon";
import { toonSourceOf } from "./model-library";
import { blendSkin } from "./model-shell-clip";

/**
 * Hair under a hat (G-2015): VRoid hair is bulkier than the skull and stood out through the shell of a
 * helmet, front and top. While one is worn the hair is drawn by meshes of its own, cut along the rim:
 * the instances of a file share the hair's buffers, so the hair itself is only switched off.
 */
export interface Hat {
  readonly mesh: Mesh;
  /** The height over the rim of a point in the hat's own space: the hair over it is not drawn. */
  readonly overRim: (p: Vector3) => number;
}

/** The mesh drawing the cut part of a hair mesh, by the hair it stands in for. */
const standIns = new WeakMap<AbstractMesh, Mesh>();

/** A model's meshes as they are drawn: the hair cut to a hat in place of the whole hair (the scanner, G-2030). */
export const drawnMeshes = (meshes: readonly AbstractMesh[]): AbstractMesh[] => meshes.map((m) => standIns.get(m) ?? m);

interface CutHair {
  readonly meshes: readonly AbstractMesh[];
  readonly overRim: Hat["overRim"];
  readonly hidden: readonly Mesh[];
  readonly rest: readonly Mesh[];
}

/**
 * From a skinned mesh's vertices to the hat, as both hang on the head bone. By the bind pose and not by
 * the pose of the moment: the strands swing on bones of their own and a hat goes on in the middle of a run too.
 */
const toHat = (hat: Mesh, bones: readonly Bone[]): Matrix | null => {
  const chain: TransformNode[] = [hat];
  let head: Bone | undefined;
  for (let n = hat.parent as TransformNode | null; n && !head; n = n.parent as TransformNode | null) {
    chain.unshift(n);
    head = bones.find((b) => b.getTransformNode() === n);
  }
  if (!head) return null;
  // Top down, so all of them are of one moment.
  for (const n of chain) n.computeWorldMatrix(true);
  return head.getAbsoluteInverseBindMatrix().multiply(chain[0]!.getWorldMatrix()).multiply(Matrix.Invert(hat.getWorldMatrix()));
};

const PLAIN = [
  [VertexBuffer.PositionKind, 3],
  [VertexBuffer.NormalKind, 3],
  [VertexBuffer.UVKind, 2],
] as const;

/** The vertices of the cut hair: a source vertex (`a`, share 0) or the point `share` of the way from `a` to `b` on an edge. */
interface Points {
  readonly a: number[];
  readonly b: number[];
  readonly share: number[];
  readonly indices: number[];
}

/** The triangles below the rim, the ones across it cut; `over` is a vertex's height over the rim. */
const cutAlong = (idx: ArrayLike<number>, over: ArrayLike<number>): Points => {
  const out: Points = { a: [], b: [], share: [], indices: [] };
  const n = over.length;
  const made = new Map<number, number>();
  const put = (a: number, b: number): number => {
    let at = made.get(a * n + b);
    if (at === undefined) {
      at = out.a.length;
      made.set(a * n + b, at);
      out.a.push(a);
      out.b.push(b);
      out.share.push(a === b ? 0 : over[a]! / (over[a]! - over[b]!));
    }
    return at;
  };
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const poly: number[] = [];
    for (let k = 0; k < 3; k++) {
      const [a, b] = [idx[t + k]!, idx[t + ((k + 1) % 3)]!];
      const [under, next] = [over[a]! <= 0, over[b]! <= 0];
      if (under) poly.push(put(a, a));
      // The lower vertex first, so both triangles of an edge get the same point.
      if (under !== next) poly.push(under ? put(a, b) : put(b, a));
    }
    for (let k = 1; k + 1 < poly.length; k++) out.indices.push(poly[0]!, poly[k]!, poly[k + 1]!);
  }
  return out;
};

/** The bones and weights of the cut hair, four to a vertex. */
const skinOf = (hair: Mesh, { a, b, share }: Points): [Float32Array, Float32Array] | null => {
  const [joints, weights] = [hair.getVerticesData(VertexBuffer.MatricesIndicesKind), hair.getVerticesData(VertexBuffer.MatricesWeightsKind)];
  if (!joints || !weights) return null;
  const [more, moreWeights] = [hair.getVerticesData(VertexBuffer.MatricesIndicesExtraKind), hair.getVerticesData(VertexBuffer.MatricesWeightsExtraKind)];
  const extra = more && moreWeights ? { indices: more, weights: moreWeights } : null;
  const [bones, shares] = [new Float32Array(a.length * 4), new Float32Array(a.length * 4)];
  a.forEach((v, i) => {
    const skin = blendSkin(v === b[i] ? [[v, 1]] : [[v, 1 - share[i]!], [b[i]!, share[i]!]], joints, weights, extra, 4);
    bones.set(skin.bones, i * 4);
    shares.set(skin.weights, i * 4);
  });
  return [bones, shares];
};

/** The part of one hair mesh below the rim, on its skeleton, place and material; null when none is left. */
const below = (scene: Scene, hair: Mesh, idx: ArrayLike<number>, over: ArrayLike<number>): Mesh | null => {
  const points = cutAlong(idx, over);
  const skin = skinOf(hair, points);
  if (!skin || points.indices.length === 0) return null;
  const mesh = new MeshClass(`${hair.name}-under`, scene);
  for (const [kind, size] of PLAIN) {
    const from = hair.getVerticesData(kind);
    if (!from) continue;
    const to = new Float32Array(points.a.length * size);
    points.a.forEach((v, i) => {
      const [w, share] = [points.b[i]!, points.share[i]!];
      for (let k = 0; k < size; k++) to[i * size + k] = from[v * size + k]! * (1 - share) + from[w * size + k]! * share;
    });
    mesh.setVerticesData(kind, to, false, size);
  }
  mesh.setVerticesData(VertexBuffer.MatricesIndicesKind, skin[0], false, 4);
  mesh.setVerticesData(VertexBuffer.MatricesWeightsKind, skin[1], false, 4);
  mesh.setIndices(points.indices);
  mesh.numBoneInfluencers = 4;
  mesh.skeleton = hair.skeleton;
  // The figure's own meshes face the other way about from a new one, in the same mirrored root.
  mesh.sideOrientation = hair.sideOrientation;
  mesh.parent = hair.parent;
  mesh.position.copyFrom(hair.position);
  mesh.rotationQuaternion = hair.rotationQuaternion?.clone() ?? null;
  mesh.rotation.copyFrom(hair.rotation);
  mesh.scaling.copyFrom(hair.scaling);
  mesh.material = hair.material;
  mesh.metadata = hair.metadata as unknown;
  // No outline taken over: the game's models draw none, so what the hair has now is the scanner's and goes with it (G-2030).
  mesh.isPickable = false;
  return mesh;
};

const cut = (scene: Scene, { mesh: hat, overRim }: Hat, meshes: readonly AbstractMesh[]): CutHair => {
  const [hidden, rest]: [Mesh[], Mesh[]] = [[], []];
  const p = Vector3.Zero();
  for (const m of meshes) {
    if (!(m instanceof MeshClass) || toonSourceOf(m)?.source.part !== "hair" || !m.isEnabled(false)) continue;
    const place = m.skeleton && toHat(hat, m.skeleton.bones);
    const [at, idx] = [m.getVerticesData(VertexBuffer.PositionKind), m.getIndices()];
    if (!place || !at || !idx) continue;
    const over = Float32Array.from({ length: at.length / 3 }, (_, v) => overRim(Vector3.TransformCoordinatesFromFloatsToRef(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!, place, p)));
    // A file's parts share one vertex buffer: only this part's own vertices count.
    if (!idx.some((v) => over[v]! > 0)) continue;
    const left = below(scene, m, idx, over);
    m.setEnabled(false);
    hidden.push(m);
    if (!left) continue;
    standIns.set(m, left);
    rest.push(left);
  }
  return { meshes, overRim, hidden, rest };
};

/** Every character whose hair is cut to a hat now, a part of `GarmentDresser`. */
export class HairUnderHats {
  private readonly worn = new Map<object, CutHair>();

  constructor(private readonly scene: Scene) {}

  /**
   * The character's hat and model meshes now (null: bare head, or no model); gives the meshes drawing the cut
   * hair. A look is set again at every change of a weapon: the same hat on the same model keeps its cut.
   */
  sync(who: object, hat: Hat | null, meshes: readonly AbstractMesh[] | null): readonly Mesh[] {
    const had = this.worn.get(who);
    if (had && hat && had.meshes === meshes && had.overRim === hat.overRim) return had.rest;
    this.drop(who);
    if (!hat || !meshes) return [];
    const now = cut(this.scene, hat, meshes);
    this.worn.set(who, now);
    return now.rest;
  }

  /** The whole hair again. */
  drop(who: object): void {
    const c = this.worn.get(who);
    if (!c) return;
    this.worn.delete(who);
    for (const m of c.hidden) {
      standIns.delete(m);
      if (!m.isDisposed()) m.setEnabled(true);
    }
    // The material and the skeleton stay: they are the hair's own.
    for (const m of c.rest) m.dispose();
  }
}
