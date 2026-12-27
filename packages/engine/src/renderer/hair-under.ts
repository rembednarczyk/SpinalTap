import { type AbstractMesh, Matrix, type Mesh, MeshClass, type Scene, Vector3, VertexBuffer } from "../babylon";
import { type Hat, overRim, toHead } from "./hat-shell";
import { roomToMove } from "./model-bounds";
import { toonSourceOf } from "./model-library";
import { blendSkin } from "./model-shell-clip";

/**
 * Hair under a hat (G-2015): VRoid hair is bulkier than the skull and stood out through the shell of a
 * helmet, front and top. While one is worn the hair is drawn by meshes of its own, cut along the rim:
 * the instances of a file share the hair's buffers, so the hair itself is only switched off.
 */

/** The mesh drawing the cut part of a hair mesh, by the hair it stands in for. */
const standIns = new WeakMap<AbstractMesh, Mesh>();

/** A model's meshes as they are drawn: the hair cut to a hat in place of the whole hair (the scanner, G-2030). */
export const drawnMeshes = (meshes: readonly AbstractMesh[]): AbstractMesh[] => meshes.map((m) => standIns.get(m) ?? m);

interface CutHair {
  readonly meshes: readonly AbstractMesh[];
  readonly shell: Hat["shell"];
  readonly hidden: readonly Mesh[];
  readonly rest: readonly Mesh[];
}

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

/** What is left of one hair mesh below the rim; no indices when nothing is. */
interface Below {
  readonly vertices: readonly (readonly [kind: string, data: Float32Array, size: number])[];
  readonly indices: number[];
}

/** The part of one hair mesh below the rim, by its vertices' heights over it. */
const below = (hair: Mesh, idx: ArrayLike<number>, over: ArrayLike<number>): Below => {
  const points = cutAlong(idx, over);
  const skin = skinOf(hair, points);
  if (!skin) return { vertices: [], indices: [] };
  const vertices: [string, Float32Array, number][] = [
    [VertexBuffer.MatricesIndicesKind, skin[0], 4],
    [VertexBuffer.MatricesWeightsKind, skin[1], 4],
  ];
  for (const [kind, size] of PLAIN) {
    const from = hair.getVerticesData(kind);
    if (!from) continue;
    const to = new Float32Array(points.a.length * size);
    points.a.forEach((v, i) => {
      const [w, share] = [points.b[i]!, points.share[i]!];
      for (let k = 0; k < size; k++) to[i * size + k] = from[v * size + k]! * (1 - share) + from[w * size + k]! * share;
    });
    vertices.push([kind, to, size]);
  }
  return { vertices, indices: points.indices };
};

/** Draws the cut hair on the skeleton, place and material of the whole. */
const draw = (scene: Scene, hair: Mesh, { vertices, indices }: Below): Mesh => {
  const mesh = new MeshClass(`${hair.name}-under`, scene);
  for (const [kind, data, size] of vertices) mesh.setVerticesData(kind, data, false, size);
  mesh.setIndices(indices);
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
  roomToMove(mesh, "head");
  // No outline taken over: the game's models draw none, so what the hair has now is the scanner's and goes with it (G-2030).
  mesh.isPickable = false;
  return mesh;
};

/**
 * The cuts made, by the indices of the hair, which every figure of its file shares, as it does the cut's
 * vertices: a hat sits the same on all of them (`fitHat`). Null for hair wholly below the rim.
 */
const cuts = new WeakMap<object, Map<Hat["shell"], Below | null>>();

const cutOf = (hair: Mesh, { anchor, shell, size }: Hat): Below | null => {
  const idx = hair.getIndices();
  if (!idx) return null;
  const known = cuts.get(idx) ?? new Map<Hat["shell"], Below | null>();
  cuts.set(idx, known);
  let left = known.get(shell);
  if (left === undefined) {
    const at = hair.getVerticesData(VertexBuffer.PositionKind);
    const place = hair.skeleton && toHead(anchor, hair.skeleton.bones)?.multiply(Matrix.Scaling(1 / size, 1 / size, 1 / size));
    if (!place || !at) return null;
    const [heightOver, p] = [overRim(shell), Vector3.Zero()];
    const over = Float32Array.from({ length: at.length / 3 }, (_, v) => heightOver(Vector3.TransformCoordinatesFromFloatsToRef(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!, place, p)));
    // A file's parts share one vertex buffer: only this part's own vertices count.
    left = idx.some((v) => over[v]! > 0) ? below(hair, idx, over) : null;
    known.set(shell, left);
  }
  return left;
};

const cut = (scene: Scene, hat: Hat, meshes: readonly AbstractMesh[]): CutHair => {
  const [hidden, rest]: [Mesh[], Mesh[]] = [[], []];
  for (const m of meshes) {
    if (!(m instanceof MeshClass) || toonSourceOf(m)?.source.part !== "hair" || !m.isEnabled(false)) continue;
    const left = cutOf(m, hat);
    if (!left) continue;
    m.setEnabled(false);
    hidden.push(m);
    if (left.indices.length === 0) continue;
    const mesh = draw(scene, m, left);
    standIns.set(m, mesh);
    rest.push(mesh);
  }
  return { meshes, shell: hat.shell, hidden, rest };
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
    if (had && hat && had.meshes === meshes && had.shell === hat.shell) return had.rest;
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
