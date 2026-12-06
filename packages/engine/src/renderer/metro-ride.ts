import type { ActivityId, AppearanceDescriptor, EntityId, Transform, Vec3 } from "@seki/core";
import { metroStation } from "@seki/sim";
import type { Mesh, Scene } from "../babylon";
import type { CameraRig } from "../camera/camera-rig";
import type { MoonShadow } from "../npr/moon-shadow";
import type { ToonMaterials } from "../npr/toon-material";
import { activityJoints, isSeated } from "./activity-poses";
import { plantedOffset } from "./activity-rig";
import type { CharacterActivities } from "./character-activities";
import type { CharacterDescriptor, CharacterViews } from "./character-views";
import { type CharacterRig, setWeaponDrawn } from "./characters";
import { sinkToMesh } from "./dressing";
import { castRiders } from "./metro-cast";
import { BENCH_TOP, LAYERS, type LayerKind, RIDER_EYE, RIDER_LOOK, type Rider, TRAIN_SPEED, carSway, parallaxOffset, planCar, planLayer, ridersFor } from "./metro-plan";

/**
 * A metro ride on screen (ADR-0036), proposed for `RenderPort.setMetroRide?(ride | null)`. The
 * app sends it on `MetroDeparted` and clears it on `MetroArrived`.
 */
import type { MetroRideView } from "@seki/core";

export type { MetroRideView };

/**
 * Where the city's plaques take their names from (#1349): during a ride the destination's platform,
 * where the rider already stands and the scenery's rings already are (`RenderSync`'s rider), so the
 * arrival finds them built; otherwise `focus`.
 */
export const namesFocus = (ride: MetroRideView | null, focus: Vec3): Vec3 => (ride ? metroStation(ride.to).arrival : focus);

/** Where the car stands: far from every district, so the city stays out of the far plane. */
export const CAR_ORIGIN = { x: 0, y: 0, z: -2600 } as const;

/** Entity ids of the riders; the simulation only hands out positive ids. */
const RIDER_ID_BASE = -9000;

const NO_WEAPONS: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: {}, implants: [] };

/** The characters a ride borrows: spawned like any other, gone when the ride ends. */
export interface RideCast {
  spawn(id: EntityId, view: CharacterDescriptor, t: Transform): void;
  setAppearance(id: EntityId, appearance: AppearanceDescriptor): void;
  /** The weapon at once in the holster, so the rig of an armed preset rides with its hands free (G-1119). */
  holster(id: EntityId): void;
  /** What a rider does on the way (ADR-0040): sits on the bench, looks at a phone. */
  setActivity?(id: EntityId, activity: ActivityId | null): void;
  /**
   * Puts a seated rider at the height where it sits on a seat whose top is at `top` (world y, the
   * bench), not on a stool of its own height. Again each frame: the model dressed later has hips of its own.
   */
  seat?(id: EntityId, activity: ActivityId, top: number): void;
  despawn(id: EntityId, fall: boolean): void;
}

/**
 * How high a rig sits over the ground under its feet: the seated pose's hips less the thigh, as its stool in
 * the street (`ActivityProps.update`). A dressed model's hips are its own (`rig.hips`, a tall man's
 * 1.12 m, a girl's 0.87 m), not the procedural rig's 0.79 m under it.
 */
export const seatHeightOf = (rig: CharacterRig, activity: ActivityId): number =>
  (rig.hips ?? rig.legL.position.y) + plantedOffset(rig, activityJoints(activity, 0)).y - 0.1;

/** The metro's riders are characters like any other, with their activities (ADR-0040). */
export const rideCastOf = (characters: CharacterViews, activities: CharacterActivities): RideCast => ({
  spawn: (id, view, t) => characters.spawn(id, view, t),
  setAppearance: (id, look) => characters.setAppearance(id, look),
  holster: (id) => {
    const rig = characters.rigOf(id);
    if (!rig) return;
    // At once, not eased over DRAW_SECONDS: nobody holsters a gun on the bench as the car starts.
    setWeaponDrawn(rig, false);
    rig.drawn = 0;
  },
  setActivity: (id, activity) => activities.set(id, activity, { seat: "scene" }),
  seat: (id, activity, top) => {
    const rig = characters.rigOf(id);
    const t = characters.transformOf(id);
    if (!rig || !t) return;
    const y = top - seatHeightOf(rig, activity);
    if (Math.abs(y - t.position.y) > 1e-4) characters.move(id, { ...t, position: { ...t.position, y } });
  },
  despawn: (id, fall) => {
    activities.forget(id);
    characters.despawn(id, fall);
  },
});

export interface MetroRideDeps {
  readonly scene: Scene;
  readonly materials: ToonMaterials;
  readonly shadow: MoonShadow;
  readonly camera: CameraRig;
  readonly cast: RideCast;
}

const at = (p: { x: number; y: number; z: number }) => ({ x: CAR_ORIGIN.x + p.x, y: CAR_ORIGIN.y + p.y, z: CAR_ORIGIN.z + p.z });

/**
 * The inside of a metro car with the night city sliding past its windows: one merged car mesh,
 * three parallax layers, two to four riders from the existing presets and two ceiling lights.
 * Built on the first ride and kept (disabled) afterwards. While it runs the camera sits on the
 * bench with a gentle sway, and the world keeps streaming behind it.
 */
export class MetroRide {
  private car: Mesh | null = null;
  private readonly layers = new Map<LayerKind, Mesh>();
  private ride: MetroRideView | null = null;
  private riders: EntityId[] = [];
  /** The riders on the bench and the world height of its top under them. */
  private seated: { id: EntityId; activity: ActivityId; top: number }[] = [];
  private time = 0;
  private calm = false;

  constructor(private readonly deps: MetroRideDeps) {}

  get active(): boolean {
    return this.ride !== null;
  }

  /** The ride on now, null between rides. */
  get view(): MetroRideView | null {
    return this.ride;
  }

  /** Meshes of the car and its layers (debug, tests). */
  get meshCount(): number {
    return (this.car ? 1 : 0) + this.layers.size;
  }

  get riderCount(): number {
    return this.riders.length;
  }

  /** Reduced motion: the car stops swaying. */
  setCalm(on: boolean): void {
    this.calm = on;
  }

  set(ride: MetroRideView | null): void {
    if (ride === null) return this.stop();
    if (this.ride) this.stop();
    this.ride = ride;
    this.time = 0;
    this.build();
    this.show(true);
    // The scene's people and the extras of the hour (ADR-0117 §6); the stock riders of the trip without them.
    this.spawnRiders(ride.cast ? castRiders(ride.cast) : ridersFor(ride.from, ride.to));
    const { materials } = this.deps;
    for (const [i, z] of [-3.5, 3.5].entries()) materials.addLight(`metro-${i}`, { position: at({ x: 0, y: 2.15, z }), color: "#dceaff", range: 7.5, intensity: 1.15 });
  }

  /** Moves the city past the windows and seats the camera; call before the camera rig updates. */
  update(dt: number): void {
    if (!this.ride) return;
    this.time += dt;
    for (const [kind, mesh] of this.layers) mesh.position.z = CAR_ORIGIN.z + parallaxOffset(this.time, TRAIN_SPEED, LAYERS[kind].period);
    const sway = carSway(this.time, this.calm);
    const eye = at({ x: RIDER_EYE.x + sway.dx, y: RIDER_EYE.y + sway.dy, z: RIDER_EYE.z });
    this.deps.camera.setReferenceView(eye, at(RIDER_LOOK));
    for (const s of this.seated) this.deps.cast.seat?.(s.id, s.activity, s.top);
  }

  /** After the camera rig: the car's roll on top of the seated view. */
  afterCamera(): void {
    if (!this.ride) return;
    this.deps.camera.camera.rotation.z += carSway(this.time, this.calm).roll;
  }

  private stop(): void {
    if (!this.ride) return;
    this.ride = null;
    this.show(false);
    for (const id of this.riders) this.deps.cast.despawn(id, false);
    this.riders = [];
    this.seated = [];
    for (const i of [0, 1]) this.deps.materials.removeLight(`metro-${i}`);
    this.deps.camera.setReferenceView(null);
  }

  private build(): void {
    if (this.car) return;
    const { scene, materials, shadow } = this.deps;
    const dressing = materials.get("dressing");
    const car = sinkToMesh(scene, "metro-car", planCar());
    car.unfreezeWorldMatrix();
    car.position.set(CAR_ORIGIN.x, CAR_ORIGIN.y, CAR_ORIGIN.z);
    car.material = dressing;
    // The roof keeps the moon out: inside, only the ceiling strips light the car.
    shadow.addCaster(car);
    this.car = car;
    for (const kind of ["near", "mid", "far"] as const) {
      const layer = sinkToMesh(scene, `metro-${kind}`, planLayer(kind));
      layer.unfreezeWorldMatrix();
      layer.position.set(CAR_ORIGIN.x, CAR_ORIGIN.y, CAR_ORIGIN.z);
      layer.material = dressing;
      this.layers.set(kind, layer);
    }
    this.show(false);
  }

  private show(on: boolean): void {
    this.car?.setEnabled(on);
    for (const m of this.layers.values()) m.setEnabled(on);
  }

  private spawnRiders(riders: readonly Rider[]): void {
    const { cast } = this.deps;
    riders.forEach((r, i) => {
      const id = RIDER_ID_BASE - i;
      cast.spawn(id, r.view, { position: at(r.at), yaw: r.yaw, pitch: 0, speed: 0 });
      // Nobody rides with a gun out: the armed presets get an empty loadout and a holstered hand (G-1119),
      // or they would hold the empty hand out at low ready over the bench or the phone.
      cast.setAppearance(id, NO_WEAPONS);
      cast.holster(id);
      if (r.activity) cast.setActivity?.(id, r.activity);
      // The pose sits on a stool of the rider's own height; the bench is as high as it is.
      if (r.bench && r.activity && isSeated(r.activity)) {
        const seat = { id, activity: r.activity, top: at({ ...r.at, y: BENCH_TOP }).y };
        cast.seat?.(seat.id, seat.activity, seat.top);
        this.seated.push(seat);
      }
      this.riders.push(id);
    });
  }
}
