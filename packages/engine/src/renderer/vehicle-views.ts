import type { EntityId, Transform } from "@seki/core";
import type { CarAt } from "./alchemia/parking-traffic";
import { CarSmoke } from "./car-smoke";
import { CloseUpFiles, type FetchBytes } from "./vehicle-closeup-files";
import { Fleet, type FleetDeps, type FleetStats, type VehicleDescriptor } from "./vehicle-fleet";

export { VEHICLE_LOD, type FleetStats, type VehicleDescriptor } from "./vehicle-fleet";

export interface VehicleViewsDeps extends Omit<FleetDeps, "closeUps"> {
  /**
   * Where the looks' close-ups in files of their own are (`city/vehicles/<look>-hi.glb`, 4.12): the URL
   * of a file by its name, and a fetch of its own (tests). Without it only the close-ups of the props
   * files are worn.
   */
  readonly closeUps?: { readonly url: (name: string) => string; readonly fetch?: FetchBytes } | null;
}

/**
 * The street's vehicles (ADR-0050), drawn in bulk on the city kit's material: the driving ones in
 * one shared mesh, moved on the CPU each frame, the parked cars of the whole city in another;
 * one draw call per pass each however many there are. Near ones are the kit's models, far ones a
 * few boxes, the farthest folded away; with `vehicle-props.glb` each has the look its seed picks
 * (ADR-0058 stage 4), its far version after its silhouette and, at the Low quality (any device), its light version; the
 * nearest few wear their look's close-up, a pool per look, those of the looks with files of their own
 * loaded when needed (4.12). Their lamps glow. No moon shadow, no outline: like the kit's buildings.
 */
export class VehicleViews {
  private readonly driving: Fleet;
  private readonly parked: Fleet;
  /** Smoke from the damaged cars' bonnets (ADR-0097 §5). */
  private readonly smoke: CarSmoke;
  /** The looks' close-up files, loaded when needed, shared by both fleets (4.12). */
  readonly closeUpFiles: CloseUpFiles | null;

  constructor(private readonly deps: VehicleViewsDeps) {
    const at = deps.closeUps;
    // A file let go takes its skins' materials with it.
    this.closeUpFiles = at ? new CloseUpFiles(at.url, (_, props) => this.releaseSkins(props.skins?.keys() ?? []), at.fetch) : null;
    const fleet: FleetDeps = { ...deps, closeUps: this.closeUpFiles };
    this.driving = new Fleet(fleet, "vehicles", "driving");
    this.parked = new Fleet(fleet, "parked", "high");
    this.smoke = new CarSmoke(deps.scene);
  }

  /** True while a damaged car smokes (tests, stats). */
  get smoking(): boolean {
    return this.smoke.drawn;
  }

  has(id: EntityId): boolean {
    return this.driving.has(id) || this.parked.has(id);
  }

  get size(): number {
    return this.driving.size + this.parked.size;
  }

  /** Vehicles driving and parked, those drawn last frame near and far, and the meshes drawn (debug, tests). */
  get stats(): FleetStats {
    const d = this.driving.stats;
    const p = this.parked.stats;
    return {
      driving: d.driving,
      parked: p.parked,
      near: d.near + p.near,
      high: d.high + p.high,
      far: d.far + p.far,
      meshes: d.meshes + p.meshes,
      closeUpLooks: [...new Set([...d.closeUpLooks, ...p.closeUpLooks])].sort(),
      closeUpBytes: d.closeUpBytes + p.closeUpBytes,
    };
  }

  /** The material a look's close-ups wear in the driving fleet (`driving`) or the parked one, null with none shown lately (tests). */
  closeUpMaterial(look: string, driving: boolean) {
    return (driving ? this.driving : this.parked).closeUpMaterial(look);
  }

  spawn(id: EntityId, view: VehicleDescriptor, t: Transform): void {
    this.despawn(id);
    (view.parked ? this.parked : this.driving).spawn(id, view, t);
  }

  /** False for an unknown id. */
  move(id: EntityId, t: Transform): boolean {
    return this.driving.move(id, t);
  }

  /** The vehicles driving now, where each one is and its heading (Alchemia's P-1 lifts its shutters before them). */
  cars(): IterableIterator<CarAt> {
    return this.driving.cars();
  }

  despawn(id: EntityId): void {
    this.driving.despawn(id);
    this.parked.despawn(id);
  }

  clear(): void {
    this.driving.clear();
    this.parked.clear();
  }

  /** Call once per frame (`dt` s on) before rendering; nothing is drawn before the kit has loaded. */
  update(dt = 0): void {
    const kit = this.deps.kit();
    if (!kit) return;
    const eye = this.deps.eye();
    this.driving.update(kit, eye, dt);
    this.parked.update(kit, eye, dt);
    this.smoke.update(dt, this.driving.damaged(eye));
  }

  private releaseSkins(names: Iterable<string>): void {
    const kit = this.deps.kit();
    for (const name of names) kit?.releaseSkin(name);
  }
}

/** What the street's vehicles see of the camera: the transform of the figure it follows (`BabylonRenderer`). */
export interface ChaseCamera {
  readonly cameraTargetTransform: Transform | null;
}

/**
 * The renderer's street vehicles: their fleets know the car the camera chases (4.12, PR #1347), at the followed
 * figure's place while she sits at the wheel (`Transform.seat`; seated, she is placed at her car's centre,
 * ADR-0097), none on foot. Her car keeps its look's close-up, its door and its wheels, whatever passes nearer.
 */
export const streetVehicles = (deps: Omit<VehicleViewsDeps, "chase">, camera: ChaseCamera): VehicleViews =>
  new VehicleViews({
    ...deps,
    chase: () => {
      const t = camera.cameraTargetTransform;
      return t?.seat === "driver" ? t.position : null;
    },
  });
