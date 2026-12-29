import { type Material, type Mesh, MeshClass, type Scene, VertexBuffer } from "../../babylon";

/**
 * One of Alchemia's meshes made over frames (G-2265), as the street furniture's blocks are by `SlicedBake`:
 * its parts write into small sinks, each packed into typed arrays once full, and the packed mesh goes to
 * the card one kind of vertex data at a time. `step` is one such piece of work, so whoever runs it can
 * stop after any of them; the mesh stays off, and is not `mesh` yet, until the last. The same vertices,
 * in the same order, as all the parts written into one sink.
 */

/** What a part is written into: the city kit's `GeometrySink` or the props' `MeshSink`. */
export interface PartSink {
  readonly positions: number[];
  readonly normals: number[];
  readonly uvs: number[];
  readonly colors: number[];
  readonly indices: number[];
  readonly vertexCount: number;
}

/** A part of the mesh, written into the sink it is given (its indices from that sink's start). */
export type MeshPart<S extends PartSink> = (sink: S) => void;

/** Vertices a sink is packed at. */
const CHUNK = 4096;

const KINDS = [
  { key: "positions", kind: VertexBuffer.PositionKind, size: 3 },
  { key: "normals", kind: VertexBuffer.NormalKind, size: 3 },
  { key: "uvs", kind: VertexBuffer.UVKind, size: 2 },
  { key: "colors", kind: VertexBuffer.ColorKind, size: 4 },
] as const;

type Key = (typeof KINDS)[number]["key"];
type Chunk = Readonly<Record<Key, Float32Array>> & { readonly indices: Uint32Array };

export class SlicedMesh<S extends PartSink> {
  private next = 0;
  private sink: S;
  private chunks: Chunk[] = [];
  private vertices = 0;
  private indices = 0;
  /** The mesh under way, once its parts are packed, and how many kinds it has. */
  private made: Mesh | null = null;
  private kinds = 0;
  private done = false;

  constructor(
    private readonly scene: Scene,
    private readonly name: string,
    private readonly material: Material,
    private readonly parts: readonly MeshPart<S>[],
    private readonly newSink: () => S,
  ) {
    this.sink = newSink();
  }

  /** The mesh once it is whole; null before, and when its parts drew nothing. */
  get mesh(): Mesh | null {
    return this.done ? this.made : null;
  }

  /** Its parts and vertex data, one piece at a time until it is whole or `stop()`, asked after each. True once whole. */
  run(stop: () => boolean): boolean {
    while (!this.done) {
      this.step();
      if (stop()) break;
    }
    return this.done;
  }

  private step(): void {
    if (this.next < this.parts.length) {
      this.parts[this.next++]!(this.sink);
      if (this.sink.vertexCount >= CHUNK || this.next === this.parts.length) this.pack();
    } else if (this.indices === 0) {
      // Nothing to draw: no mesh.
      this.done = true;
    } else if (this.kinds < KINDS.length) {
      // The positions first: with them the mesh has its bounds.
      const { key, kind, size } = KINDS[this.kinds++]!;
      this.made ??= this.begin();
      this.made.setVerticesData(kind, this.join(key, new Float32Array(this.vertices * size)), false, size);
    } else {
      this.made!.setIndices(this.join("indices", new Uint32Array(this.indices)), this.vertices);
      this.made!.freezeWorldMatrix();
      this.chunks = [];
      this.done = true;
    }
  }

  private begin(): Mesh {
    const m = new MeshClass(this.name, this.scene);
    m.setEnabled(false);
    m.material = this.material;
    m.isPickable = false;
    return m;
  }

  private pack(): void {
    const s = this.sink;
    const base = this.vertices;
    const indices = Uint32Array.from(s.indices);
    for (let i = 0; i < indices.length; i++) indices[i]! += base;
    this.chunks.push({ positions: Float32Array.from(s.positions), normals: Float32Array.from(s.normals), uvs: Float32Array.from(s.uvs), colors: Float32Array.from(s.colors), indices });
    this.vertices += s.vertexCount;
    this.indices += indices.length;
    this.sink = this.newSink();
  }

  private join<T extends Float32Array | Uint32Array>(key: Key | "indices", out: T): T {
    let at = 0;
    for (const c of this.chunks) {
      out.set(c[key], at);
      at += c[key].length;
    }
    return out;
  }

  /** The mesh, whole or under way, and all kept for it go. */
  dispose(): void {
    this.made?.dispose(false, false);
    this.made = null;
    this.chunks = [];
    this.next = this.parts.length;
    this.done = true;
  }
}
