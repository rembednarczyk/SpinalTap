import { type AbstractMesh, type Mesh, VertexBuffer } from "../babylon";

/*
 * A file's meshes as they came, for whoever fits something to them (G-2098, G-2110). `readFigure` writes the clothes'
 * room into their weights, takes a belt in under the top and leaves covered skin out, all in the file's own geometry: a
 * jacket fitted to that came out up to 4 cm off its place.
 */

export interface Filed {
  readonly at: ArrayLike<number> | null;
  readonly bones: ArrayLike<number> | null;
  readonly weights: ArrayLike<number> | null;
  readonly triangles: ArrayLike<number> | null;
}
const read = (mesh: AbstractMesh): Filed => {
  const [at, bones, weights] = [VertexBuffer.PositionKind, VertexBuffer.MatricesIndicesKind, VertexBuffer.MatricesWeightsKind].map((k) => mesh.getVerticesData(k));
  return { at: at ?? null, bones: bones ?? null, weights: weights ?? null, triangles: mesh.getIndices() };
};

const kept = new WeakMap<object, Filed>();

/** Keeps what the meshes are now, once for a file's own geometry; before anything is changed in it. */
export const keepFiled = (meshes: readonly AbstractMesh[]): void => {
  for (const m of meshes) {
    const { geometry } = m as Mesh;
    if (geometry && !kept.has(geometry)) kept.set(geometry, read(m));
  }
};

/** The mesh as its file has it. */
export const filedOf = (mesh: AbstractMesh): Filed => kept.get((mesh as Mesh).geometry ?? mesh) ?? read(mesh);

type Floats = NonNullable<ReturnType<AbstractMesh["getVerticesData"]>>;
/** The normals of a file's geometry that was given others to be lit by. A look into the file's own bytes, which its other meshes hold anyway. */
const turned = new WeakMap<object, Floats>();

/** Keeps the normals of the file before the sheet shading gives a head others (`head-form.ts`, ADR-0142). */
export const keepNormals = (mesh: AbstractMesh, normals: Floats): void => {
  const { geometry } = mesh as Mesh;
  if (geometry && !turned.has(geometry)) turned.set(geometry, normals);
};

/** Which way a mesh's surface faces, as its file has it: for whoever measures it or fits something over it. What it is lit by is its `NormalKind`. */
export const filedNormalsOf = (mesh: AbstractMesh): Floats | null => turned.get((mesh as Mesh).geometry ?? mesh) ?? mesh.getVerticesData(VertexBuffer.NormalKind);
