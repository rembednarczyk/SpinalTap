import { Buffer, type Material, MeshClass, type Mesh, type Scene, VertexBuffer } from "../../babylon";
import { AT, type TrialLevel, VERTEX_BYTES } from "./library";
import type { MatrixSkeleton } from "./matrix-skeleton";

/** Where a person's copy of a level lies in the mesh: its first vertex and the level's triangles. */
export interface TrialSlice {
  readonly offset: number;
  readonly level: TrialLevel;
}

/** Interleaved vertices of 48 bytes, by Babylon's kinds: where, how many numbers, their type, and whether they are 0..1. */
const LAYOUT = [
  { kind: VertexBuffer.PositionKind, at: AT.position, size: 3, type: VertexBuffer.FLOAT, unit: false },
  { kind: VertexBuffer.NormalKind, at: AT.normal, size: 3, type: VertexBuffer.FLOAT, unit: false },
  { kind: VertexBuffer.UVKind, at: AT.uv, size: 2, type: VertexBuffer.FLOAT, unit: false },
  { kind: VertexBuffer.ColorKind, at: AT.color, size: 4, type: VertexBuffer.UNSIGNED_BYTE, unit: true },
  { kind: VertexBuffer.MatricesIndicesKind, at: AT.bones, size: 4, type: VertexBuffer.UNSIGNED_SHORT, unit: false },
  { kind: VertexBuffer.MatricesWeightsKind, at: AT.weights, size: 4, type: VertexBuffer.UNSIGNED_BYTE, unit: true },
] as const;

export interface TrialMeshOptions {
  readonly name: string;
  readonly scene: Scene;
  readonly material: Material;
  readonly skeleton: MatrixSkeleton;
  /** Everyone's vertices, laid out once. */
  readonly vertices: Uint8Array;
  /** The most indices it may ever draw. */
  readonly maxIndices: number;
  /** Bones a vertex may hang on. */
  readonly influences: number;
}

/**
 * One of the trial crowd's three meshes (T0): the vertices of many people in one buffer, and the list of the triangles
 * drawn now, written again when somebody's version changes. One draw call a pass, whoever is in it.
 */
export class TrialMesh {
  readonly mesh: Mesh;
  private readonly buffer: Buffer;
  private readonly indices: Uint32Array;
  /** Triangles drawn now. */
  triangles = 0;

  constructor(private readonly options: TrialMeshOptions) {
    const { scene, vertices, maxIndices, name } = options;
    const engine = scene.getEngine();
    this.buffer = new Buffer(engine, vertices, true, VERTEX_BYTES, false, false, true);
    const mesh = new MeshClass(name, scene);
    for (const l of LAYOUT) mesh.setVerticesBuffer(new VertexBuffer(engine, this.buffer, l.kind, true, false, VERTEX_BYTES, false, l.at, l.size, l.type, l.unit, true), false, vertices.byteLength / VERTEX_BYTES);
    this.indices = new Uint32Array(maxIndices);
    mesh.setIndices(this.indices, vertices.byteLength / VERTEX_BYTES, true);
    mesh.material = options.material;
    mesh.skeleton = options.skeleton;
    mesh.numBoneInfluencers = options.influences;
    mesh.isPickable = false;
    mesh.doNotSyncBoundingInfo = true;
    // The people stand all round the camera and the bones place them, not the mesh.
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.freezeWorldMatrix();
    mesh.setEnabled(false);
    this.mesh = mesh;
  }

  /** Draws these slices and no others. */
  draw(slices: readonly TrialSlice[]): void {
    let n = 0;
    for (const { offset, level } of slices) for (const i of level.indices) this.indices[n++] = i + offset;
    this.triangles = n / 3;
    this.mesh.setEnabled(n > 0);
    const sub = this.mesh.subMeshes[0];
    const buffer = this.mesh.geometry?.getIndexBuffer();
    if (!sub || !buffer || n === 0) return;
    sub.indexCount = n;
    this.options.scene.getEngine().updateDynamicIndexBuffer(buffer, this.indices.subarray(0, n));
  }

  /** The vertices from `first` on changed: `count` of them go to the card. */
  upload(first: number, count: number): void {
    const { vertices } = this.options;
    this.buffer.updateDirectly(new Uint8Array(vertices.buffer, vertices.byteOffset + first * VERTEX_BYTES, count * VERTEX_BYTES), first * VERTEX_BYTES, undefined, true);
  }

  /** Bytes of the vertices and the triangles on the card. */
  get bytes(): number {
    return this.options.vertices.byteLength + this.indices.byteLength;
  }

  dispose(): void {
    this.mesh.dispose();
    this.buffer.dispose();
  }
}
