import type { EntityId, Transform } from "@seki/core";
import { type Mesh, MeshClass, type Scene, Vector3, VertexBuffer } from "../../babylon";
import type { PointLightDef } from "../../npr/lighting";
import type { RenderQuality } from "../../npr/quality";
import type { CityKit } from "../city-kit";
import type { CityProps } from "../city-props";
import { type Drone, type DroneKind, DRONE_KINDS, type DronePose, droneFleet, dronePose } from "./drone-flight";
import { type DroneLane, type DroneWorld, planDroneLanes } from "./drone-lanes";
import { flashLit, lampGrowth } from "./drone-lenses";
import { type DroneTemplate, droneTemplates } from "./drone-models";
import { type Spun, spinBuffers, spinRotors } from "./drone-rotors";
import type { LanePlan } from "./lane-planner";
import { PATROL_LOD, type Patrol, patrolFade, type PatrolLane, type PatrolPose, patrolFleet, patrolPose } from "./patrol-flight";

export { PATROL_LOD };
import { type PatrolWorld, planPatrolLanes } from "./patrol-lanes";
import { type PatrolTemplate, patrolTemplates } from "./patrol-models";
import { layPool, poolDrop, poolRadius } from "./patrol-pool";

/** The pool shrinks to nothing over this many metres short of the near model's distance: far slots draw none (m). */
const POOL_FADE = 20;
/** A pool is laid again when its radius changes by more than this (m): not with the drone's bob. */
const POOL_RELAY = 0.1;

/**
 * How far drones are drawn (m from the camera), where the far version takes over, and how many of
 * each kind are drawn at once near and far, per quality. Phones draw none (`DRONE_SPACING`).
 */
export const DRONE_LOD: Readonly<Record<RenderQuality, { readonly near: number; readonly draw: number; readonly nearSlots: number; readonly farSlots: number }>> = {
  high: { near: 120, draw: 420, nearSlots: 3, farSlots: 6 },
  medium: { near: 90, draw: 300, nearSlots: 2, farSlots: 4 },
  low: { near: 0, draw: 0, nearSlots: 0, farSlots: 0 },
};

export interface DroneViewsDeps {
  readonly scene: Scene;
  /** The city kit once it has loaded: its material (ADR-0022). */
  readonly kit: () => CityKit | null;
  /** The props files once they have loaded: the drones' models (`drone-props.glb`). */
  readonly props: () => CityProps | null;
  /**
   * The city the lanes are planned from, null without map data. Planned once per world: a new
   * world (another object) plans again. Unused with `lanes`.
   */
  readonly world?: () => DroneWorld | null;
  /**
   * The lanes planned in slices of the frames from the chunks the renderer holds (ADR-0115 C1, `LanePlanner`):
   * the worlds and lanes of its last plan, null while none; it plans on in `update`'s slice.
   */
  readonly lanes?: { run(slice: number): void; readonly plan: LanePlan | null };
  readonly eye: () => { readonly x: number; readonly y: number; readonly z: number };
  /**
   * The nearest patrol's searchlight as a light of the scene (null puts it out): the toon materials' point light over its
   * pool, so a character standing in the pool is lit by it, not only the paving drawn bright under her.
   */
  readonly light?: (key: string, light: PointLightDef | null) => void;
  readonly quality: RenderQuality;
  /** Plans the lanes (default `planDroneLanes`; tests hand fixed ones). */
  readonly plan?: (world: DroneWorld) => readonly DroneLane[];
  /** The city the low patrols' lanes are planned from (ADR-0058 stage 7b), null without map data or none. */
  readonly patrolWorld?: () => PatrolWorld | null;
  /** Plans the low patrols' lanes (default `planPatrolLanes`; tests hand fixed ones). */
  readonly patrolPlan?: (world: PatrolWorld, canyon: readonly DroneLane[]) => readonly PatrolLane[];
  /** Lanes flown with the canyon's once its world is planned, the low patrols not keeping under them: the building sites' delivery drones (ADR-0087 stage 2). */
  readonly siteLanes?: () => readonly DroneLane[];
}

/** What a slot holds: a canyon drone of a kind, or a low patrol (`watch`). */
type SlotKind = DroneKind | "watch" | "scout";

/**
 * Tessen's scout drones over her at the top of the hunt (ADR-0116 stage 7b): the simulation's entities, drawn with
 * the low patrol's model in slots of their own on every quality, phones too, always the near model: they hang 10 m
 * over her. As many slots as the simulation flies at most.
 */
const SCOUT_SLOTS = 2;

/** A place in the shared buffers for one drone of a kind at one level of detail. */
interface Slot {
  readonly kind: SlotKind;
  readonly near: boolean;
  readonly template: DroneTemplate | PatrolTemplate;
  readonly offset: number;
  shown: boolean;
  /** Where a patrol's pool was laid on the paving last (its place and radius), null for nowhere. */
  pool: { readonly x: number; readonly z: number; readonly r: number } | null;
  /** The template with its rotors turned this frame (`drone-rotors.ts`), null without rotors. */
  readonly spun: Spun | null;
}

/** The searchlight's key among the toon materials' point lights. */
export const SEARCHLIGHT_KEY = "drone-searchlight";

/** Room round a drone for the mesh's bounds (m). */
const PAD = 4;

/**
 * The drones over the street canyons (ADR-0058 stage 7), behind the `BabylonRenderer` facade: all
 * of them in one shared mesh on the city kit's material, moved on the CPU each frame, so one draw
 * call per pass however many fly (the only new draw calls of ADR-0058). The mesh holds a few slots
 * per kind, near and far; each frame the nearest drones take them and the rest are not drawn. The
 * lanes are planned from the chunks the renderer holds, again as they come and go (`LanePlanner`,
 * ADR-0115 C1); a drone on a lane that stays flies on where it was. No moon shadow, no outline and
 * no glow layer (ADR-0058: one draw call, two with the G-buffer): the lights are bright in the
 * kit's own emissive colour, and from afar they grow to stay light points (`LIGHT_POINT`). The low patrols over the pedestrian streets (stage 7b) take slots of
 * their own in the same mesh, their searchlight stretched to the paving: no draw call more.
 */
export class DroneViews {
  private lanes: readonly DroneLane[] = [];
  private fleet: readonly Drone[] = [];
  private planned: DroneWorld | null = null;
  private patrolLanes: readonly PatrolLane[] = [];
  private patrols: readonly Patrol[] = [];
  private patrolsPlanned: PatrolWorld | null = null;
  private patrolsUnder: readonly DroneLane[] = [];
  private drawnPatrols = 0;
  private time = 0;
  private mesh: Mesh | null = null;
  private slots: Slot[] = [];
  private positions = new Float32Array(0);
  private normals = new Float32Array(0);
  private kitSeen: CityKit | null = null;
  private propsSeen: CityProps | null = null;
  private drawnNear = 0;
  private drawnFar = 0;
  private poolScratch = new Float32Array(0);
  /** Where the searchlight's light was set last, null when out. */
  private lamp: { readonly x: number; readonly z: number; readonly r: number } | null = null;
  private readonly min = new Vector3();
  private readonly max = new Vector3();
  /** Tessen's scout drones (ADR-0116 stage 7b): where the simulation has each now. */
  private readonly scouts = new Map<EntityId, Transform>();

  constructor(private readonly deps: DroneViewsDeps) {}

  /** Lanes and drones planned, those drawn last frame near and far, and the meshes drawn (debug, tests). */
  get stats(): {
    readonly lanes: number;
    readonly drones: number;
    readonly near: number;
    readonly far: number;
    readonly meshes: number;
    readonly patrolLanes: number;
    readonly patrols: number;
    readonly patrolsDrawn: number;
  } {
    return {
      lanes: this.lanes.length,
      drones: this.fleet.length,
      near: this.drawnNear,
      far: this.drawnFar,
      meshes: this.mesh?.isEnabled() ? 1 : 0,
      patrolLanes: this.patrolLanes.length,
      patrols: this.patrols.length,
      patrolsDrawn: this.drawnPatrols,
    };
  }

  /** Where each low patrol is now, null while away (debug, tests). */
  patrolPoses(): (PatrolPose | null)[] {
    return this.patrols.map((p) => patrolPose(p, this.time));
  }

  /** Where each drone is now (debug, tests). */
  poses(): { readonly kind: DroneKind; readonly pose: DronePose }[] {
    return this.fleet.map((d) => ({ kind: d.kind, pose: dronePose(d, this.time) }));
  }

  /**
   * A scout drone of Tessen's (ADR-0116 stage 7b) where the simulation has it: `spawn` adds it, a move of one not
   * here is not its (false), null takes it away (true when it was here).
   */
  scout(id: EntityId, t: Transform | null, spawn = false): boolean {
    if (!t) return this.scouts.delete(id);
    if (!spawn && !this.scouts.has(id)) return false;
    this.scouts.set(id, t);
    return true;
  }

  /** A new game or a load: Tessen's scouts go, their searchlights with them in the next `update`; the city's drones fly on (G-1875). */
  clear(): void {
    this.scouts.clear();
  }

  /** Call once per frame before rendering; `frozen` holds the time (the reference still); `slice` ms for planning (endless: at once). */
  update(dt: number, frozen: boolean, slice = Infinity): void {
    const city = DRONE_LOD[this.deps.quality].nearSlots > 0;
    // No city drones on this quality (phones): only Tessen's scouts, when there are any or were last frame.
    if (!city && this.scouts.size === 0 && !this.mesh?.isEnabled(false)) return;
    if (city) {
      this.deps.lanes?.run(slice);
      this.plan();
    }
    const kit = this.deps.kit();
    if (!kit) return;
    if (this.fleet.length === 0 && this.patrols.length === 0 && this.scouts.size === 0) {
      this.hide();
      return;
    }
    const props = this.deps.props();
    if (kit !== this.kitSeen || props !== this.propsSeen) this.layout(kit, props);
    if (!frozen) this.time += dt;
    this.draw();
  }

  /** Plans the lanes of a world not planned yet, the canyon drones' and the low patrols'; without one, none fly. */
  private plan(): void {
    const ready = this.deps.lanes ? this.deps.lanes.plan : undefined;
    const world = ready === undefined ? (this.deps.world?.() ?? null) : (ready?.drones ?? null);
    if (world !== this.planned) {
      this.planned = world;
      this.lanes = !world ? [] : ready ? ready.droneLanes : (this.deps.plan ?? planDroneLanes)(world);
      this.fleet = droneFleet(world ? [...this.lanes, ...(this.deps.siteLanes?.() ?? [])] : [], this.deps.quality);
    }
    const patrolWorld = ready === undefined ? (this.deps.patrolWorld?.() ?? null) : (ready?.patrols ?? null);
    // The low patrols keep under the canyon drones: planned again with them.
    if (patrolWorld !== this.patrolsPlanned || this.lanes !== this.patrolsUnder) {
      this.patrolsPlanned = patrolWorld;
      this.patrolsUnder = this.lanes;
      this.patrolLanes = !patrolWorld ? [] : ready ? ready.patrolLanes : (this.deps.patrolPlan ?? planPatrolLanes)(patrolWorld, this.lanes);
      this.patrols = patrolFleet(this.patrolLanes, this.deps.quality);
    }
  }

  /** No drones to draw: the slots fold away and the mesh goes off. */
  private hide(): void {
    for (const slot of this.slots) {
      if (slot.shown) this.fold(slot);
      slot.shown = false;
    }
    this.drawnNear = 0;
    this.drawnFar = 0;
    this.drawnPatrols = 0;
    this.mesh?.setEnabled(false);
  }

  /** Lays out the shared buffers: per kind its near slots, then its far ones. */
  private layout(kit: CityKit, props: CityProps | null): void {
    this.kitSeen = kit;
    this.propsSeen = props;
    const lod = DRONE_LOD[this.deps.quality];
    const templates = droneTemplates(kit.data, props);
    this.slots = [];
    let total = 0;
    for (const kind of DRONE_KINDS) {
      for (const near of [true, false]) {
        const template = near ? templates[kind].near : templates[kind].far;
        for (let k = 0; k < (near ? lod.nearSlots : lod.farSlots); k++) {
          this.slots.push({ kind, near, template, offset: total, shown: false, pool: null, spun: spinBuffers(template) });
          total += template.vertexCount;
        }
      }
    }
    const watch = patrolTemplates(kit.data, props);
    const plod = PATROL_LOD[this.deps.quality];
    for (const near of [true, false]) {
      for (let k = 0; k < (near ? plod.nearSlots : plod.farSlots); k++) {
        const template = near ? watch.near : watch.far;
        this.slots.push({ kind: "watch", near, template, offset: total, shown: false, pool: null, spun: spinBuffers(template) });
        total += template.vertexCount;
      }
    }
    for (let k = 0; k < SCOUT_SLOTS; k++) {
      this.slots.push({ kind: "scout", near: true, template: watch.near, offset: total, shown: false, pool: null, spun: spinBuffers(watch.near) });
      total += watch.near.vertexCount;
    }
    this.positions = new Float32Array(total * 3);
    this.normals = new Float32Array(total * 3);
    const uvs = new Float32Array(total * 2);
    const colors = new Float32Array(total * 4);
    const indices = new Uint32Array(this.slots.reduce((n, s) => n + s.template.indices.length, 0));
    let k = 0;
    for (const s of this.slots) {
      uvs.set(s.template.uvs, s.offset * 2);
      colors.set(s.template.colors, s.offset * 4);
      for (const i of s.template.indices) indices[k++] = i + s.offset;
    }
    const mesh = this.mesh ?? this.createMesh(kit);
    mesh.setVerticesData(VertexBuffer.PositionKind, this.positions, true, 3);
    mesh.setVerticesData(VertexBuffer.NormalKind, this.normals, true, 3);
    mesh.setVerticesData(VertexBuffer.UVKind, uvs, false, 2);
    mesh.setVerticesData(VertexBuffer.ColorKind, colors, false, 4);
    mesh.setIndices(indices, total);
    mesh.setEnabled(false);
  }

  /** The drones and the low patrols in sight now, nearest first, with the distance their near model shows within. */
  private inSight(): { readonly kind: SlotKind; readonly p: DronePose | PatrolPose; readonly dist: number; readonly near: number; readonly beat: number }[] {
    const lod = DRONE_LOD[this.deps.quality];
    const plod = PATROL_LOD[this.deps.quality];
    const eye = this.deps.eye();
    const dist = (p: { x: number; y: number; z: number }) => Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z);
    const drones = this.fleet.map((d) => {
      const p = dronePose(d, this.time);
      return { kind: d.kind as SlotKind, p: p as DronePose | PatrolPose, dist: dist(p), near: lod.near, draw: lod.draw, beat: d.bob };
    });
    // A patrol shrinks to nothing short of its draw distance (`patrolFade`): it never pops out of sight.
    const patrols = this.patrols.flatMap((d) => {
      const pose = patrolPose(d, this.time);
      if (!pose) return [];
      const far = dist(pose);
      const p = { ...pose, scale: pose.scale * patrolFade(far, this.deps.quality) };
      return p.scale > 0 ? [{ kind: "watch" as SlotKind, p, dist: far, near: plod.near, draw: plod.draw, beat: d.bob }] : [];
    });
    // Tessen's scouts at their size, near at any distance: the paving under them for their searchlight's pool.
    const surface = this.patrolsPlanned?.surfaceAt;
    const scouts = [...this.scouts.values()].map(({ position: { x, y, z }, yaw }) => {
      const p: PatrolPose = { x, y, z, yaw, ground: surface ? surface(x, z) : y, scale: 1 };
      return { kind: "scout" as SlotKind, p, dist: dist(p), near: Infinity, draw: Infinity, beat: 0 };
    });
    return [...drones, ...patrols, ...scouts].filter((s) => s.dist <= s.draw).sort((a, b) => a.dist - b.dist);
  }

  /** The nearest drones of each kind into its slots, near ones first; the slots left over fold away. */
  private draw(): void {
    const mesh = this.mesh;
    if (!mesh) return;
    this.min.set(Infinity, Infinity, Infinity);
    this.max.set(-Infinity, -Infinity, -Infinity);
    this.drawnNear = 0;
    this.drawnFar = 0;
    this.drawnPatrols = 0;
    const used = new Set<Slot>();
    const take = (kind: SlotKind, near: boolean): Slot | undefined => this.slots.find((f) => f.kind === kind && f.near === near && !used.has(f));
    for (const s of this.inSight()) {
      const slot = (s.dist <= s.near ? take(s.kind, true) : undefined) ?? take(s.kind, false);
      if (!slot) continue;
      used.add(slot);
      if (slot.kind === "watch") this.drawnPatrols++;
      else if (slot.near) this.drawnNear++;
      else this.drawnFar++;
      this.place(slot, s.p, s.dist, s.beat);
      const low = "ground" in s.p ? Math.min(s.p.y, s.p.ground) : s.p.y;
      this.min.set(Math.min(this.min.x, s.p.x - PAD), Math.min(this.min.y, low - 1), Math.min(this.min.z, s.p.z - PAD));
      this.max.set(Math.max(this.max.x, s.p.x + PAD), Math.max(this.max.y, s.p.y + PAD), Math.max(this.max.z, s.p.z + PAD));
    }
    for (const slot of this.slots) {
      if (!used.has(slot) && slot.shown) this.fold(slot);
      slot.shown = used.has(slot);
    }
    this.searchlight(used);
    const any = used.size > 0;
    if (mesh.isEnabled(false) !== any) mesh.setEnabled(any);
    if (!any) return;
    mesh.updateVerticesData(VertexBuffer.PositionKind, this.positions, false, false);
    mesh.updateVerticesData(VertexBuffer.NormalKind, this.normals, false, false);
    mesh.buildBoundingInfo(this.min, this.max);
  }

  /** Writes a slot's template, its rotors spun, turned by the yaw, scaled and moved to the pose; a patrol's pool after it (`placePool`). */
  private place(slot: Slot, p: DronePose | PatrolPose, dist: number, beat: number): void {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    if (slot.spun) spinRotors(slot.template, this.time, beat, slot.spun);
    const src = slot.spun?.positions ?? slot.template.positions;
    const nsrc = slot.spun?.normals ?? slot.template.normals;
    const beam = "beam" in slot.template ? slot.template.beam * 3 : src.length;
    const scale = "scale" in p ? p.scale : 1;
    let o = slot.offset * 3;
    for (let i = 0; i < src.length; i += 3, o += 3) {
      if (i < beam) {
        const x = (src[i] as number) * scale;
        const z = (src[i + 2] as number) * scale;
        this.positions[o] = p.x + x * c + z * s;
        this.positions[o + 1] = p.y + (src[i + 1] as number) * scale;
        this.positions[o + 2] = p.z - x * s + z * c;
      }
      const nx = nsrc[i] as number;
      const nz = nsrc[i + 2] as number;
      this.normals[o] = nx * c + nz * s;
      this.normals[o + 1] = nsrc[i + 1] as number;
      this.normals[o + 2] = -nx * s + nz * c;
    }
    this.grow(slot, p, dist, scale);
    this.flash(slot, beat);
    if ("beam" in slot.template && "ground" in p) this.placePool(slot, slot.template, p, dist);
  }

  /**
   * A patrol's searchlight pool on the paving under it (`layPool`: each distinct point read once),
   * wider the higher the drone, shrinking to nothing from `POOL_FADE` short of the near model's
   * distance; none in a far slot or higher than `BEAM_FROM` (folded into the drone's foot). Laid
   * again only when the drone moves or the radius changes by over `POOL_RELAY`, not with its bob.
   */
  private placePool(slot: Slot, t: PatrolTemplate, p: PatrolPose, dist: number): void {
    const drop = poolDrop(p);
    const near = PATROL_LOD[this.deps.quality].near;
    const r = drop === null || !slot.near ? 0 : poolRadius(drop) * Math.max(0, Math.min(1, (near - dist) / POOL_FADE));
    const start = (slot.offset + t.beam) * 3;
    const end = (slot.offset + t.vertexCount) * 3;
    if (r <= 0) {
      for (let o = start; o < end; o += 3) {
        this.positions[o] = p.x;
        this.positions[o + 1] = p.y;
        this.positions[o + 2] = p.z;
      }
      slot.pool = null;
      return;
    }
    const last = slot.pool;
    if (last && Math.hypot(p.x - last.x, p.z - last.z) < 0.01 && Math.abs(r - last.r) < POOL_RELAY) return;
    slot.pool = { x: p.x, z: p.z, r };
    if (this.poolScratch.length < t.poolPoints.length * 1.5) this.poolScratch = new Float32Array(t.poolPoints.length * 1.5);
    layPool(p.x, p.z, r, t.poolPoints, this.patrolsPlanned?.surfaceAt ?? (() => 0), this.poolScratch);
    for (let j = 0, o = start; o < end; j++, o += 3) {
      const k = (t.poolIndex[j] as number) * 3;
      this.positions[o] = this.poolScratch[k] as number;
      this.positions[o + 1] = this.poolScratch[k + 1] as number;
      this.positions[o + 2] = this.poolScratch[k + 2] as number;
    }
  }

  /**
   * Each lamp of a slot placed at `p` at least `LIGHT_POINT` across seen from `dist` away: grown about its foot
   * (`lampGrowth`, by the template's size, so a patrol fading out takes its lamps with it).
   */
  private grow(slot: Slot, p: DronePose | PatrolPose, dist: number, scale: number): void {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    for (const l of slot.template.lamps ?? []) {
      const k = lampGrowth(l.size, dist);
      if (k === 1) continue;
      const [x, y, z] = [l.at[0] * scale, l.at[1] * scale, l.at[2] * scale];
      const at = [p.x + x * c + z * s, p.y + y, p.z - x * s + z * c] as const;
      for (let o = (slot.offset + l.from) * 3; o < (slot.offset + l.to) * 3; o += 3) {
        for (let a = 0; a < 3; a++) this.positions[o + a] = at[a]! + (this.positions[o + a]! - at[a]!) * k;
      }
    }
  }

  /**
   * The lights that flash (a patrol's bar, red and blue in turn; the white strobes) on the game's clock, each drone's
   * cycle shifted by its `beat` so the strobes do not fire as one; an unlit lens folds into its first vertex.
   */
  private flash(slot: Slot, beat: number): void {
    const flashes = slot.template.flashes;
    if (!flashes) return;
    for (const f of flashes) {
      if (flashLit(f, this.time, beat)) continue;
      const o0 = (slot.offset + f.from) * 3;
      for (let o = o0 + 3; o < (slot.offset + f.to) * 3; o += 3) {
        this.positions[o] = this.positions[o0]!;
        this.positions[o + 1] = this.positions[o0 + 1]!;
        this.positions[o + 2] = this.positions[o0 + 2]!;
      }
    }
  }

  /**
   * The nearest patrol's searchlight lights the scene (`light` dep): a cold white point light 3 m over the middle of its
   * pool, reaching a little past its rim, ahead of the street's lamps for a shader slot (`priority`). Moved only when
   * the pool moves by `POOL_RELAY` or more; out when no pool is laid.
   */
  private searchlight(used: ReadonlySet<Slot>): void {
    const set = this.deps.light;
    if (!set) return;
    const lit = this.slots.find((s) => used.has(s) && s.kind === "watch" && s.pool !== null && s.pool.r > 0);
    const pool = lit?.pool ?? null;
    const last = this.lamp;
    if (!pool) {
      if (last) set(SEARCHLIGHT_KEY, null);
      this.lamp = null;
      return;
    }
    if (last && Math.hypot(pool.x - last.x, pool.z - last.z) < POOL_RELAY && Math.abs(pool.r - last.r) < POOL_RELAY) return;
    const ground = this.patrolsPlanned?.surfaceAt(pool.x, pool.z) ?? 0;
    this.lamp = pool;
    set(SEARCHLIGHT_KEY, { position: { x: pool.x, y: ground + 3, z: pool.z }, color: "#e2ecff", range: Math.max(4, pool.r * 1.3 + 3), intensity: 1.6, priority: 1 });
  }

  /** Folds a slot's vertices into one point, so its triangles draw nothing. */
  private fold(slot: Slot): void {
    slot.pool = null;
    const start = slot.offset * 3;
    const end = start + slot.template.vertexCount * 3;
    const [x, y, z] = [this.positions[start] ?? 0, this.positions[start + 1] ?? 0, this.positions[start + 2] ?? 0];
    for (let o = start; o < end; o += 3) {
      this.positions[o] = x;
      this.positions[o + 1] = y;
      this.positions[o + 2] = z;
    }
  }

  private createMesh(kit: CityKit): Mesh {
    const mesh = new MeshClass("drones", this.deps.scene);
    mesh.material = kit.material;
    mesh.isPickable = false;
    mesh.doNotSyncBoundingInfo = true;
    mesh.freezeWorldMatrix();
    this.mesh = mesh;
    return mesh;
  }
}
