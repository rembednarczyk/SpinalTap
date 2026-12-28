import type { Transform } from "@seki/core";
import { type GlowLayer, type Mesh, MeshClass, MultiMaterial, type Plane, type Scene, type ShaderMaterial, SubMesh, type Vector3, VertexBuffer } from "../babylon";
import { GLASS_TINT_KIND, keepOutOfGlow } from "./vehicle-glass";
import { rampPitch } from "./alchemia/parking-traffic";
import type { BeaconLamp } from "./vehicle-hover-fx";
import type { VehicleTemplate } from "./vehicle-models";
import { poseWheels } from "./vehicle-wheels";
import { poseDoor } from "./vehicle-door";
import { writeTailLevel } from "./tail-lamps";
import { VertexRanges } from "./vertex-ranges";

/**
 * Writes a template turned by the yaw and moved to the transform into `positions` and `normals` at
 * vertex `offset`; on Alchemia's ramp down to P-1 its nose tipped to the ramp's grade first
 * (`rampPitch`), a car with physics (ADR-0097) by its own tilt, its wheels turned on it; `dark` the light bar's
 * lamp folded into a point (a hover's, `vehicle-hover-fx.ts`), and its reversing lamps unless `backwards` (ADR-0134 stage 2).
 */
/** Scratch for a template with its wheels posed (`poseWheels`), written and read within one `placeTemplate`. */
const posed = { positions: new Float32Array(0), normals: new Float32Array(0) };

export const placeTemplate = (t: VehicleTemplate, positions: Float32Array, normals: Float32Array, offset: number, tr: Transform, dark: BeaconLamp | null = null, backwards = false): void => {
  const c = Math.cos(tr.yaw);
  const s = Math.sin(tr.yaw);
  // A car with physics brings its own tilt: its nose up is the negative of its pitch.
  const pitch = tr.tilt ? -tr.tilt.pitch : rampPitch(tr.position.x, tr.position.z, tr.yaw);
  const roll = tr.tilt?.roll ?? 0;
  const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  const { x: px, y: py, z: pz } = tr.position;
  // A car with physics turns its close-up's wheels first (ADR-0097 §3).
  // And its driver's door up, while she gets in or out (21.11); a patrol car's other door too, for its crew (ADR-0116 stage 5b2).
  const shape = poseDoor(poseDoor(poseWheels(t, t.wheels, tr.wheels, posed), t.door, tr.door, posed), t.doorRight, tr.doorRight, posed);
  const src = shape.positions;
  const nsrc = shape.normals;
  let o = offset * 3;
  for (let i = 0; i < src.length; i += 3, o += 3) {
    // Over to its right about its own z (its right side down), nose up about its own x (its front +z), then its heading about y.
    const x0 = src[i] as number;
    const y0 = src[i + 1] as number;
    const x = x0 * cr + y0 * sr;
    const yr = y0 * cr - x0 * sr;
    const y = yr * cp + (src[i + 2] as number) * sp;
    const z = (src[i + 2] as number) * cp - yr * sp;
    positions[o] = px + x * c + z * s;
    positions[o + 1] = py + y;
    positions[o + 2] = pz - x * s + z * c;
    const nx0 = nsrc[i] as number;
    const ny0 = nsrc[i + 1] as number;
    const nx = nx0 * cr + ny0 * sr;
    const nyr = ny0 * cr - nx0 * sr;
    const ny = nyr * cp + (nsrc[i + 2] as number) * sp;
    const nz = (nsrc[i + 2] as number) * cp - nyr * sp;
    normals[o] = nx * c + nz * s;
    normals[o + 1] = ny;
    normals[o + 2] = -nx * s + nz * c;
  }
  if (dark && t.beacon) foldRange(positions, offset, t.beacon[dark]);
  if (!backwards && t.reverse) foldRange(positions, offset, t.reverse);
};

/** Folds a template's range `[first, count]` placed from vertex `offset` into its first vertex. */
const foldRange = (positions: Float32Array, offset: number, [first, count]: readonly [number, number]): void => {
  const at = (offset + first) * 3;
  foldVertices(positions, offset + first, count, { x: positions[at] ?? 0, y: positions[at + 1] ?? 0, z: positions[at + 2] ?? 0 });
};

/** Folds `count` vertices from `offset` into a point, so their triangles draw nothing. */
export const foldVertices = (positions: Float32Array, offset: number, count: number, p: { x: number; y: number; z: number }): void => {
  const end = (offset + count) * 3;
  for (let o = offset * 3; o < end; o += 3) {
    positions[o] = p.x;
    positions[o + 1] = p.y;
    positions[o + 2] = p.z;
  }
};

/** What of a fleet's vehicle the pool needs: where it is, its close-up, its place in the pool. */
export interface PoolMember {
  readonly transform: Transform;
  slot: number;
}

/**
 * The close-ups of the nearest few vehicles of a fleet (19.11): a fixed pool of places for one
 * close-up each (discrete LOD with a fixed pool of the finest level), in a mesh of its own so the
 * close-up can wear its own texture (`VehicleTemplate.skin`, user's notes of 21.11): one more draw
 * call while a close-up is shown, none otherwise. Each place is laid out once for the close-up's
 * topology; a vehicle takes a place, is written into it every frame it moves, and gives it back
 * folded. A close-up with panes (`VehicleTemplate.glass`, ADR-0131 stage 3b) has them drawn in a sub-mesh of their
 * own on the scene's glass (`vehicle-glass.ts`): the pool's indices every place's body first, then every place's
 * panes, two sub-meshes over the same vertices (one more draw call, after the opaque pass), the panes' tint per place.
 */
export class CloseUpPool<M extends PoolMember> {
  private mesh: Mesh | null = null;
  private positions = new Float32Array(0);
  private normals = new Float32Array(0);
  private colors = new Float32Array(0);
  /** Each vertex's glass tint (`GLASS_TINT_KIND`), with panes; and the tint each place was last written with (null: its file's). */
  private tints: Float32Array | null = null;
  private readonly tinted: (number | null | undefined)[] = [];
  private multi: MultiMaterial | null = null;
  private owners: (M | null)[] = [];
  private verts = 0;
  private painted = false;
  private retinted = false;
  private wrote = false;
  /** The places written and not yet sent: one car's, not the whole pool's (ADR-0079). */
  private readonly ranges = new VertexRanges();

  constructor(
    private readonly scene: Scene,
    private readonly name: string,
    private readonly glow: GlowLayer | null,
    /** The fleet's view test: the pool is in the view when one of its vehicles is. */
    private readonly inView: (planes: readonly Plane[]) => boolean,
  ) {}

  /** Places in the pool. */
  get places(): number {
    return this.owners.length;
  }

  /** A place's vertices: the close-up's that the pool is laid out for (0 with no pool). */
  get vertexCount(): number {
    return this.verts;
  }

  /** The vehicles holding a place now. */
  holders(): IterableIterator<[number, M | null]> {
    return this.owners.entries();
  }

  /**
   * Lays the pool out for `places` close-ups of `high` on `material`, their panes on `glass` (a sub-mesh of their own)
   * when it has some and a glass is given; none with no close-up. Every place is given back.
   */
  layout(high: VehicleTemplate | null, places: number, material: ShaderMaterial, glass: ShaderMaterial | null = null): void {
    for (const m of this.owners) if (m) m.slot = -1;
    const count = high ? places : 0;
    this.owners = Array.from({ length: count }, () => null);
    this.verts = high?.vertexCount ?? 0;
    this.ranges.clear();
    if (!high || count === 0) {
      this.mesh?.setEnabled(false);
      return;
    }
    const total = count * this.verts;
    this.positions = new Float32Array(total * 3);
    this.normals = new Float32Array(total * 3);
    this.colors = new Float32Array(total * 4);
    const uvs = new Float32Array(total * 2);
    const panes = glass ? high.glass : undefined;
    const [first, inPanes] = panes?.range ?? [0, 0];
    const body = count * (high.indices.length - inPanes);
    const indices = new Uint32Array(count * high.indices.length);
    let k = 0;
    let g = body;
    for (let slot = 0; slot < count; slot++) {
      const at = slot * this.verts;
      uvs.set(high.uvs, at * 2);
      this.colors.set(high.colors, at * 4);
      high.indices.forEach((i, j) => {
        if (j >= first && j < first + inPanes) indices[g++] = i + at;
        else indices[k++] = i + at;
      });
    }
    const mesh = this.mesh ?? this.createMesh();
    this.tints = panes ? new Float32Array(total) : null;
    this.tinted.length = 0;
    mesh.material = glass && panes ? this.multiOf(material, glass) : material;
    mesh.setVerticesData(VertexBuffer.PositionKind, this.positions, true, 3);
    mesh.setVerticesData(VertexBuffer.NormalKind, this.normals, true, 3);
    mesh.setVerticesData(VertexBuffer.UVKind, uvs, false, 2);
    mesh.setVerticesData(VertexBuffer.ColorKind, this.colors, true, 4);
    if (this.tints) mesh.setVerticesData(GLASS_TINT_KIND, this.tints, true, 1);
    else if (mesh.isVerticesDataPresent(GLASS_TINT_KIND)) mesh.removeVerticesData(GLASS_TINT_KIND);
    mesh.setIndices(indices, total);
    // `setIndices` leaves the mesh one sub-mesh over all its indices: the panes' made again after each.
    if (this.tints) {
      mesh.subMeshes = [];
      new SubMesh(0, 0, total, 0, body, mesh);
      new SubMesh(1, 0, total, body, indices.length - body, mesh);
    }
    mesh.setEnabled(false);
  }

  /** A free place for `m`, painted in the colours of its close-up `high`; false when none is free. */
  take(m: M, high: VehicleTemplate): boolean {
    const slot = this.owners.indexOf(null);
    if (slot < 0 || high.vertexCount !== this.verts) return false;
    this.owners[slot] = m;
    m.slot = slot;
    this.tinted[slot] = undefined;
    this.colors.set(high.colors, slot * this.verts * 4);
    this.painted = true;
    return true;
  }

  /** Gives back the place of `slot`: its close-up folded at `at`. */
  release(slot: number, at: { x: number; y: number; z: number }): void {
    const m = this.owners[slot];
    if (!m) return;
    foldVertices(this.positions, slot * this.verts, this.verts, at);
    this.ranges.add(slot * this.verts, this.verts);
    this.owners[slot] = null;
    m.slot = -1;
    this.wrote = true;
  }

  /**
   * Writes the close-up `high` of the holder of `slot` where its transform puts it, its panes' tint `tint` (null: its
   * file's, 0.25 ahead of the B-pillar and 0.65 behind it; a driving car other than hers all at `DRIVING_TINT`).
   */
  place(slot: number, high: VehicleTemplate, tr: Transform, dark: BeaconLamp | null = null, backwards = false, tint: number | null = null): void {
    placeTemplate(high, this.positions, this.normals, slot * this.verts, tr, dark, backwards);
    this.ranges.add(slot * this.verts, this.verts);
    this.wrote = true;
    const tints = this.tints;
    const own = high.glass?.tint;
    if (!tints || !own || this.tinted[slot] === tint) return;
    this.tinted[slot] = tint;
    const at = slot * this.verts;
    for (let i = 0; i < this.verts; i++) {
      const t = own[i] ?? 0;
      tints[at + i] = t > 0 ? (tint ?? t) : 0;
    }
    this.retinted = true;
  }

  /** The glass tint of each vertex of the pool (tests): null with no panes drawn. */
  get glassTints(): Float32Array | null {
    return this.tints;
  }

  /** The rear lamps' glass of the close-up `high` of `slot` at `level` (ADR-0134 stage 2): its colours sent with the next upload when it changed. */
  lightTail(slot: number, high: VehicleTemplate, level: number): void {
    const tail = high.tail;
    if (!tail || tail.length === 0 || this.colors[(slot * this.verts + (tail[0] ?? 0)) * 4 + 3] === level) return;
    writeTailLevel(this.colors, slot * this.verts, tail, level);
    this.painted = true;
    this.wrote = true;
  }

  /** Sends what changed this frame to the mesh, shown while a place is held; its bounds those of the fleet. */
  upload(min: Vector3, max: Vector3): void {
    const mesh = this.mesh;
    if (!mesh) return;
    const shown = this.owners.some((m) => m !== null);
    if (mesh.isEnabled(false) !== shown) mesh.setEnabled(shown);
    if (!shown || !this.wrote) return;
    this.ranges.send(mesh, { [VertexBuffer.PositionKind]: this.positions, [VertexBuffer.NormalKind]: this.normals });
    if (this.painted) mesh.updateVerticesData(VertexBuffer.ColorKind, this.colors, false, false);
    if (this.retinted && this.tints) mesh.updateVerticesData(GLASS_TINT_KIND, this.tints, false, false);
    const bounds = mesh.buildBoundingInfo(min, max);
    // The body's and the panes' sub-meshes are culled by bounds of their own (not the mesh's, as one sub-mesh over all
    // its indices is): the fleet's too, or they keep those of the vertices folded at the origin when laid out.
    if (mesh.subMeshes.length > 1) for (const s of mesh.subMeshes) s.setBoundingInfo(bounds);
    this.wrote = false;
    this.painted = false;
    this.retinted = false;
  }

  /** True while the pool's mesh is drawn (stats). */
  get drawn(): boolean {
    return this.mesh?.isEnabled() ?? false;
  }

  /** True while a place is held. */
  get held(): boolean {
    return this.owners.some((m) => m !== null);
  }

  /** The bytes of its buffers on the CPU side (positions, normals, colours; the GPU holds them once more with the UVs and indices). */
  get bytes(): number {
    return this.positions.byteLength + this.normals.byteLength + this.colors.byteLength;
  }

  /** Gives every place back and lets go of the mesh and its buffers: the pool of a look no vehicle near wears. */
  dispose(): void {
    for (const m of this.owners) if (m) m.slot = -1;
    this.owners = [];
    this.verts = 0;
    this.ranges.clear();
    this.positions = new Float32Array(0);
    this.normals = new Float32Array(0);
    this.colors = new Float32Array(0);
    this.tints = null;
    this.mesh?.dispose(false, false);
    this.mesh = null;
    this.multi?.dispose(false, false, false);
    this.multi = null;
  }

  /** The pool's two materials, its body's and the glass, as one (its sub-meshes' 0 and 1), kept while the pool is. */
  private multiOf(material: ShaderMaterial, glass: ShaderMaterial): MultiMaterial {
    const multi = this.multi ?? new MultiMaterial(`${this.name}-multi`, this.scene);
    multi.subMaterials = [material, glass];
    // The panes nothing to glow: out of the glow layer the pool's body is in.
    if (this.glow) keepOutOfGlow(this.glow, glass);
    this.multi = multi;
    return multi;
  }

  private createMesh(): Mesh {
    const mesh = new MeshClass(this.name, this.scene);
    mesh.isPickable = false;
    mesh.doNotSyncBoundingInfo = true;
    mesh.freezeWorldMatrix();
    this.glow?.addIncludedOnlyMesh(mesh);
    mesh.isInFrustum = (planes) => this.inView(planes);
    this.mesh = mesh;
    return mesh;
  }
}
