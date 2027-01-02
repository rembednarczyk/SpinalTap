/**
 * A dressed character's geometry and bones as plain numbers (ADR-0132 E2b), for the character preview and its
 * report (`tools/character-preview`). Nothing in the game reads it, so the bundler leaves it out of the game.
 */
import { type AbstractMesh, Matrix, Quaternion, type Skeleton, type TransformNode, Vector3, VertexBuffer } from "../babylon";
import type { Dressed } from "./character-models";
import { filedNormalsOf } from "./filed-mesh";
import { toonSourceOf } from "./model-library";
import { normaliseBoneName } from "./model-rig";
import { FACE_SHAPES, type FaceShape } from "./vrm-meta";

export type Point = readonly [number, number, number];

/** One drawn mesh of the model: a material of the file. Positions and normals are x, y, z a vertex. */
export interface FigurePart {
  /** The mesh's name in the file: "Face", "Body_primitive3". */
  readonly name: string;
  /** What the material paints: a `ModelPart`, or null for the shoes, the eyes and what is not named. */
  readonly role: string | null;
  readonly doubleSided: boolean;
  readonly positions: Float32Array;
  /** The file's, not those the sheet shading lights its head by. */
  readonly normals: Float32Array;
  /** Triangles; (b - a) x (c - a) points out of the front, the side the file means to be seen. */
  readonly indices: Uint32Array;
  /** The bone that holds each vertex the most, as an index into `FigureShape.boneNames`; -1 without a skeleton. */
  readonly bones: Int16Array;
}

export interface FigureShape {
  readonly parts: readonly FigurePart[];
  /** Normalised bone names (`normaliseBoneName`): "head", "lupperarm". */
  readonly boneNames: readonly string[];
  /** Where each of them is, in the same frame as the vertices. */
  readonly boneAt: readonly Point[];
}

export interface FigureFacts {
  readonly headHeight: number;
  readonly hipHeight: number;
  readonly masculine: boolean;
  readonly springs: boolean;
  /** Expressions the face has. */
  readonly face: readonly FaceShape[];
  readonly meshes: number;
  readonly triangles: number;
}

const drawn = (worn: Pick<Dressed, "model">): AbstractMesh[] => worn.model.meshes.filter((m) => m.getTotalVertices() > 0 && m.isEnabled());

export const figureFacts = (worn: Dressed): FigureFacts => ({
  headHeight: worn.retarget.headHeight,
  hipHeight: worn.retarget.hipHeight,
  masculine: worn.retarget.masculine,
  springs: worn.springs !== null,
  face: FACE_SHAPES.filter((s) => worn.model.face?.has(s)),
  meshes: drawn(worn).length,
  triangles: drawn(worn).reduce((n, m) => n + m.getTotalIndices() / 3, 0),
});

/** The world matrix with the whole chain of parents brought up to date. */
const worldOf = (node: TransformNode): Matrix => {
  if (node.parent) worldOf(node.parent as TransformNode);
  return node.computeWorldMatrix(true);
};

const strongestBone = (mesh: AbstractMesh, skeleton: Skeleton | null, indexOf: (name: string) => number): Int16Array => {
  const out = new Int16Array(mesh.getTotalVertices()).fill(-1);
  const joints = mesh.getVerticesData(VertexBuffer.MatricesIndicesKind);
  const weights = mesh.getVerticesData(VertexBuffer.MatricesWeightsKind);
  if (!skeleton || !joints || !weights) return out;
  const byJoint = new Map(skeleton.bones.map((b) => [b.getIndex(), indexOf(b.name)]));
  for (let v = 0; v < out.length; v++) {
    let best = 0;
    for (let k = 1; k < 4; k++) if (weights[v * 4 + k]! > weights[v * 4 + best]!) best = k;
    out[v] = byJoint.get(joints[v * 4 + best]!) ?? -1;
  }
  return out;
};

/** The vertices `used`, moved into the frame of `m`: points, or directions without its shift. */
const moved = (data: ArrayLike<number>, used: readonly number[], m: Matrix, direction: boolean): Float32Array => {
  const out = new Float32Array(used.length * 3);
  const v = new Vector3();
  used.forEach((from, to) => {
    const i = from * 3;
    if (direction) Vector3.TransformNormalFromFloatsToRef(data[i]!, data[i + 1]!, data[i + 2]!, m, v);
    else Vector3.TransformCoordinatesFromFloatsToRef(data[i]!, data[i + 1]!, data[i + 2]!, m, v);
    if (direction) v.normalize();
    out[to * 3] = v.x;
    out[to * 3 + 1] = v.y;
    out[to * 3 + 2] = v.z;
  });
  return out;
};

/** The primitives of a file share one vertex buffer: a part keeps the vertices its triangles use. */
const compact = (indices: ArrayLike<number>): { used: number[]; indices: Uint32Array } => {
  const to = new Map<number, number>();
  const used: number[] = [];
  const out = new Uint32Array(indices.length);
  for (let i = 0; i < indices.length; i++) {
    const from = indices[i]!;
    if (!to.has(from)) {
      to.set(from, used.length);
      used.push(from);
    }
    out[i] = to.get(from)!;
  }
  return { used, indices: out };
};

/** The model's own size and turn, without where the rig stands and leans: the frame of the bind pose. */
const ownFrame = (root: TransformNode): Matrix =>
  Matrix.Compose(root.scaling, root.rotationQuaternion ?? Quaternion.FromEulerAngles(root.rotation.x, root.rotation.y, root.rotation.z), Vector3.Zero());

/**
 * The model as it stands in the scene (`posed`: skinned, with its expression) or as the file binds it (`bind`:
 * the T-pose, whose girths do not depend on a clip), in metres; the floor is y = 0 and x is mirrored as in the scene.
 */
export const figureShape = (worn: Pick<Dressed, "model">, pose: "posed" | "bind"): FigureShape => {
  const names: string[] = [];
  const at: Point[] = [];
  const known = new Map<string, number>();
  const parts: FigurePart[] = [];
  const own = ownFrame(worn.model.root);
  for (const mesh of drawn(worn)) {
    const skeleton = mesh.skeleton;
    // A skinned mesh's bind pose is the skeleton's, whatever node carries it (glTF 2.0, 3.7.3.2).
    const world = pose === "bind" && skeleton ? own : worldOf(mesh);
    skeleton?.prepare(true);
    for (const bone of skeleton?.bones ?? []) {
      const name = normaliseBoneName(bone.name, worn.model.prefix);
      if (known.has(name)) continue;
      const node = bone.getTransformNode();
      const p =
        pose === "posed" && node
          ? (worldOf(node), node.getAbsolutePosition())
          : Vector3.TransformCoordinates(Matrix.Invert(bone.getAbsoluteInverseBindMatrix()).getTranslation(), world);
      known.set(name, names.length);
      names.push(name);
      at.push([p.x, p.y, p.z]);
    }
    const positions = pose === "posed" ? mesh.getPositionData(true, true) : mesh.getVerticesData(VertexBuffer.PositionKind);
    const inFile = filedNormalsOf(mesh);
    const normals = pose === "posed" ? mesh._getData({ applySkeleton: true, applyMorph: true, updatePositionsArray: false }, inFile, VertexBuffer.NormalKind) : inFile;
    const triangles = mesh.getIndices();
    if (!positions || !normals || !triangles) continue;
    const { used, indices } = compact(triangles);
    // The mirror of the file's frame into the scene's turns the triangles over: turned back, so the front stays the front.
    if (world.determinant() < 0) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
    const source = toonSourceOf(mesh)?.source;
    const bones = strongestBone(mesh, skeleton, (n) => known.get(normaliseBoneName(n, worn.model.prefix)) ?? -1);
    parts.push({
      name: mesh.name.startsWith(worn.model.prefix) ? mesh.name.slice(worn.model.prefix.length) : mesh.name,
      role: source?.part ?? null,
      doubleSided: source?.doubleSided ?? false,
      positions: moved(positions, used, world, false),
      normals: moved(normals, used, world, true),
      indices,
      bones: Int16Array.from(used, (v) => bones[v]!),
    });
  }
  return { parts, boneNames: names, boneAt: at };
};

/** Where the head bone is now, for a camera on the face; null on a model without one. */
export const headAt = (worn: Dressed): Point | null => {
  const bone = worn.retarget.anchorBone("head");
  if (!bone) return null;
  worldOf(bone);
  const p = bone.getAbsolutePosition();
  return [p.x, p.y, p.z];
};
