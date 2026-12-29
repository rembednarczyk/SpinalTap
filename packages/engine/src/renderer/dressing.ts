import type { EntityId, Vec3, ViewDescriptor } from "@seki/core";
import { type ChunkDef, WORLD_CHUNKS, chunkAt, distanceToRect, groundY } from "@seki/sim";
import { type Mesh, MeshClass, type Scene, VertexData } from "../babylon";
import type { ToonMaterials } from "../npr/toon-material";
import { type DressBlock, type DressSign, planDressing } from "./dressing-plan";
import type { MeshSink } from "./mesh-sink";
import { planSidewalks } from "./sidewalk-plan";

type BlockView = Extract<ViewDescriptor, { kind: "block" }>;
type NeonView = Extract<ViewDescriptor, { kind: "neon" }>;

/**
 * What a sink holds, in typed arrays (G-2042): Babylon keeps what a mesh is made of for as long as the mesh (a lost WebGL
 * context comes back from it). Of the sink's plain arrays that was most of the game's heap, every number an object of its
 * own once the engine had read them, and a full collection walked them all; a typed array lies outside the heap in half the bytes.
 */
export const sinkData = (sink: MeshSink, uv2 = false): VertexData => {
  const data = new VertexData();
  data.positions = new Float32Array(sink.positions);
  data.normals = new Float32Array(sink.normals);
  data.colors = new Float32Array(sink.colors);
  data.uvs = new Float32Array(sink.uvs);
  if (uv2) data.uvs2 = new Float32Array(sink.uvs2);
  if (sink.uvs3.length > 0 && sink.uvs3.length === sink.vertexCount * 2) data.uvs3 = new Float32Array(sink.uvs3);
  // The card reads index 65535 as the end of a strip, so 16 bits do for up to 65535 vertices.
  data.indices = sink.vertexCount > 65535 ? new Uint32Array(sink.indices) : new Uint16Array(sink.indices);
  return data;
};

/** Bakes a sink into a frozen, unpickable mesh with colours per vertex. */
export const sinkToMesh = (scene: Scene, name: string, sink: MeshSink, uv2 = false): Mesh => {
  const data = sinkData(sink, uv2);
  const mesh = new MeshClass(name, scene);
  data.applyToMesh(mesh, false);
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  return mesh;
};

const placeKey = (p: Vec3): string => `${p.x.toFixed(2)}:${p.y.toFixed(2)}:${p.z.toFixed(2)}`;

/**
 * How far past its bounds a point may lie and still be a placement of the chunk (m): a chunk places its props within its
 * bounds, and a point of the same placement key lies within 0.01 m of one.
 */
export const PLACED_IN = 0.05;

/** Whether skinned buildings are drawn by the city kit, bare (no kit), or not known yet. */
export type KitState = "pending" | "kit" | "bare";

interface Bucket {
  readonly blocks: Map<EntityId, DressBlock>;
  readonly signs: Map<EntityId, DressSign>;
  mesh: Mesh | null;
  dirty: boolean;
}

export interface WorldDressingHooks {
  /** A dressing mesh was built: it casts the moon shadow. */
  readonly built?: (mesh: Mesh) => void;
  /** A dressing mesh is about to be disposed. */
  readonly released?: (mesh: Mesh) => void;
}

/**
 * Procedural set dressing for every streaming chunk (ADR-0027, W9): blocks are grouped by the
 * chunk they stand in; a chunk's dressing is baked into one vertex-coloured mesh when its blocks
 * stream in and released when the last of them streams out. Rebuilt lazily, once per frame at
 * most. While the city kit is still loading nothing is built, so skinned buildings are never
 * dressed twice.
 */
export class WorldDressing {
  private readonly buckets = new Map<string, Bucket>();
  private readonly where = new Map<EntityId, string>();
  private readonly all = new Map<EntityId, DressBlock>();
  private kit: KitState;

  constructor(
    private readonly scene: Scene,
    private readonly materials: ToonMaterials,
    kit: KitState,
    private readonly hooks: WorldDressingHooks = {},
    private readonly chunks: readonly ChunkDef[] = WORLD_CHUNKS,
  ) {
    this.kit = kit;
  }

  /** The prop placements of each chunk asked about so far (ADR-0115 C2: read when a block at a point of it comes in, not the whole table at once). */
  private readonly placements = new Map<string, ReadonlySet<string>>();

  /**
   * Chunk a prop at this point belongs to: by its placement (the first chunk in the table that places a prop there: chunk
   * bounds overlap, so position alone is not enough), else the chunk it lies in, else the nearest. A chunk places its
   * props within its bounds (`PLACED_IN`, a test checks every chunk), so only the chunks round the point are read.
   */
  chunkOf(p: Vec3): string {
    const key = placeKey(p);
    for (const c of this.chunks) {
      const b = c.bounds;
      if (p.x < b.minX - PLACED_IN || p.x > b.maxX + PLACED_IN || p.z < b.minZ - PLACED_IN || p.z > b.maxZ + PLACED_IN) continue;
      let placed = this.placements.get(c.id);
      if (!placed) this.placements.set(c.id, (placed = new Set(c.props.map((q) => placeKey(q.center)))));
      if (placed.has(key)) return c.id;
    }
    const inside = chunkAt(p.x, p.z, this.chunks);
    if (inside) return inside.id;
    let best = "";
    let dist = Infinity;
    for (const c of this.chunks) {
      const d = distanceToRect(p.x, p.z, c.bounds);
      if (d < dist) {
        dist = d;
        best = c.id;
      }
    }
    return best;
  }

  setKit(state: KitState): void {
    if (state === this.kit) return;
    this.kit = state;
    for (const b of this.buckets.values()) b.dirty = true;
  }

  addBlock(id: EntityId, view: BlockView, center: Vec3): void {
    const block: DressBlock = {
      center: { x: center.x, y: center.y, z: center.z },
      size: view.size,
      material: view.material,
      ...(view.skin ? { skin: view.skin } : {}),
      ...(view.rungs ? { rungs: view.rungs } : {}),
      ...(view.slope ? { slope: view.slope } : {}),
    };
    this.bucketFor(id, center).blocks.set(id, block);
    this.all.set(id, block);
  }

  addSign(id: EntityId, view: NeonView, center: Vec3): void {
    this.bucketFor(id, center).signs.set(id, { center: { x: center.x, y: center.y, z: center.z }, size: view.size });
  }

  remove(id: EntityId): void {
    const key = this.where.get(id);
    if (key === undefined) return;
    this.where.delete(id);
    this.all.delete(id);
    const b = this.buckets.get(key);
    if (!b) return;
    b.blocks.delete(id);
    b.signs.delete(id);
    b.dirty = true;
  }

  /** Chunks with at least one block in view: resident, from the renderer's side. */
  residentChunks(): ReadonlySet<string> {
    const out = new Set<string>();
    for (const [key, b] of this.buckets) if (b.blocks.size > 0 && key !== "") out.add(key);
    return out;
  }

  /** Rebuilds the chunks whose blocks changed. Call once per frame before rendering. */
  flush(): boolean {
    if (this.kit === "pending") return false;
    let changed = false;
    const world = [...this.all.values()];
    for (const [key, b] of this.buckets) {
      if (!b.dirty) continue;
      b.dirty = false;
      changed = true;
      if (b.mesh) {
        this.hooks.released?.(b.mesh);
        b.mesh.dispose(false, false);
        b.mesh = null;
      }
      if (b.blocks.size === 0) {
        this.buckets.delete(key);
        continue;
      }
      const ids = [...b.blocks.keys()].sort((x, y) => x - y);
      const sink = planDressing({
        blocks: ids.map((id) => b.blocks.get(id)).filter((x): x is DressBlock => x !== undefined),
        world,
        signs: [...b.signs.values()],
        kit: this.kit === "kit",
        ground: groundY,
      });
      // The chunk's sidewalks and crossings (ADR-0041) go into the same mesh.
      planSidewalks(sink, key);
      if (sink.empty) continue;
      const mesh = sinkToMesh(this.scene, `dressing-${key || "free"}`, sink);
      mesh.material = this.materials.get("dressing");
      b.mesh = mesh;
      this.hooks.built?.(mesh);
    }
    return changed;
  }

  /** Dressing meshes currently built (debug and tests). */
  get meshes(): Mesh[] {
    return [...this.buckets.values()].flatMap((b) => (b.mesh ? [b.mesh] : []));
  }

  private bucketFor(id: EntityId, center: Vec3): Bucket {
    this.remove(id);
    const key = this.chunkOf(center);
    let b = this.buckets.get(key);
    if (!b) {
      b = { blocks: new Map(), signs: new Map(), mesh: null, dirty: true };
      this.buckets.set(key, b);
    }
    b.dirty = true;
    this.where.set(id, key);
    return b;
  }
}
