import type { EntityId, Transform } from "@seki/core";
import { type Mesh, MeshClass, type Plane, type Scene, Vector3 } from "../../babylon";
import type { PointLightDef } from "../../npr/lighting";
import type { RenderQuality } from "../../npr/quality";
import type { CityKit } from "../city-kit";
import type { CityProps } from "../city-props";
import { type Drone, type DroneKind, type DronePose, droneFleet, dronePose } from "./drone-flight";
import { type DroneLane, type DroneWorld, planDroneLanes } from "./drone-lanes";
import { DroneSlots, POOL_RELAY, type Slot, type SlotKind } from "./drone-slots";
import type { LanePlan } from "./lane-planner";
import { PATROL_LOD, type Patrol, patrolFade, type PatrolLane, type PatrolPose, patrolFleet, patrolPose } from "./patrol-flight";

export { PATROL_LOD };
import { type PatrolWorld, planPatrolLanes } from "./patrol-lanes";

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
 * their own in the same mesh, their searchlight stretched to the paving: no draw call more. Who flies where is
 * `update`'s, before the camera moves; the vertices are written as the scene asks whether the mesh is in the view, by the
 * very planes it then draws by, and only those of the drones in it (`DroneSlots`).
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
  private readonly shapes: DroneSlots;
  private kitSeen: CityKit | null = null;
  private propsSeen: CityProps | null = null;
  private drawnNear = 0;
  private drawnFar = 0;
  /** Where the searchlight's light was set last, null when out. */
  private lamp: { readonly x: number; readonly z: number; readonly r: number } | null = null;
  private readonly min = new Vector3();
  private readonly max = new Vector3();
  /** Tessen's scout drones (ADR-0116 stage 7b): where the simulation has each now. */
  private readonly scouts = new Map<EntityId, Transform>();

  constructor(private readonly deps: DroneViewsDeps) {
    const surfaceAt = (x: number, z: number) => this.patrolsPlanned?.surfaceAt(x, z) ?? 0;
    this.shapes = new DroneSlots(DRONE_LOD[deps.quality], PATROL_LOD[deps.quality], surfaceAt);
  }

  /** The places of the shared mesh (tests). */
  get slots(): readonly Slot[] {
    return this.shapes.slots;
  }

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
    if (kit !== this.kitSeen || props !== this.propsSeen) {
      this.kitSeen = kit;
      this.propsSeen = props;
      this.mesh ??= this.createMesh(kit);
      this.shapes.layout(this.mesh, kit.data, props);
      this.mesh.setEnabled(false);
    }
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

  /** No drones to draw: the slots are free, the mesh goes off and the searchlight of the last patrol out (G-2091). */
  private hide(): void {
    this.shapes.free();
    this.shapes.settle();
    this.searchlight();
    this.drawnNear = 0;
    this.drawnFar = 0;
    this.drawnPatrols = 0;
    this.mesh?.setEnabled(false);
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
    this.shapes.free();
    for (const s of this.inSight()) {
      const slot = (s.dist <= s.near ? this.shapes.take(s.kind, true, s) : null) ?? this.shapes.take(s.kind, false, s);
      if (!slot) continue;
      if (slot.kind === "watch") this.drawnPatrols++;
      else if (slot.near) this.drawnNear++;
      else this.drawnFar++;
      const low = "ground" in s.p ? Math.min(s.p.y, s.p.ground) : s.p.y;
      this.min.set(Math.min(this.min.x, s.p.x - PAD), Math.min(this.min.y, low - 1), Math.min(this.min.z, s.p.z - PAD));
      this.max.set(Math.max(this.max.x, s.p.x + PAD), Math.max(this.max.y, s.p.y + PAD), Math.max(this.max.z, s.p.z + PAD));
    }
    this.shapes.settle();
    this.searchlight();
    const any = this.slots.some((s) => s.shown);
    if (mesh.isEnabled(false) !== any) mesh.setEnabled(any);
    if (!any) return;
    mesh.buildBoundingInfo(this.min, this.max);
    // A scene without a camera has no view to ask for: every drone now.
    if (!this.deps.scene.activeCamera) this.show(null);
  }

  /** The vertices of the drones in the view of `planes` (null: of all) written and sent; whether there are any. */
  show(planes: readonly Plane[] | null): boolean {
    if (this.mesh) this.shapes.show(this.mesh, planes, this.time);
    return this.shapes.inView > 0;
  }

  /**
   * The nearest patrol's searchlight lights the scene (`light` dep): a cold white point light 3 m over the middle of its
   * pool, reaching a little past its rim, ahead of the street's lamps for a shader slot (`priority`). Moved only when
   * the pool moves by `POOL_RELAY` or more; out when no pool is laid.
   */
  private searchlight(): void {
    const set = this.deps.light;
    if (!set) return;
    const lit = this.slots.find((s) => s.shown && s.kind === "watch" && s.pool !== null && s.pool.r > 0);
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

  private createMesh(kit: CityKit): Mesh {
    const mesh = new MeshClass("drones", this.deps.scene);
    mesh.material = kit.material;
    mesh.isPickable = false;
    mesh.doNotSyncBoundingInfo = true;
    mesh.freezeWorldMatrix();
    // Asked once a frame, by the planes the frame is drawn by, before any pass draws.
    mesh.isInFrustum = (planes) => this.show(planes);
    this.mesh = mesh;
    return mesh;
  }
}
