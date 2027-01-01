import { type AbstractMesh, Color3, Matrix, type Mesh, MeshClass, type Scene, type TransformNode, Vector3, VertexBuffer, VertexData } from "../babylon";
import { DENT_FLAG } from "../npr/cloth-dent";
import { roomToMove } from "./pose-room";
import { toonSourceOf } from "./model-library";
import { type Blend, type Plane, blendSkin, clipPolygon } from "./model-shell-clip";

/**
 * The work apron of a model variant (ADR-0076 §3): no board hung on a bone, but a shell of the
 * model's own cloth. The front half of its top and trousers (or one-piece dress) between the
 * chest and the crotch, narrower than the shoulders and clipped along straight edges, is copied
 * a centimetre out along its normals onto the same skeleton, so the apron lies on the body, bends with it and
 * stays behind the hands. One mesh, painted by vertex colour. The vest of the older characters
 * (ADR-0076 decision 7) is the same shell cut differently: the whole torso of the top, front,
 * sides and back, without the sleeves. The ballistic vest is a thing of its own (`plate-carrier.ts`).
 */

/** Which triangles of the cloth a shell copies. */
interface Cut {
  /** Heights as fractions of the model's height, from the feet. */
  readonly hem: number;
  readonly bib: number;
  /** Half its width against the model's height. */
  readonly halfWidth: number;
  /** Only the cloth in front of the body's centre line, or all round. */
  readonly front: boolean;
  /** The trousers too, or only the top. */
  readonly legs: boolean;
  /** How far it stands off the cloth, in the mesh's units (metres in VRoid files). */
  readonly lift: number;
}

/** Hem just under the crotch (clear of a seated keeper's thighs), bib at the chest, about 15 cm half-width on a 1.7 m figure. */
const APRON: Cut = { hem: 0.48, bib: 0.74, halfWidth: 0.09, front: true, legs: true, lift: 0.012 };
/** From the waist to the armpits, round the body, narrower than the arms hanging at its sides. */
const VEST: Cut = { hem: 0.53, bib: 0.79, halfWidth: 0.09, front: false, legs: false, lift: 0.012 };
const SKIN_KINDS = [VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind, VertexBuffer.MatricesIndicesExtraKind, VertexBuffer.MatricesWeightsExtraKind] as const;

/** A figure in the world: her feet, her height, the middle of her and her way. */
export interface Frame {
  readonly up: number;
  readonly height: number;
  readonly centre: Vector3;
  readonly forward: Vector3;
  readonly right: Vector3;
}

/**
 * The model's feet, height and centre line in the world, from the vertex buffers of the meshes on its
 * cloth's skeleton: the whole body. In VRoid files they share one buffer (skin, cloth, short hair),
 * read once; a figure of the generator (ADR-0132) has one per part, and its top alone is no figure.
 * Meshes on another skeleton, the face, may sit elsewhere in their bind space and only reach the
 * head through their bones.
 */
const frameOf = (meshes: readonly Mesh[], body: TransformNode): Frame | null => {
  const read = new Set<VertexBuffer>();
  let lo = Infinity;
  let hi = -Infinity;
  const centre = Vector3.Zero();
  let n = 0;
  const p = Vector3.Zero();
  body.computeWorldMatrix(true);
  const forward = body.getDirection(Vector3.Forward());
  forward.y = 0;
  forward.normalize();
  const right = Vector3.Cross(Vector3.Up(), forward).normalize();
  let left = Infinity;
  let far = -Infinity;
  for (const m of meshes) {
    const buffer = m.getVertexBuffer(VertexBuffer.PositionKind);
    const pos = m.getVerticesData(VertexBuffer.PositionKind);
    if (!buffer || !pos || read.has(buffer)) continue;
    read.add(buffer);
    const w = m.computeWorldMatrix(true);
    for (let i = 0; i < pos.length; i += 3) {
      Vector3.TransformCoordinatesFromFloatsToRef(pos[i]!, pos[i + 1]!, pos[i + 2]!, w, p);
      lo = Math.min(lo, p.y);
      hi = Math.max(hi, p.y);
      const across = Vector3.Dot(p, right);
      left = Math.min(left, across);
      far = Math.max(far, across);
      centre.addInPlace(p);
      n++;
    }
  }
  if (n === 0 || hi - lo < 0.5) return null;
  centre.scaleInPlace(1 / n);
  // Across the figure the middle is that between her hands: a pocket or a guard on one side pulls the mean of the points to it.
  centre.addInPlace(right.scale((left + far) / 2 - Vector3.Dot(centre, right)));
  return { up: lo, height: hi - lo, centre, forward, right };
};

interface Shell {
  readonly positions: number[];
  readonly normals: number[];
  readonly indices: number[];
  readonly skin: Map<string, number[]>;
}

/** Writes vertices of `src` into the shell, lifted off the cloth, in the space of the first cloth mesh (`toInto`). */
const writerOf = (src: Mesh, toInto: Matrix, { lift }: Cut, out: Shell) => {
  const pos = src.getVerticesData(VertexBuffer.PositionKind)!;
  const nor = src.getVerticesData(VertexBuffer.NormalKind)!;
  // They give way under an arm as the cloth they are cut of (`npr/cloth-dent.ts`).
  const skins = SKIN_KINDS.map((k) => [k, src.getVerticesData(k)] as const);
  const push = (p: Vector3, n: Vector3, skin: (kind: string, data: ArrayLike<number>) => readonly number[]): number => {
    const pi = Vector3.TransformCoordinates(p.addInPlace(n.scale(lift)), toInto);
    const ni = Vector3.TransformNormal(n, toInto).normalize();
    out.positions.push(pi.x, pi.y, pi.z);
    out.normals.push(ni.x, ni.y, ni.z);
    for (const [kind, data] of skins) {
      if (!data) continue;
      const list = out.skin.get(kind) ?? [];
      out.skin.set(kind, list);
      list.push(...skin(kind, data));
    }
    return out.positions.length / 3 - 1;
  };
  const taken = new Map<number, number>();
  const take = (i: number): number => {
    let j = taken.get(i);
    if (j === undefined) {
      j = push(new Vector3(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!), new Vector3(nor[i * 3]!, nor[i * 3 + 1]!, nor[i * 3 + 2]!), (_, data) => [0, 1, 2, 3].map((k) => data[i * 4 + k] ?? 0));
      taken.set(i, j);
    }
    return j;
  };
  const [indices, weights, extraIndices, extraWeights] = skins.map(([, data]) => data);
  const extra = extraIndices && extraWeights ? { indices: extraIndices, weights: extraWeights } : null;
  /** A point of a clipped triangle: its blend of the source's positions, normals and bones. */
  const blend = (b: Blend): number => {
    if (b.length === 1) return take(b[0]![0]);
    const p = Vector3.Zero();
    const n = Vector3.Zero();
    for (const [i, s] of b) {
      p.addInPlace(new Vector3(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!).scaleInPlace(s));
      n.addInPlace(new Vector3(nor[i * 3]!, nor[i * 3 + 1]!, nor[i * 3 + 2]!).scaleInPlace(s));
    }
    const mixed = indices && weights ? blendSkin(b, indices, weights, extra, extra ? 8 : 4) : null;
    // Mixed, they sum up to one.
    const sum = weights ? b.reduce((s, [i, share]) => s + share * (weights[i * 4]! + weights[i * 4 + 1]! + weights[i * 4 + 2]! + weights[i * 4 + 3]!), 0) : 1;
    const flagged = mixed && sum >= DENT_FLAG - 0.5 ? mixed.weights.map((w) => w * Math.max(DENT_FLAG, sum)) : mixed?.weights;
    const slot = (kind: string): readonly number[] => {
      const at = kind === VertexBuffer.MatricesIndicesExtraKind || kind === VertexBuffer.MatricesWeightsExtraKind ? 4 : 0;
      const list = kind === VertexBuffer.MatricesIndicesKind || kind === VertexBuffer.MatricesIndicesExtraKind ? mixed?.bones : flagged;
      return [0, 1, 2, 3].map((k) => list?.[at + k] ?? 0);
    };
    return push(p, n.normalize(), slot);
  };
  return { take, blend };
};

/** The outline of the panel, a convex piece of world space. */
const outlineOf = (f: Frame, cut: Cut): Plane[] => {
  const r = Vector3.Dot(f.centre, f.right);
  const outline: Plane[] = [
    { normal: Vector3.Up(), d: -(f.up + cut.hem * f.height) },
    { normal: Vector3.Down(), d: f.up + cut.bib * f.height },
    { normal: f.right.clone(), d: -r + cut.halfWidth * f.height },
    { normal: f.right.negate(), d: r + cut.halfWidth * f.height },
  ];
  if (cut.front) outline.push({ normal: f.forward.clone(), d: -Vector3.Dot(f.centre, f.forward) });
  return outline;
};

/** Copies the triangles of `src` the cut takes into `out`, in the space of `into` (the first cloth mesh). */
const copyCut = (src: Mesh, into: Mesh, f: Frame, cut: Cut, out: Shell): void => {
  const nor = src.getVerticesData(VertexBuffer.NormalKind);
  const idx = src.getIndices();
  if (!src.getVerticesData(VertexBuffer.PositionKind) || !nor || !idx) return;
  const world = src.computeWorldMatrix(true);
  const write = writerOf(src, world.multiply(Matrix.Invert(into.computeWorldMatrix(true))), cut, out);
  const pos = src.getVerticesData(VertexBuffer.PositionKind)!;
  const points = new Map<number, Vector3>();
  const wp = (i: number): Vector3 => {
    let p = points.get(i);
    if (!p) points.set(i, (p = Vector3.TransformCoordinatesFromFloatsToRef(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!, world, new Vector3())));
    return p;
  };
  const outline = outlineOf(f, cut);
  const at = (b: Blend): Vector3 => b.reduce((s, [i, w]) => s.addInPlace(wp(i).scale(w)), Vector3.Zero());
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!];
    const [pa, pb, pc] = [wp(a), wp(b), wp(c)];
    const normal = Vector3.Cross(pb.subtract(pa), pc.subtract(pa));
    if (normal.length() < 1e-9) continue;
    // Both windings: the apron takes the shared vertex-colour material, which culls back faces, and the
    // file's cloth may be double-sided under a mirrored root (glTF). The far copy hides in the body.
    const poly = clipPolygon([[[a, 1]], [[b, 1]], [[c, 1]]], outline, at).map(write.blend);
    for (let j = 1; j + 1 < poly.length; j++) out.indices.push(poly[0]!, poly[j]!, poly[j + 1]!, poly[0]!, poly[j + 1]!, poly[j]!);
  }
};

/** The apron over a dressed model's cloth, or null when the model has no cloth to follow. */
export const buildApron = (scene: Scene, name: string, meshes: readonly AbstractMesh[], body: TransformNode, colour: string): Mesh | null =>
  buildShell(scene, name, meshes, body, colour, APRON);

/** The vest over a dressed model's top, or null when the model has none. */
export const buildVest = (scene: Scene, name: string, meshes: readonly AbstractMesh[], body: TransformNode, colour: string): Mesh | null =>
  buildShell(scene, name, meshes, body, colour, VEST);

/** The model's top (and trousers, `legs`) on one skeleton, the first of it, and the figure in it; null without any. */
export const clothOf = (meshes: readonly AbstractMesh[], body: TransformNode, legs: boolean): { meshes: Mesh[]; into: Mesh; frame: Frame } | null => {
  const all = meshes.filter((m): m is Mesh => m instanceof MeshClass && m.getTotalVertices() > 0);
  const cloth = all.filter((m) => {
    const part = toonSourceOf(m)?.source.part;
    return (part === "torso" || (legs && part === "legs")) && m.skeleton !== null;
  });
  const into = cloth[0];
  if (!into) return null;
  const frame = frameOf(all.filter((m) => m.skeleton === into.skeleton), body);
  return frame && { meshes: cloth.filter((m) => m.skeleton === into.skeleton), into, frame };
};

/** Puts a mesh made in the space of `into` where that is, on its skeleton. */
export const hangWith = (mesh: Mesh, into: Mesh): void => {
  mesh.skeleton = into.skeleton;
  mesh.numBoneInfluencers = into.numBoneInfluencers;
  mesh.parent = into.parent;
  mesh.position.copyFrom(into.position);
  mesh.rotationQuaternion = into.rotationQuaternion?.clone() ?? null;
  mesh.rotation.copyFrom(into.rotation);
  mesh.scaling.copyFrom(into.scaling);
  mesh.isPickable = false;
  roomToMove(mesh);
};

const buildShell = (scene: Scene, name: string, meshes: readonly AbstractMesh[], body: TransformNode, colour: string, cut: Cut): Mesh | null => {
  const cloth = clothOf(meshes, body, cut.legs);
  if (!cloth) return null;
  const { into, frame } = cloth;
  const shell: Shell = { positions: [], normals: [], indices: [], skin: new Map() };
  for (const m of cloth.meshes) copyCut(m, into, frame, cut, shell);
  if (shell.indices.length === 0) return null;
  const apron = new MeshClass(name, scene);
  const data = new VertexData();
  data.positions = shell.positions;
  data.normals = shell.normals;
  data.indices = shell.indices;
  data.applyToMesh(apron);
  for (const [kind, list] of shell.skin) apron.setVerticesData(kind, list, false, 4);
  const c = Color3.FromHexString(colour);
  const colours: number[] = [];
  for (let i = 0; i < shell.positions.length / 3; i++) colours.push(c.r, c.g, c.b, 1);
  apron.setVerticesData(VertexBuffer.ColorKind, colours);
  hangWith(apron, into);
  return apron;
};
