import { type EntityId, type Transform, VEHICLE_SIZE, vehicleSpec } from "@seki/core";
import { type GlowLayer, type Mesh, MeshClass, type Plane, type Scene, type ShaderMaterial, Vector3 } from "../babylon";
import type { RenderQuality } from "../npr/quality";
import type { CityKit } from "./city-kit";
import { FleetBuffers, type Laid, placeOf } from "./vehicle-fleet-buffers";
import { FleetTemplates, type VehicleDescriptor } from "./vehicle-fleet-templates";
import { hoverFx } from "./vehicle-hover-fx";
import type { CarAt } from "./alchemia/parking-traffic";
import { keepHurt } from "./car-smoke";
import { placeTemplate } from "./vehicle-closeups";
import { CloseUpPools, type LookMember } from "./vehicle-closeup-pools";
import type { CloseUpFiles } from "./vehicle-closeup-files";
import { FleetLooks, LOOK_MARGIN, chooseLook } from "./vehicle-fleet-looks";
import type { CarLamps } from "./vehicle-headlights";
import { REAR_AS_BUILT, type RearLamps } from "./tail-lamps";
import { DRIVING_TINT } from "./vehicle-glass";

export type { VehicleDescriptor };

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

interface Member extends LookMember, Laid {
  transform: Transform;
  readonly view: VehicleDescriptor;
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
  /**
   * Where the car the camera chases is: the followed figure at the wheel (`Transform.seat`; seated, she is
   * placed at her car's centre, ADR-0097); null on foot. Without it no car is chased.
   */
  readonly chase?: () => { readonly x: number; readonly z: number } | null;
  /** The scene's glass of the close-ups' panes (`vehicle-glass.ts`, ADR-0131 stage 3b); without it they are the body's. */
  readonly glass?: ShaderMaterial | null;
  /** The vehicles' geometry, one for the street's fleets; its own without. */
  readonly templates?: FleetTemplates;
}

/** How near the chased point a car's centre must be to be the chased car (m): well under a car's width. */
const CHASE_MATCH = 1;

/**
 * The car named for the first close-up, of `near` (by distance): the one the camera chases (at `at`), else
 * the nearest whose driver's door moves (`Transform.door`: the car she gets into, out of or breaks into), or its
 * other one (`Transform.doorRight`: a patrol car's crew's, ADR-0116 stage 5b2).
 * Only these: her other cars, simulated as hers are (wheels), are cars as any other (the verifier of
 * PR #1347, round 3: her car left 40 m off took the close-up from a Porsche 4 m off).
 */
const chasedIn = (near: readonly (readonly [number, Member])[], at: { x: number; z: number } | null): Member | null => {
  if (at) {
    for (const [, m] of near) {
      const p = m.transform.position;
      if (Math.hypot(p.x - at.x, p.z - at.z) <= CHASE_MATCH) return m;
    }
  }
  return near.find(([, m]) => m.transform.door !== undefined || m.transform.doorRight !== undefined)?.[1] ?? null;
};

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
 * Vehicles sharing one mesh: each near enough to be drawn is a slot of its buffers (its near and its far geometry), the
 * buffers laid out again only when their looks change or no place is left for one that comes into reach (G-2148, G-2042);
 * only the versions shown are drawn. A parked car is written only when its level of detail changes. The nearest few wear their look's close-up in that look's pool.
 */
export class Fleet {
  private readonly members = new Map<EntityId, Member>();
  /** The damaged ones' transforms (their smoke, ADR-0130 stage 7), kept as they come, move and go. */
  private readonly hurt = new Map<EntityId, Transform>();
  private readonly templates: FleetTemplates;
  /** The looks' close-ups out of their own files, and those files (4.12). */
  private readonly looks: FleetLooks;
  private mesh: Mesh | null = null;
  private dirty = false;
  /** Came since the last frame, their geometry not looked up yet. */
  private readonly arrived = new Set<Member>();
  private readonly buffers = new FleetBuffers();
  /** Each car's rear lamps now (`update`'s), as built without. */
  private rear: ((id: EntityId) => RearLamps) | null = null;
  private readonly min = new Vector3();
  private readonly max = new Vector3();
  /** The close-ups of the nearest few, a pool per look, each on its look's skin (user's notes of 21.11, 4.12). */
  private readonly closeUps: CloseUpPools<Member>;
  /** Positions of the vehicles drawn now, x y z each: what the view test looks at. */
  private readonly drawn: number[] = [];
  private kitSeen: CityKit | null = null;
  /** Seconds of `update`'s `dt`: a hover's bob and its bar's flashing (`vehicle-hover-fx.ts`). */
  private clock = 0;
  private propsSeen: CityKit["loadedProps"] = null;

  constructor(
    private readonly deps: FleetDeps,
    private readonly name: string,
    /** Its places for close-ups in `VEHICLE_LOD`: the parked cars' (`high`) or the driving ones' (`driving`). */
    pool: "high" | "driving",
  ) {
    this.closeUps = new CloseUpPools<Member>(deps.scene, name, deps.glow, (planes) => this.inView(planes), undefined, deps.glass ?? null);
    this.closeUps.places = VEHICLE_LOD[deps.quality][pool];
    this.moving = pool === "driving";
    this.looks = new FleetLooks(deps.closeUps, this);
    this.templates = deps.templates ?? new FleetTemplates(deps.quality === "low");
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
    this.despawn(id);
    const m: Member = { view, transform: t, pair: null, offset: null, shown: "none", slot: -1, pool: null, tail: 1 };
    this.members.set(id, m);
    this.arrived.add(m);
    keepHurt(this.hurt, id, t);
  }

  /** False for an unknown id. */
  move(id: EntityId, t: Transform): boolean {
    const m = this.members.get(id);
    if (!m) return false;
    m.transform = t;
    keepHurt(this.hurt, id, t);
    return true;
  }

  despawn(id: EntityId): void {
    const m = this.members.get(id);
    if (!m) return;
    this.closeUps.release(m);
    this.members.delete(id);
    this.hurt.delete(id);
    this.arrived.delete(m);
    this.buffers.leave(m);
  }

  /** Where each one is and its heading. */
  *cars(): IterableIterator<CarAt> {
    for (const m of this.members.values()) yield { x: m.transform.position.x, z: m.transform.position.z, yaw: m.transform.yaw };
  }

  /** Each vehicle drawn last frame with its headlights and its body's width (ADR-0134). */
  *lamps(): IterableIterator<CarLamps> {
    for (const [id, m] of this.members) {
      if (!m.pair || m.shown === "none") continue;
      // A car on springs (her cars, ADR-0097 §3) its axles too: its headlights' pool lies on its wheels' plane.
      yield { id, transform: m.transform, lamps: m.pair.lamps, width: VEHICLE_SIZE[m.view.model].width, ...(m.transform.wheels ? { axles: vehicleSpec(m.view.model) } : {}) };
    }
  }

  /** Offers the damaged vehicles to the smoke's picking (`SmokingCars.offer`): nothing made, the whole ones not looked at. */
  offerDamaged(offer: (t: Transform) => void): void {
    this.hurt.forEach(offer);
  }

  clear(): void {
    this.closeUps.releaseAll();
    this.members.clear();
    this.hurt.clear();
    this.arrived.clear();
    this.dirty = true;
  }

  /**
   * Moves everyone in range, those that came since in places of their own. Call once per frame, `dt` s on; `rear`
   * the cars' rear lamps (ADR-0134 stage 2), as built without.
   */
  update(kit: CityKit, eye: { x: number; z: number }, dt = 0, rear: ((id: EntityId) => RearLamps) | null = null): void {
    this.rear = rear;
    // The vehicles' looks come with the props files (ADR-0058 stage 4), after the kit.
    if (kit !== this.kitSeen || kit.loadedProps !== this.propsSeen) {
      const same = kit === this.kitSeen && this.looksSame(kit);
      this.kitSeen = kit;
      this.propsSeen = kit.loadedProps;
      if (!same) {
        this.closeUps.clear();
        this.looks.clear();
        this.dirty = true;
      }
    }
    if (this.dirty) this.rebuild(kit, eye);
    else this.seat(kit, eye);
    this.clock += dt;
    this.draw(kit, eye);
    this.closeUps.tick(dt);
    this.looks.tick(dt, this.closeUps.looks);
  }

  /** Whether every vehicle laid out is what it was before the props came: a file of other props (G-2139) leaves the buffers be. */
  private looksSame(kit: CityKit): boolean {
    for (const m of this.members.values()) if (!this.arrived.has(m) && this.templates.of(kit, m.view) !== m.pair) return false;
    return true;
  }

  private draw(kit: CityKit, eye: { x: number; z: number }): void {
    const mesh = this.mesh;
    if (!mesh) return;
    const lod = VEHICLE_LOD[this.deps.quality];
    this.min.set(Infinity, Infinity, Infinity);
    this.max.set(-Infinity, -Infinity, -Infinity);
    // Also when one went: the bounds are those of the others.
    let wrote = this.releaseHigh(this.closest(kit, eye)) || this.buffers.owed.triangles.due;
    this.drawn.length = 0;
    for (const [id, m] of this.members) {
      const pair = m.pair;
      if (!pair || m.offset === null) continue;
      const p = m.transform.position;
      const dist = Math.hypot(p.x - eye.x, p.z - eye.z);
      const want: Laid["shown"] = dist > lod.draw ? "none" : dist > lod.near ? "far" : m.shown === "high" || this.wantsHigh.has(m) ? "high" : "near";
      const high = want === "high" ? this.looks.highOf(kit, m) : null;
      const changed = want !== m.shown;
      if (changed) {
        this.buffers.fold(m);
        if (want === "high" && high) this.closeUps.take(m, pair.look, high, () => this.looks.materialOf(kit, pair.look, high));
        m.shown = want === "high" && m.slot < 0 ? "near" : want;
        this.buffers.owed.triangles.due = true;
        wrote = true;
      }
      if (m.shown === "none") continue;
      this.drawn.push(p.x, p.y, p.z);
      // A hover bobs and flashes its bar (`vehicle-hover-fx.ts`): written every frame, parked or not.
      const hover = pair.near.beacon !== undefined;
      if (changed || !m.view.parked || hover) {
        wrote = true;
        const { tr, dark } = hoverFx(id, m.transform, hover, this.clock);
        const lamps = this.rear?.(id) ?? REAR_AS_BUILT;
        // A driving car's panes dark but hers (the chased one's, or the one she breaks into), till drivers sit in them (ADR-0131 §4).
        if (m.shown === "high" && high) this.closeUps.place(m, high, tr, dark, lamps, this.moving && m !== this.chased ? DRIVING_TINT : null);
        else if (m.shown !== "high") {
          const [at, count] = placeOf(m.offset, pair, m.shown);
          placeTemplate(pair[m.shown], this.buffers.positions, this.buffers.normals, at, tr, m.shown === "near" ? dark : null, lamps.backwards);
          this.buffers.owed.vertices.add(at, count);
        }
        if (m.shown !== "high") this.buffers.lightTail(m, lamps.tail);
      }
      this.min.set(Math.min(this.min.x, p.x - PAD), Math.min(this.min.y, p.y - 1), Math.min(this.min.z, p.z - PAD));
      this.max.set(Math.max(this.max.x, p.x + PAD), Math.max(this.max.y, p.y + 7), Math.max(this.max.z, p.z + PAD));
    }
    this.closeUps.upload(this.min, this.max);
    const any = this.buffers.sendTriangles(this.members.values(), mesh);
    if (mesh.isEnabled(false) !== any) mesh.setEnabled(any);
    if (!any || !wrote) return;
    this.buffers.send(mesh);
    // Its one sub-mesh does not draw the whole of the index buffer, so it does not ask the mesh.
    mesh.subMeshes[0]!.setBoundingInfo(mesh.buildBoundingInfo(this.min, this.max));
  }

  /**
   * Those of the vehicles with a close-up that should wear it: the nearest within reach, as many as the
   * places, all of one look (one pool drawn per fleet, as before the looks: each look's pool is a draw
   * call, and two looks near one another put the car park P-2 two over its budget, CI of PR #1347).
   * The look is the chased car's when there is one (`chasedIn`: the car the camera chases or the one whose
   * door moves keeps its close-up, its door and its wheels, whatever passes nearer the camera, the verifier
   * of PR #1347), else the nearest's whose close-up is at hand among the nearest within reach that have one
   * at hand, kept until another at hand before is nearer by `LOOK_MARGIN` (`chooseLook`). A LOD chosen
   * under a budget per frame by benefit (Funkhouser and Séquin 1993): the budget one draw call, the
   * benefit the chased car's first, then nearness; the cars of the other looks stay in their near versions.
   */
  private readonly wantsHigh = new Set<Member>();
  /** The chased car this frame (`chasedIn`), null with none: hers keeps its panes' own tint. */
  private chased: Member | null = null;
  /** Whether its places are the driving cars' (`VEHICLE_LOD.driving`): their panes dark but hers. */
  private readonly moving: boolean;
  /** The look whose close-ups the fleet wore last frame, and the looks then at hand. */
  private shownLook: string | null = null;
  private readyBefore: ReadonlySet<string> = new Set();

  private closest(kit: CityKit, eye: { x: number; z: number }): ReadonlySet<Member> {
    this.wantsHigh.clear();
    this.chased = null;
    const lod = VEHICLE_LOD[this.deps.quality];
    const places = this.closeUps.places;
    if (places === 0) return this.wantsHigh;
    const near: [number, Member][] = [];
    for (const m of this.members.values()) {
      if (!this.looks.hasCloseUp(m)) continue;
      const p = m.transform.position;
      const d = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (d <= Math.min(lod.highReach, lod.near)) near.push([d, m]);
    }
    near.sort((a, b) => a[0] - b[0]);
    // The chased car first.
    const chased = chasedIn(near, this.deps.chase?.() ?? null);
    this.chased = chased;
    if (chased) near.sort((a, b) => Number(b[1] === chased) - Number(a[1] === chased));
    // The looks at hand, each at its nearest, of the nearest within reach with a close-up at hand, as many as
    // the places (asked now, a look whose file is on its way or failed waits in its near version, and the
    // nearer cars of such looks take no place from those behind them).
    const ready = new Map<string, number>();
    let held = 0;
    for (const [d, m] of near) {
      if (held >= places) break;
      const look = m.pair?.look;
      if (look === undefined || !this.looks.highOf(kit, m)) continue;
      held++;
      if (!ready.has(look)) ready.set(look, d);
    }
    const own = chased?.pair?.look;
    const look = own !== undefined && ready.has(own) ? own : chooseLook(ready, this.shownLook, LOOK_MARGIN, this.readyBefore);
    this.shownLook = look;
    this.readyBefore = new Set(ready.keys());
    for (const [, m] of near) {
      if (this.wantsHigh.size >= places) break;
      if (look !== null && m.pair?.look === look && this.looks.highOf(kit, m)) this.wantsHigh.add(m);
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

  /** Whether a car is near enough to be drawn: only those have a place in the buffers (G-2042). */
  private inReach({ transform: { position: p } }: Member, eye: { x: number; z: number }): boolean {
    return Math.hypot(p.x - eye.x, p.z - eye.z) <= VEHICLE_LOD[this.deps.quality].draw;
  }

  /** Lays out the shared buffers for the vehicles in reach now. */
  private rebuild(kit: CityKit, eye: { x: number; z: number }): void {
    this.dirty = false;
    this.arrived.clear();
    this.closeUps.releaseAll();
    const cars: Member[] = [];
    for (const m of this.members.values()) {
      m.pair = this.templates.of(kit, m.view);
      m.offset = null;
      m.shown = "none";
      if (this.inReach(m, eye)) cars.push(m);
    }
    this.buffers.lay(cars, () => this.mesh ?? this.createMesh(kit));
  }

  /**
   * The cars that came into reach since the last frame take places among the others (G-2148). One that went out of it keeps
   * its own till another needs it, so a car on the edge is not written each time; all in reach are laid out again only when
   * there is none even then.
   */
  private seat(kit: CityKit, eye: { x: number; z: number }): void {
    for (const m of this.arrived) m.pair = this.templates.of(kit, m.view);
    this.arrived.clear();
    for (const m of this.members.values()) {
      if (!m.pair || m.offset !== null || !this.inReach(m, eye)) continue;
      if (this.mesh && (this.buffers.fit(m) || (this.freeFar(eye) && this.buffers.fit(m)))) continue;
      return this.rebuild(kit, eye);
    }
  }

  /** The places of the cars out of reach are free again; whether there was one. */
  private freeFar(eye: { x: number; z: number }): boolean {
    let freed = false;
    for (const m of this.members.values()) {
      if (m.offset === null || this.inReach(m, eye)) continue;
      this.buffers.leave(m);
      m.shown = "none";
      freed = true;
    }
    return freed;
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
