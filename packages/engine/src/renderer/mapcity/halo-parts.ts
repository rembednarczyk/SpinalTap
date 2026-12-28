import { type Mesh, MeshClass, type Scene, VertexData } from "../../babylon";
import { MeshSink } from "../mesh-sink";
import { type PoolGround, type SheetOf, poolSheet } from "./lamp-pool";

/** The glows and pools of one lamp as the card takes them, its indices from its own first vertex; no normals, as `PropHaloMaterial` reads none. */
export interface HaloPart {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly uvs: Float32Array;
  readonly uvs2: Float32Array;
  readonly indices: Uint16Array;
}

interface Held {
  readonly part: HaloPart;
  readonly model: unknown;
  /** The places (x, z, the lamp's foot) of its pools where no ground was held yet. */
  readonly missing: readonly (readonly [number, number, number])[];
}

const packed = (s: MeshSink): HaloPart => ({
  positions: Float32Array.from(s.positions),
  colors: Float32Array.from(s.colors),
  uvs: Float32Array.from(s.uvs),
  uvs2: Float32Array.from(s.uvs2),
  indices: Uint16Array.from(s.indices),
});

/**
 * The lamps' halos, each made once for as long as its lamp stands (G-2101): the one mesh is put together again whenever a
 * block of furniture comes or goes, and to plan every lamp of the city for it, its pool's sheet among them, took longer than
 * the frame has. One whose pool reaches past the ground held is made again when more of that ground has come.
 */
export class HaloParts {
  private readonly held = new WeakMap<object, Held>();

  constructor(private readonly ground: PoolGround) {}

  /** The halos of `lamp` (a piece or a scene's light, by identity) as `plan` draws them; made again for another `model` of it. */
  of(lamp: object, model: unknown, plan: (sink: MeshSink, sheetOf: SheetOf) => void): HaloPart {
    const had = this.held.get(lamp);
    if (had && had.model === model && !had.missing.some(([x, z, foot]) => this.ground(x, z, foot) !== null)) return had.part;
    const missing: [number, number, number][] = [];
    const sink = new MeshSink();
    plan(sink, (x, z, size, foot) =>
      poolSheet(x, z, size, foot, (px, pz) => {
        const y = this.ground(px, pz, foot);
        if (y === null) missing.push([px, pz, foot]);
        return y;
      }),
    );
    const part = packed(sink);
    this.held.set(lamp, { part, model, missing });
    return part;
  }
}

/** One frozen, unpickable mesh of the parts in their order, or null without any. */
export const haloMesh = (scene: Scene, name: string, parts: readonly HaloPart[]): Mesh | null => {
  let vertices = 0;
  let count = 0;
  for (const p of parts) {
    vertices += p.positions.length / 3;
    count += p.indices.length;
  }
  if (count === 0) return null;
  const data = new VertexData();
  const positions = (data.positions = new Float32Array(vertices * 3));
  const colors = (data.colors = new Float32Array(vertices * 4));
  const uvs = (data.uvs = new Float32Array(vertices * 2));
  const uvs2 = (data.uvs2 = new Float32Array(vertices * 2));
  const indices = (data.indices = new Uint32Array(count));
  let base = 0;
  let at = 0;
  for (const p of parts) {
    positions.set(p.positions, base * 3);
    colors.set(p.colors, base * 4);
    uvs.set(p.uvs, base * 2);
    uvs2.set(p.uvs2, base * 2);
    for (let i = 0; i < p.indices.length; i++) indices[at + i] = base + p.indices[i]!;
    base += p.positions.length / 3;
    at += p.indices.length;
  }
  const mesh = new MeshClass(name, scene);
  data.applyToMesh(mesh, false);
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  return mesh;
};
