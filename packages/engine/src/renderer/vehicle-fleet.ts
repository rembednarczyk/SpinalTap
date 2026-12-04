import type { EntityId, Transform, ViewDescriptor } from "@seki/core";
import { type GlowLayer, type Mesh, MeshClass, type Plane, type Scene, type ShaderMaterial, Vector3, VertexBuffer } from "../babylon";
import type { RenderQuality } from "../npr/quality";
import type { CityKit } from "./city-kit";
import { type VehicleTemplate, type VehicleTemplates, closeUpTemplate, paintOf, vehicleTemplates } from "./vehicle-models";
import { pickVariant } from "./vehicle-variants";
import type { CarAt } from "./alchemia/parking-traffic";
import { foldVertices, placeTemplate } from "./vehicle-closeups";
import { CLOSE_UP_IDLE, CloseUpPools, type LookMember } from "./vehicle-closeup-pools";
import type { CloseUpFiles } from "./vehicle-closeup-files";

export type VehicleDescriptor = Extract<ViewDescriptor, { kind: "vehicle" }>;

/** Vehicles driving and parked, those drawn last frame near (close-ups among them) and far, and the meshes drawn (debug, tests). */
export interface FleetStats {
  readonly driving: number;
  readonly parked: number;
  readonly near: number;
  readonly high: number;
  readonly far: number;
  readonly meshes: number;
  /** The looks whose close-ups' pools are laid out, and their buffers' bytes on the CPU (4.12). */
  readonly closeUpLooks: readonly string[];
  readonly closeUpBytes: number;
}

/**
 * How far vehicles are drawn, where the far version takes over (m from the camera), and how many of
 * the nearest wear their close-up within how far (19.11), per quality: `high` places for the parked
 * cars, `driving` for those on the move. The close-ups take places of a pool per look
 * (`vehicle-closeup-pools.ts`), so a mesh holds a close-up a few times, not once per car of the city.
 * The driving ones' places are few, as their buffers go up every frame; the first is the player's
 * car's, the nearest one (21.11).
 */
export const VEHICLE_LOD: Readonly<Record<RenderQuality, { readonly near: number; readonly draw: number; readonly high: number; readonly driving: number; readonly highReach: number }>> = {
  high: { near: 90, draw: 240, high: 12, driving: 2, highReach: 45 },
  medium: { near: 70, draw: 180, high: 8, driving: 1, highReach: 35 },
  low: { near: 45, draw: 120, high: 0, driving: 0, highReach: 0 },
};

/** A vehicle's geometry and its look: the variant's key (its close-up's pool) and its paint. */
interface Pair extends VehicleTemplates {
  readonly look: string;
  readonly paint: number;
}

type Shown = "high" | "near" | "far" | "none";

interface Member extends LookMember {
  readonly view: VehicleDescriptor;
  transform: Transform;
  pair: Pair | null;
  /** First vertex of its near geometry in the shared buffers; the far one follows it. */
  offset: number;
  /** What was drawn last frame; a parked car is written only when this changes. */
  shown: Shown;
}

/** What a fleet draws with. */
export interface FleetDeps {
  readonly scene: Scene;
  /** The city kit once it has loaded: its models and its material (ADR-0022). */
  readonly kit: () => CityKit | null;
  readonly glow: GlowLayer | null;
  /** Where the camera is (ground plane). */
  readonly eye: () => { readonly x: number; readonly z: number };
  readonly quality: RenderQuality;
  /** The looks' close-ups in files of their own, loaded when needed (4.12); without it only those of the props files. */
  readonly closeUps: CloseUpFiles | null;
}

/** Room round a vehicle for the mesh's bounds (m). */
const PAD = 7;
/** A vehicle's box for the view test: half its height and its centre above its position (m), 1 below to 7 above. */
const HALF_HEIGHT = 4;
const MID_HEIGHT = 3;

/** Whether the box round a vehicle at `x, y, z` reaches into the view the planes bound (Babylon's: inside is `≥ 0`). */
const boxInView = (planes: readonly Plane[], x: number, y: number, z: number): boolean => {
  const cy = y + MID_HEIGHT;
  for (const { normal: n, d } of planes) {
    if (n.x * x + n.y * cy + n.z * z + d + (Math.abs(n.x) + Math.abs(n.z)) * PAD + Math.abs(n.y) * HALF_HEIGHT < 0) return false;
  }
  return true;
};

/**
 * Vehicles sharing one mesh: each is a slot of its buffers (its near and its far geometry), the
 * buffers laid out again only when vehicles come or go. A parked car is written only when its
 * level of detail changes. The nearest few wear their look's close-up in that look's pool.
 */
export class Fleet {
  private readonly members = new Map<EntityId, Member>();
  private readonly templates = new Map<string, Pair | null>();
  /** Close-ups out of their own files, by body, look and paint, built once the file is in. */
  private readonly highs = new Map<string, VehicleTemplate | null>();
  private mesh: Mesh | null = null;
  private dirty = false;
  private positions = new Float32Array(0);
  private normals = new Float32Array(0);
  private readonly min = new Vector3();
  private readonly max = new Vector3();
  /** The close-ups of the nearest few, a pool per look, each on its look's skin (user's notes of 21.11, 4.12). */
  private readonly closeUps: CloseUpPools<Member>;
  /** Positions of the vehicles drawn now, x y z each: what the view test looks at. */
  private readonly drawn: number[] = [];
  private kitSeen: CityKit | null = null;
  private propsSeen: CityKit["loadedProps"] = null;
  /** The close-up file each look asked for, and when it was last asked (s of this fleet's clock): let go `CLOSE_UP_IDLE` s after. */
  private readonly fileOf = new Map<string, { readonly name: string; asked: number }>();
  private clock = 0;

  constructor(
    private readonly deps: FleetDeps,
    private readonly name: string,
    /** Its places for close-ups in `VEHICLE_LOD`: the parked cars' (`high`) or the driving ones' (`driving`). */
    pool: "high" | "driving",
  ) {
    this.closeUps = new CloseUpPools<Member>(deps.scene, name, deps.glow, (planes) => this.inView(planes));
    this.closeUps.places = VEHICLE_LOD[deps.quality][pool];
  }

  has(id: EntityId): boolean {
    return this.members.has(id);
  }

  get size(): number {
    return this.members.size;
  }

  /** Vehicles driving and parked, those drawn last frame near and far, and the meshes drawn (debug, tests). */
  get stats(): FleetStats {
    let near = 0;
    let far = 0;
    let high = 0;
    let parked = 0;
    for (const m of this.members.values()) {
      if (m.view.parked) parked++;
      if (m.shown === "near") near++;
      else if (m.shown === "high") high++;
      else if (m.shown === "far") far++;
    }
    const meshes = (this.mesh?.isEnabled() ? 1 : 0) + this.closeUps.drawn;
    return { driving: this.members.size - parked, parked, near: near + high, high, far, meshes, closeUpLooks: this.closeUps.looks, closeUpBytes: this.closeUps.bytes };
  }

  /** The material a look's close-ups wear now, null with none of that look shown lately (tests). */
  closeUpMaterial(look: string): ShaderMaterial | null {
    return this.closeUps.materialOf(look);
  }

  spawn(id: EntityId, view: VehicleDescriptor, t: Transform): void {
    this.members.set(id, { view, transform: t, pair: null, offset: 0, shown: "none", slot: -1, pool: null });
    this.dirty = true;
  }

  /** False for an unknown id. */
  move(id: EntityId, t: Transform): boolean {
    const m = this.members.get(id);
    if (!m) return false;
    m.transform = t;
    return true;
  }

  despawn(id: EntityId): void {
    const m = this.members.get(id);
    if (!m) return;
    this.closeUps.release(m);
    this.members.delete(id);
    this.dirty = true;
  }

  /** Where each one is and its heading. */
  *cars(): IterableIterator<CarAt> {
    for (const m of this.members.values()) yield { x: m.transform.position.x, z: m.transform.position.z, yaw: m.transform.yaw };
  }

  /** The damaged vehicles' transforms, nearest to `eye` first (their smoke). */
  damaged(eye: { x: number; z: number }): Transform[] {
    const near = (t: Transform) => Math.hypot(t.position.x - eye.x, t.position.z - eye.z);
    return [...this.members.values()].map((m) => m.transform).filter((t) => (t.damage ?? 0) > 0).sort((a, b) => near(a) - near(b));
  }

  clear(): void {
    this.closeUps.releaseAll();
    this.members.clear();
    this.dirty = true;
  }

  /** Moves everyone in range and rebuilds the buffers when vehicles came or went. Call once per frame, `dt` s on. */
  update(kit: CityKit, eye: { x: number; z: number }, dt = 0): void {
    // The vehicles' looks come with the props files (ADR-0058 stage 4), after the kit.
    if (kit !== this.kitSeen || kit.loadedProps !== this.propsSeen) {
      this.kitSeen = kit;
      this.propsSeen = kit.loadedProps;
      this.templates.clear();
      this.closeUps.clear();
      for (const look of [...this.fileOf.keys()]) this.letGo(look);
      this.dirty = true;
    }
    if (this.dirty) this.rebuild(kit);
    this.draw(kit, eye);
    this.clock += dt;
    this.closeUps.tick(dt);
    for (const [look, f] of [...this.fileOf]) if (this.clock - f.asked >= CLOSE_UP_IDLE && !this.closeUps.looks.includes(look)) this.letGo(look);
  }

  private pairOf(kit: CityKit, view: VehicleDescriptor): Pair | null {
    const props = kit.loadedProps;
    const variant = pickVariant(view.model, view.tint, (k) => kit.data.models.has(k) || (props?.data.models.has(k) ?? false));
    const paint = variant?.paint ?? paintOf(view.model, view.tint);
    const look = variant?.key ?? "";
    const key = `${view.model}:${look}:${paint}`;
    if (!this.templates.has(key)) {
      const t = vehicleTemplates(kit.data, view.model, paint, { props, variant, lite: this.deps.quality === "low" });
      this.templates.set(key, t ? { ...t, look, paint } : null);
    }
    return this.templates.get(key) ?? null;
  }

  /** A member's close-up: its look's at hand, or out of the look's own file once that is in (the first ask loads it); null with none yet. */
  private highOf(kit: CityKit, m: Member): VehicleTemplate | null {
    const pair = m.pair;
    if (!pair) return null;
    if (pair.high) return pair.high;
    const files = this.deps.closeUps;
    if (!pair.closeUp || !files) return null;
    const file = files.get(pair.closeUp, this);
    this.fileOf.set(pair.look, { name: pair.closeUp, asked: this.clock });
    if (!file) return null;
    const key = `${m.view.model}:${pair.look}:${pair.paint}`;
    if (!this.highs.has(key)) this.highs.set(key, closeUpTemplate(kit.data, file, pair.closeUp, m.view.model, pair.paint));
    return this.highs.get(key) ?? null;
  }

  /** The material of a look's close-ups: its skin (from the props or the look's own file), else the kit's palette. */
  private materialOf(kit: CityKit, look: string, high: VehicleTemplate): ShaderMaterial {
    const name = this.fileOf.get(look)?.name;
    const file = name ? this.deps.closeUps?.get(name, this) : null;
    return (high.skin ? kit.skinMaterial(high.skin, file ?? null) : null) ?? kit.material;
  }

  /** A look no longer worn near: its own file goes too, as far as this fleet goes, and the close-ups built from it. */
  private letGo(look: string): void {
    const f = this.fileOf.get(look);
    if (!f) return;
    this.fileOf.delete(look);
    for (const k of [...this.highs.keys()]) if (k.split(":")[1] === look) this.highs.delete(k);
    this.deps.closeUps?.release(f.name, this);
  }

  private draw(kit: CityKit, eye: { x: number; z: number }): void {
    const mesh = this.mesh;
    if (!mesh) return;
    const lod = VEHICLE_LOD[this.deps.quality];
    this.min.set(Infinity, Infinity, Infinity);
    this.max.set(-Infinity, -Infinity, -Infinity);
    let any = false;
    let wrote = this.releaseHigh(this.closest(kit, eye));
    this.drawn.length = 0;
    for (const m of this.members.values()) {
      const pair = m.pair;
      if (!pair) continue;
      const p = m.transform.position;
      const dist = Math.hypot(p.x - eye.x, p.z - eye.z);
      const want: Shown = dist > lod.draw ? "none" : dist > lod.near ? "far" : m.shown === "high" || this.wantsHigh.has(m) ? "high" : "near";
      const high = want === "high" ? this.highOf(kit, m) : null;
      const changed = want !== m.shown;
      if (changed) {
        if (m.shown === "near") foldVertices(this.positions, m.offset, pair.near.vertexCount, p);
        if (m.shown === "far") foldVertices(this.positions, m.offset + pair.near.vertexCount, pair.far.vertexCount, p);
        if (want === "high" && high) this.closeUps.take(m, pair.look, high, () => this.materialOf(kit, pair.look, high));
        m.shown = want === "high" && m.slot < 0 ? "near" : want;
        wrote = true;
      }
      if (m.shown === "none") continue;
      any = true;
      this.drawn.push(p.x, p.y, p.z);
      if (changed || !m.view.parked) {
        wrote = true;
        if (m.shown === "high" && high) this.closeUps.place(m, high, m.transform);
        else if (m.shown === "near") placeTemplate(pair.near, this.positions, this.normals, m.offset, m.transform);
        else if (m.shown === "far") placeTemplate(pair.far, this.positions, this.normals, m.offset + pair.near.vertexCount, m.transform);
      }
      this.min.set(Math.min(this.min.x, p.x - PAD), Math.min(this.min.y, p.y - 1), Math.min(this.min.z, p.z - PAD));
      this.max.set(Math.max(this.max.x, p.x + PAD), Math.max(this.max.y, p.y + 7), Math.max(this.max.z, p.z + PAD));
    }
    this.closeUps.upload(this.min, this.max);
    if (mesh.isEnabled(false) !== any) mesh.setEnabled(any);
    if (!any || !wrote) return;
    mesh.updateVerticesData(VertexBuffer.PositionKind, this.positions, false, false);
    mesh.updateVerticesData(VertexBuffer.NormalKind, this.normals, false, false);
    mesh.buildBoundingInfo(this.min, this.max);
  }

  /** Those of the vehicles with a close-up that should wear it: the nearest within reach, as many as the places, whatever their looks. */
  private readonly wantsHigh = new Set<Member>();

  private closest(kit: CityKit, eye: { x: number; z: number }): ReadonlySet<Member> {
    this.wantsHigh.clear();
    const lod = VEHICLE_LOD[this.deps.quality];
    if (this.closeUps.places === 0) return this.wantsHigh;
    const near: [number, Member][] = [];
    for (const m of this.members.values()) {
      if (!m.pair?.high && !(m.pair?.closeUp && this.deps.closeUps)) continue;
      const p = m.transform.position;
      const d = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (d <= Math.min(lod.highReach, lod.near)) near.push([d, m]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const [, m] of near.slice(0, this.closeUps.places)) {
      // A look whose file is still on its way waits in its near version; asked now, it starts to load.
      if (this.highOf(kit, m)) this.wantsHigh.add(m);
    }
    return this.wantsHigh;
  }

  /** Gives back the places of those no longer among the nearest: their close-up folded, their near version drawn again. True when it gave one back. */
  private releaseHigh(keep: ReadonlySet<Member>): boolean {
    let gave = false;
    for (const m of [...this.closeUps.holders()]) {
      if (keep.has(m)) continue;
      this.closeUps.release(m);
      m.shown = "none";
      gave = true;
    }
    return gave;
  }

  /** Lays out the shared buffers for the vehicles there are now: colours, UVs and triangles change only here. */
  private rebuild(kit: CityKit): void {
    this.dirty = false;
    this.closeUps.releaseAll();
    let total = 0;
    let triangles = 0;
    for (const m of this.members.values()) {
      m.pair = this.pairOf(kit, m.view);
      m.offset = total;
      m.shown = "none";
      if (!m.pair) continue;
      total += m.pair.near.vertexCount + m.pair.far.vertexCount;
      triangles += m.pair.near.indices.length + m.pair.far.indices.length;
    }
    if (total === 0) {
      this.mesh?.setEnabled(false);
      return;
    }
    this.positions = new Float32Array(total * 3);
    this.normals = new Float32Array(total * 3);
    const uvs = new Float32Array(total * 2);
    const colors = new Float32Array(total * 4);
    const indices = new Uint32Array(triangles);
    let k = 0;
    for (const m of this.members.values()) {
      if (!m.pair) continue;
      let at = m.offset;
      for (const t of [m.pair.near, m.pair.far]) {
        uvs.set(t.uvs, at * 2);
        colors.set(t.colors, at * 4);
        for (const i of t.indices) indices[k++] = i + at;
        foldVertices(this.positions, at, t.vertexCount, m.transform.position);
        at += t.vertexCount;
      }
    }
    const mesh = this.mesh ?? this.createMesh(kit);
    mesh.setVerticesData(VertexBuffer.PositionKind, this.positions, true, 3);
    mesh.setVerticesData(VertexBuffer.NormalKind, this.normals, true, 3);
    mesh.setVerticesData(VertexBuffer.UVKind, uvs, false, 2);
    mesh.setVerticesData(VertexBuffer.ColorKind, colors, true, 4);
    mesh.setIndices(indices, total);
  }

  private createMesh(kit: CityKit): Mesh {
    const mesh = new MeshClass(this.name, this.deps.scene);
    mesh.material = kit.material;
    mesh.isPickable = false;
    mesh.doNotSyncBoundingInfo = true;
    mesh.freezeWorldMatrix();
    this.deps.glow?.addIncludedOnlyMesh(mesh);
    // The bounds hold every vehicle in range, and their sphere (Babylon's default test) reaches into
    // the view with cars far behind the camera and to its sides (G-595): the fleet is in the view
    // only when one of its vehicles is.
    mesh.isInFrustum = (planes) => this.inView(planes);
    this.mesh = mesh;
    return mesh;
  }

  private inView(planes: readonly Plane[]): boolean {
    const d = this.drawn;
    for (let i = 0; i < d.length; i += 3) if (boxInView(planes, d[i] as number, d[i + 1] as number, d[i + 2] as number)) return true;
    return false;
  }
}
