import { type AbstractMesh, Color3, Matrix, type Mesh, MeshClass, type Scene, type TransformNode, Vector3, VertexBuffer, VertexData } from "../babylon";
import { DENT_FLAG, plainWeights } from "../npr/cloth-dent";
import { isCollarBone } from "./humanoid-bones";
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
 * sides and back, without the sleeves. The ballistic vest (`vest-plate`, G-870) is a plate carrier
 * cut from it again, along straight edges: a front and a back panel from the breastbone to the waist, open at the sides,
 * joined by straps over the shoulders, standing further off so that the bust and the cloth's folds
 * stay under it in every pose.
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
  /** It is cloth: it gives way under an arm and goes with the shoulders. */
  readonly gives: boolean;
  /**
   * Straps from the bib over the shoulders up to `top`: their inner and outer edge off the centre
   * line, against the model's height. The panel takes the cloth facing any way (a fold or an inner
   * layer facing in stays under the outer layer's copy); the straps only the cloth facing out from
   * the centre line or up over the shoulders, not the lining of a collar, whose normals point at
   * the neck and would push the shell into it.
   */
  readonly straps?: { readonly inner: number; readonly outer: number; readonly top: number };
}

/** Hem just under the crotch (clear of a seated keeper's thighs), bib at the chest, about 15 cm half-width on a 1.7 m figure. */
const APRON: Cut = { hem: 0.48, bib: 0.74, halfWidth: 0.09, front: true, legs: true, lift: 0.012, gives: true };
/** From the waist to the armpits, round the body, narrower than the arms hanging at its sides. */
const VEST: Cut = { hem: 0.53, bib: 0.79, halfWidth: 0.09, front: false, legs: false, lift: 0.012, gives: true };
/**
 * The plate carrier: from above the hem of a shirt to the breastbone, about 8.5 cm half-width on a
 * 1.7 m figure (open sides, inside the arms when they come forward to aim), straps 5.5 to 8.5 cm off
 * the centre line over the shoulders, clear of the collar's points with the arms leant out (G-2011). Two and a half centimetres off the cloth:
 * the skin under a VRoid top comes up close to it at the bust.
 */
const PLATE: Cut = { hem: 0.6, bib: 0.775, halfWidth: 0.05, front: false, legs: false, lift: 0.025, gives: false, straps: { inner: 0.032, outer: 0.051, top: 0.82 } };
/** The straps take the cloth facing at least this much up, over the shoulders. */
const OVER = 0.4;

const SKIN_KINDS = [VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind, VertexBuffer.MatricesIndicesExtraKind, VertexBuffer.MatricesWeightsExtraKind] as const;

interface Frame {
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

const BONE_KINDS: ReadonlySet<string> = new Set([VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesIndicesExtraKind]);

/** Which bones a plate hangs on where the cloth hangs on `bones`: on the chest, not on the collar bones, which turn into it as she runs (G-2252). */
const offCollar = (bones: ArrayLike<number>, src: Mesh): number[] =>
  Array.from(bones, (i) => {
    const bone = src.skeleton?.bones[i];
    return bone && isCollarBone(bone.name) ? (bone.getParent()?.getIndex() ?? i) : i;
  });

/** How much of the figure's front or back a plate's way out takes, against the cloth's own normal. */
const FLAT = 0.6;
/** The least share of its way that takes it off the cloth: on a fold's side it would go out without end. */
const STEEP = 0.7;

/**
 * Which way a plate stands off the cloth, in the space of its mesh: forward or back and up, never aside. Along the normals of a
 * jacket's folds and lapels its straight edges came out in teeth (ADR-0132 E8s).
 */
const plateWay = (src: Mesh, f: Frame): ((p: Vector3, n: Vector3) => Vector3) => {
  const back = Matrix.Invert(src.computeWorldMatrix(true));
  const [forward, right] = [f.forward, f.right].map((v) => Vector3.TransformNormal(v, back).normalize()) as [Vector3, Vector3];
  const middle = Vector3.TransformCoordinates(f.centre, back);
  return (p, n) => {
    const side = Vector3.Dot(p.subtract(middle), forward) < 0 ? -FLAT : FLAT;
    return n.subtract(right.scale(Vector3.Dot(n, right))).addInPlace(forward.scale(side)).normalize();
  };
};

/** Writes vertices of `src` into the shell, lifted off the cloth, in the space of the first cloth mesh (`toInto`). */
const writerOf = (src: Mesh, toInto: Matrix, f: Frame, { lift, gives }: Cut, out: Shell) => {
  const way = gives ? null : plateWay(src, f);
  const pos = src.getVerticesData(VertexBuffer.PositionKind)!;
  const nor = src.getVerticesData(VertexBuffer.NormalKind)!;
  // An apron and a vest give way under an arm as the cloth they are cut of (`npr/cloth-dent.ts`); a plate does not.
  const skins = SKIN_KINDS.map((k) => {
    const data = src.getVerticesData(k);
    if (!data || gives) return [k, data] as const;
    return [k, BONE_KINDS.has(k) ? offCollar(data, src) : k === VertexBuffer.MatricesWeightsKind ? plainWeights(data) : data] as const;
  });
  const push = (p: Vector3, own: Vector3, skin: (kind: string, data: ArrayLike<number>) => readonly number[]): number => {
    const n = way ? way(p, own) : own;
    // Aslant to the cloth it goes further, to lie as far off it.
    const far = way ? lift / Math.max(STEEP, Vector3.Dot(n, own)) : lift;
    const pi = Vector3.TransformCoordinates(p.addInPlace(n.scale(far)), toInto);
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

/** The outline as convex pieces of world space: the panel between hem and bib, and a strap on each shoulder. */
const outlineOf = (f: Frame, cut: Cut): Plane[][] => {
  const h = (at: number, below: boolean): Plane => (below ? { normal: Vector3.Down(), d: f.up + at * f.height } : { normal: Vector3.Up(), d: -(f.up + at * f.height) });
  const r = Vector3.Dot(f.centre, f.right);
  const from = (x: number): Plane => ({ normal: f.right.clone(), d: -r - x * f.height });
  const to = (x: number): Plane => ({ normal: f.right.negate(), d: r + x * f.height });
  const pieces = [[h(cut.hem, false), h(cut.bib, true), from(-cut.halfWidth), to(cut.halfWidth)]];
  if (cut.front) pieces[0]!.push({ normal: f.forward.clone(), d: -Vector3.Dot(f.centre, f.forward) });
  const s = cut.straps;
  if (s) for (const [a, b] of [[s.inner, s.outer], [-s.outer, -s.inner]] as const) pieces.push([h(cut.bib, false), h(s.top, true), from(a), to(b)]);
  return pieces;
};

/** Copies the triangles of `src` the cut takes into `out`, in the space of `into` (the first cloth mesh). */
const copyCut = (src: Mesh, into: Mesh, f: Frame, cut: Cut, out: Shell): void => {
  const nor = src.getVerticesData(VertexBuffer.NormalKind);
  const idx = src.getIndices();
  if (!src.getVerticesData(VertexBuffer.PositionKind) || !nor || !idx) return;
  const world = src.computeWorldMatrix(true);
  const write = writerOf(src, world.multiply(Matrix.Invert(into.computeWorldMatrix(true))), f, cut, out);
  const pos = src.getVerticesData(VertexBuffer.PositionKind)!;
  const points = new Map<number, Vector3>();
  const wp = (i: number): Vector3 => {
    let p = points.get(i);
    if (!p) points.set(i, (p = Vector3.TransformCoordinatesFromFloatsToRef(pos[i * 3]!, pos[i * 3 + 1]!, pos[i * 3 + 2]!, world, new Vector3())));
    return p;
  };
  const outward = (p: Vector3, n: Vector3): boolean => {
    const out = p.subtract(f.centre);
    out.y = 0;
    return Vector3.Dot(n, out.normalize()) >= 0 || n.y >= OVER;
  };
  const outline = outlineOf(f, cut);
  const at = (b: Blend): Vector3 => b.reduce((s, [i, w]) => s.addInPlace(wp(i).scale(w)), Vector3.Zero());
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const [a, b, c] = [idx[t]!, idx[t + 1]!, idx[t + 2]!];
    const [pa, pb, pc] = [wp(a), wp(b), wp(c)];
    const normal = Vector3.Cross(pb.subtract(pa), pc.subtract(pa));
    if (normal.length() < 1e-9) continue;
    // Facing by the vertex normal (the sense of the winding depends on the mirrored glTF root).
    const facing = Vector3.TransformNormal(new Vector3(nor[a * 3]!, nor[a * 3 + 1]!, nor[a * 3 + 2]!), world).normalize();
    const straps = cut.straps !== undefined && outward(pa, facing);
    // Both windings: the apron takes the shared vertex-colour material, which culls back faces, and the
    // file's cloth may be double-sided under a mirrored root (glTF). The far copy hides in the body.
    for (const [k, piece] of outline.entries()) {
      if (k > 0 && !straps) continue;
      const poly = clipPolygon([[[a, 1]], [[b, 1]], [[c, 1]]], piece, at).map(write.blend);
      for (let j = 1; j + 1 < poly.length; j++) out.indices.push(poly[0]!, poly[j]!, poly[j + 1]!, poly[0]!, poly[j + 1]!, poly[j]!);
    }
  }
};

/** The ballistic vest over a dressed model's top in its own material (no vertex colour), or null when the model has none. */
export const buildPlate = (scene: Scene, name: string, meshes: readonly AbstractMesh[], body: TransformNode): Mesh | null =>
  buildShell(scene, name, meshes, body, null, PLATE);

/** The apron over a dressed model's cloth, or null when the model has no cloth to follow. */
export const buildApron = (scene: Scene, name: string, meshes: readonly AbstractMesh[], body: TransformNode, colour: string): Mesh | null =>
  buildShell(scene, name, meshes, body, colour, APRON);

/** The vest over a dressed model's top, or null when the model has none. */
export const buildVest = (scene: Scene, name: string, meshes: readonly AbstractMesh[], body: TransformNode, colour: string): Mesh | null =>
  buildShell(scene, name, meshes, body, colour, VEST);

const buildShell = (scene: Scene, name: string, meshes: readonly AbstractMesh[], body: TransformNode, colour: string | null, cut: Cut): Mesh | null => {
  const all = meshes.filter((m): m is Mesh => m instanceof MeshClass && m.getTotalVertices() > 0);
  const cloth = all.filter((m) => {
    const part = toonSourceOf(m)?.source.part;
    return (part === "torso" || (cut.legs && part === "legs")) && m.skeleton !== null;
  });
  const into = cloth[0];
  if (!into) return null;
  const frame = frameOf(all.filter((m) => m.skeleton === into.skeleton), body);
  if (!frame) return null;
  const shell: Shell = { positions: [], normals: [], indices: [], skin: new Map() };
  for (const m of cloth) if (m.skeleton === into.skeleton) copyCut(m, into, frame, cut, shell);
  if (shell.indices.length === 0) return null;
  const apron = new MeshClass(name, scene);
  const data = new VertexData();
  data.positions = shell.positions;
  data.normals = shell.normals;
  data.indices = shell.indices;
  data.applyToMesh(apron);
  for (const [kind, list] of shell.skin) apron.setVerticesData(kind, list, false, 4);
  if (colour) {
    const c = Color3.FromHexString(colour);
    const colours: number[] = [];
    for (let i = 0; i < shell.positions.length / 3; i++) colours.push(c.r, c.g, c.b, 1);
    apron.setVerticesData(VertexBuffer.ColorKind, colours);
  }
  apron.skeleton = into.skeleton;
  apron.numBoneInfluencers = into.numBoneInfluencers;
  apron.parent = into.parent;
  apron.position.copyFrom(into.position);
  apron.rotationQuaternion = into.rotationQuaternion?.clone() ?? null;
  apron.rotation.copyFrom(into.rotation);
  apron.scaling.copyFrom(into.scaling);
  apron.isPickable = false;
  roomToMove(apron);
  return apron;
};
