import type { EntityId, Transform } from "@seki/core";
import { fetchFile, fileRetriesOf } from "../file-retry";
import type { CarAt } from "./alchemia/parking-traffic";
import { CarSmoke, SmokingCars } from "./car-smoke";
import { VehicleIndicators } from "./vehicle-indicators";
import { CloseUpFiles, type FetchBytes } from "./vehicle-closeup-files";
import { Fleet, type FleetDeps, type FleetStats, VEHICLE_LOD, type VehicleDescriptor } from "./vehicle-fleet";
import { FleetTemplates } from "./vehicle-fleet-templates";
import { type LightingRig, NIGHT_RIG, type PointLightDef } from "../npr/lighting";
import { VehicleGlass } from "./vehicle-glass";
import { HEADLIGHT_CARS } from "./vehicle-headlight-plan";
import { VehicleHeadlights } from "./vehicle-headlights";
import { TailLights } from "./tail-lights";
import { modelBytesOf } from "./model-bytes";
import { OwnCarLamps } from "./own-car-lamps";

export { VEHICLE_LOD, type FleetStats, type VehicleDescriptor } from "./vehicle-fleet";

export interface VehicleViewsDeps extends Omit<FleetDeps, "closeUps" | "glass"> {
  /**
   * Where the looks' close-ups in files of their own are (`city/vehicles/<look>-hi.glb`, 4.12): the URL
   * of a file by its name, and a fetch of its own (tests). Without it only the close-ups of the props
   * files are worn.
   */
  readonly closeUps?: { readonly url: (name: string) => string; readonly fetch?: FetchBytes } | null;
  /** Whether a roof is over a point (a gate's passage, a room under the floors): the cars' twilight sensors see its dark (ADR-0134). */
  readonly roofOver?: (x: number, y: number, z: number) => boolean;
  /** Sets or clears a point light of the shader's slots (ADR-0047): the one ahead of the chased or nearest lit car. */
  readonly light?: (key: string, l: PointLightDef | null) => void;
  /** The scene's fog density now: the beams fade into it. */
  readonly fog?: () => number;
  /** The light of the time of day now (`ToonMaterials.currentRig`): the close-ups' glass mirrors its sky (ADR-0131 stage 3b). */
  readonly rig?: () => LightingRig;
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
  /** The driving cars' indicators, flashed off the simulation's signal (ADR-0134 stage 3). */
  readonly indicators: VehicleIndicators;
  /** The cars that smoke this frame, the driving ones' and the parked ones' near (ADR-0130 stage 7). */
  private readonly smokers = new SmokingCars();
  /** The looks' close-up files, loaded when needed, shared by both fleets (4.12). */
  readonly closeUpFiles: CloseUpFiles | null;
  /** The driving cars' headlights at night (ADR-0134 stage 1): parked cars' are off. */
  readonly headlights: VehicleHeadlights;
  /** The driving cars' stops, rear position and reversing lamps, read off their motion (ADR-0134 stage 2). */
  readonly tails = new TailLights();
  /** The close-ups' glass (ADR-0131 stage 3b), every look's at once; none at Low, which has no close-ups (its panes dark, decision 18.12). */
  readonly glass: VehicleGlass | null;
  /** The car she drives: its stops and reversing lamp off her pedal and gear, its indicators off her stalk (ADR-0134 stage 4). */
  readonly own = new OwnCarLamps();

  constructor(private readonly deps: VehicleViewsDeps) {
    const at = deps.closeUps;
    const engine = deps.scene.getEngine();
    // One download at a time with the city's props: the Kozioł's file is one of them too (G-2130).
    const fetch: FetchBytes = (url) => modelBytesOf(engine).get(url, at?.fetch ?? fetchFile);
    // A file let go takes its skins' materials with it.
    this.closeUpFiles = at ? new CloseUpFiles(at.url, (_, props) => this.releaseSkins(props.skins?.keys() ?? []), fetch, fileRetriesOf(engine)) : null;
    const lod = VEHICLE_LOD[deps.quality];
    this.glass = lod.high + lod.driving > 0 ? new VehicleGlass(deps.scene, lod.highReach) : null;
    this.glass?.setRig(deps.rig?.() ?? NIGHT_RIG);
    const fleet: FleetDeps = { ...deps, closeUps: this.closeUpFiles, glass: this.glass?.material ?? null, templates: new FleetTemplates(deps.quality === "low") };
    this.driving = new Fleet(fleet, "vehicles", "driving");
    this.parked = new Fleet(fleet, "parked", "high");
    this.smoke = new CarSmoke(deps.scene);
    this.indicators = new VehicleIndicators(deps.scene);
    this.headlights = new VehicleHeadlights(deps.scene, HEADLIGHT_CARS[deps.quality], deps.roofOver ?? null, deps.light ?? null);
  }

  /** Day 0 .. 1 (ADR-0017): the cars' twilight sensors (ADR-0134). */
  setDaylight(day: number): void {
    this.headlights.setDaylight(day);
  }

  /** True while a damaged car smokes (tests, stats). */
  get smoking(): boolean {
    return this.smoke.drawn;
  }

  /** The cars smoking last frame, the nearest first (tests). */
  get smokingCars(): readonly Transform[] {
    return this.smokers.cars.slice(0, this.smokers.count);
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
    if (!view.parked) this.tails.see(id, t);
  }

  /**
   * False for an unknown id. A parked car's transform comes again only with its damage (ADR-0130 stage 7, a crash
   * into it): its smoke; it stays drawn where it was spawned.
   */
  move(id: EntityId, t: Transform): boolean {
    if (!this.driving.move(id, t)) return this.parked.move(id, t);
    this.tails.see(id, t);
    return true;
  }

  /** The vehicles driving now, where each one is and its heading (Alchemia's P-1 lifts its shutters before them). */
  cars(): IterableIterator<CarAt> {
    return this.driving.cars();
  }

  despawn(id: EntityId): void {
    this.driving.despawn(id);
    this.parked.despawn(id);
    this.tails.forget(id);
  }

  clear(): void {
    this.driving.clear();
    this.parked.clear();
    this.tails.clear();
    this.own.clear();
  }

  /**
   * Call once per frame (`dt` s on) before rendering; nothing is drawn before the kit has loaded. `settle` (the reference
   * frame): the headlights switch at once, without their start. `stepped` (a game stepped by hand, ADR-0046): the cars
   * move by the steps, not the frames' seconds, so the rear lamps read no speed (no stop, no reversing lamp), as `settle`.
   */
  update(dt = 0, settle = false, stepped = false): void {
    const kit = this.deps.kit();
    if (!kit) return;
    const eye = this.deps.eye();
    if (this.deps.rig) this.glass?.setRig(this.deps.rig());
    // The rear lamps off the motion, the position lamps after last frame's dipped beam (its level is stepped below).
    this.tails.step(settle || stepped ? null : dt);
    this.driving.update(kit, eye, dt, (id) => {
      const beam = this.headlights.levelOf(id);
      return this.own.rear(id, beam) ?? this.tails.rear(id, beam);
    });
    this.parked.update(kit, eye, dt);
    this.pickSmoke(eye);
    this.smoke.update(dt, this.smokers.cars, this.smokers.count);
    const y = this.deps.scene.activeCamera?.globalPosition.y ?? 0;
    this.headlights.update(this.driving.lamps(), {
      eye: { x: eye.x, y, z: eye.z },
      // Under a roof (a room, Neon Koi's bar) no car's light: the shader's lights have no occlusion (G-263).
      indoors: this.deps.roofOver?.(eye.x, y, eye.z) ?? false,
      dt: settle ? null : dt,
      max: HEADLIGHT_CARS[this.deps.quality],
      reach: VEHICLE_LOD[this.deps.quality].near,
      fog: this.deps.fog?.() ?? 0.02,
      chased: this.deps.chase?.() ?? null,
    });
    // The indicators flash on the frames' seconds; dark in the reference frame (`TurnSignals.step`).
    this.indicators.update(this.own.signalled(this.driving.lamps()), eye, settle ? null : dt, this.deps.fog?.() ?? 0.02);
  }

  /**
   * The smoking cars (ADR-0130 stage 7): the driving ones at any distance, as they always smoked (ADR-0097 §5), the
   * parked ones within the near models' reach, where a car of the street is drawn whole; the nearest `MAX_CARS` smoke.
   */
  private pickSmoke(eye: { readonly x: number; readonly z: number }): void {
    this.smokers.begin(eye.x, eye.z);
    this.driving.offerDamaged(this.smokers.offer);
    this.smokers.reach = parkedSmokeReach(this.deps.quality);
    this.parked.offerDamaged(this.smokers.offer);
  }

  private releaseSkins(names: Iterable<string>): void {
    const kit = this.deps.kit();
    for (const name of names) kit?.releaseSkin(name);
  }
}

/** How near (m) a damaged parked car smokes at a quality (ADR-0130 stage 7): as far as its near model is drawn. */
const parkedSmokeReach = (quality: VehicleViewsDeps["quality"]): number => VEHICLE_LOD[quality].near;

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
