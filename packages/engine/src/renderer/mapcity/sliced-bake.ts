import { type Mesh, MeshClass, type Scene, VertexBuffer, VertexData } from "../../babylon";
import { MeshSink } from "../mesh-sink";
import { type PackedMesh, type WorldProp, placeModel } from "./prop-batch";

/**
 * A mesh baked over frames (ADR-0050, the street furniture's near blocks): its parts write into
 * small sinks of `CHUNK` vertices, each turned into typed arrays once full, and the mesh is made
 * from the typed arrays in a frame of its own. So no frame pays for a block of some hundred
 * thousand vertices at once: not for growing its plain arrays (V8 copies a growing array whole,
 * five of them some megabytes each), not for converting them (Babylon makes a `Float32Array` of a
 * plain array as it uploads it) and not for its bounds over a plain array. After the parts come the
 * models put in place whole (the trees, nearly all the vertices), whose sizes are known: the packed
 * mesh is made with room for them and they are written straight into it (G-2132). The same vertices
 * as all of it baked into one `MeshSink`, in float32 as Babylon uploads them, the UVs in two bytes where that holds them.
 */

/** A part of the mesh, written into the sink it is given (its indices from that sink's start). */
export type BakePart = (sink: MeshSink) => void;

/** A model put in place whole after the parts; `model` gives the same one every time it is asked. */
export interface Placement {
  readonly model: () => MeshSink;
  readonly at: WorldProp;
}

/** Vertices a chunk is closed at. */
const CHUNK = 8192;

type Key = "positions" | "normals" | "colors" | "uvs";

/** Whether two bytes hold each of `values` as it is. */
const isWhole = (values: ArrayLike<number>): boolean => Array.prototype.every.call(values, (v: number) => v >= 0 && v <= 65535 && Number.isInteger(v));

export class SlicedBake {
  private next = 0;
  private placed = 0;
  private sink = new MeshSink();
  private readonly chunks: PackedMesh[] = [];
  /** Vertices and indices written so far. */
  private vertices = 0;
  private indices = 0;
  private own = 0;
  private packedMesh: PackedMesh | null = null;

  constructor(
    private readonly parts: readonly BakePart[],
    private readonly placements: readonly Placement[] = [],
  ) {}

  /** All parts and models are in: the mesh can be made (`packed`). */
  get ready(): boolean {
    return this.packedMesh !== null && this.placed === this.placements.length;
  }

  get packed(): PackedMesh | null {
    return this.ready ? this.packedMesh : null;
  }

  /** The parts' indices, before those of the models, in their order; known once `ready`. */
  get ownIndices(): number {
    return this.own;
  }

  /** Bakes parts, packs them, then puts the models in place, until `stop()`, asked after each. */
  run(stop: () => boolean): void {
    while (!this.ready) {
      if (this.next < this.parts.length) {
        this.parts[this.next++]!(this.sink);
        if (this.sink.vertexCount >= CHUNK) this.close();
      } else if (!this.packedMesh) this.pack();
      else this.place(this.packedMesh, this.placements[this.placed++]!);
      if (stop()) return;
    }
  }

  /** Bakes all that is left at once. */
  finish(): PackedMesh {
    this.run(() => false);
    return this.packedMesh!;
  }

  private close(): void {
    const s = this.sink;
    if (s.vertexCount === 0) return;
    const base = this.vertices;
    const indices = new Uint32Array(s.indices.length);
    for (let i = 0; i < indices.length; i++) indices[i] = s.indices[i]! + base;
    this.chunks.push({ positions: Float32Array.from(s.positions), normals: Float32Array.from(s.normals), colors: Float32Array.from(s.colors), uvs: Float32Array.from(s.uvs), indices });
    this.vertices += s.vertexCount;
    this.indices += indices.length;
    this.sink = new MeshSink();
  }

  /** The packed mesh: the parts' chunks joined, with room for the models. */
  private pack(): void {
    this.close();
    this.own = this.indices;
    let vertices = this.vertices;
    let count = this.indices;
    for (const { model } of this.placements) {
      vertices += model().vertexCount;
      count += model().indices.length;
    }
    const join = <T extends Float32Array | Uint16Array>(key: Key, out: T): T => {
      let at = 0;
      for (const c of this.chunks) {
        out.set(c[key], at);
        at += c[key].length;
      }
      return out;
    };
    const indices = vertices > 65535 ? new Uint32Array(count) : new Uint16Array(count);
    let at = 0;
    for (const c of this.chunks) {
      indices.set(c.indices, at);
      at += c.indices.length;
    }
    const uvs = this.chunks.every((c) => isWhole(c.uvs)) ? new Uint16Array(vertices * 2) : new Float32Array(vertices * 2);
    this.packedMesh = {
      positions: join("positions", new Float32Array(vertices * 3)),
      normals: join("normals", new Float32Array(vertices * 3)),
      colors: join("colors", new Float32Array(vertices * 4)),
      uvs: join("uvs", uvs),
      indices,
    };
    this.chunks.length = 0;
  }

  private place(out: PackedMesh, { model, at }: Placement): void {
    placeModel(out, this.vertices, this.indices, model(), at);
    this.vertices += model().vertexCount;
    this.indices += model().indices.length;
  }
}

/** A frozen, unpickable mesh of packed arrays (as `sinkToMesh` makes of a sink), or null without triangles. */
export const packedToMesh = (scene: Scene, name: string, p: PackedMesh): Mesh | null => {
  if (p.indices.length === 0) return null;
  const data = new VertexData();
  data.positions = p.positions;
  data.normals = p.normals;
  data.colors = p.colors;
  if (p.uvs instanceof Float32Array) data.uvs = p.uvs;
  data.indices = p.indices;
  const mesh = new MeshClass(name, scene);
  data.applyToMesh(mesh, false);
  if (p.uvs instanceof Uint16Array) mesh.setVerticesBuffer(new VertexBuffer(scene.getEngine(), p.uvs, VertexBuffer.UVKind, false, false, 2, false, 0, 2, VertexBuffer.UNSIGNED_SHORT, false));
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  return mesh;
};
