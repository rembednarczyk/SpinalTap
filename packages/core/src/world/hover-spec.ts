import type { VehicleModel } from "../ports/types";
import { type BodySpec, vehicleSpec } from "./vehicle-spec";

/**
 * A vehicle on repulsors (ADR-0116 §2-3, Type Object): the body (`BodySpec`) and, in place of the
 * wheels, tyres and engine of `VehicleSpec`, repulsors under the pods (four, three on a three-wheeler), thrust along the body,
 * drag, a side force of anisotropic friction and a yaw the stick gives. Units SI (kg, m, N, W, s, rad),
 * the body's frame as the car's (y up, z forward, x to the driver's right).
 *
 * The repulsor is the hover controller of the user's PodRcr (`HoverModel`: weight compensation, a
 * spring and a damper, it only pushes) spread over four points, so the body's pitch and roll come of
 * the difference of their forces as a car's do; the stiffness from a natural frequency instead of
 * PodRcr's constant acceleration, at the Earth's gravity instead of its 22 m/s².
 */
export interface HoverSpec extends BodySpec {
  readonly repulsors: {
    /** The pods' undersides in the body's frame, from the centre of mass (m): four as front left, front right, rear left, rear right; three as nose, rear left, rear right. */
    readonly pods: readonly { readonly x: number; readonly y: number; readonly z: number }[];
    /** The hover: a pod's underside over the ground with someone at the stick (m). */
    readonly hover: number;
    /** How far past the hover a repulsor still feels the ground (m); farther out the body flies on a parabola. */
    readonly reach: number;
    /** The lowest a pod's underside comes to the ground: the hard stop (m). */
    readonly floor: number;
    /** The idle hover of a car nobody drives (m): its pods as far over the ground as the source model's stand over its stage. */
    readonly idle: number;
    /** Natural frequency of the body on its repulsors (Hz) and their damping (share of critical). */
    readonly frequency: number;
    readonly damping: number;
    /** The most a repulsor pushes, in its quarter of the weight (g). */
    readonly maxG: number;
  };
  /** Thrust along the body: the most acceleration (m/s²) under the power's limit (W); reverse thrust braking (m/s²), backing (m/s²) up to a speed (m/s). */
  readonly thrust: { readonly accel: number; readonly power: number; readonly brake: number; readonly reverse: number; readonly reverseTop: number };
  /** Drag area (Cd·A, m²) and linear drag (1/s, of the mass times the speed). */
  readonly drag: { readonly area: number; readonly linear: number };
  /**
   * The side force (anisotropic friction, a Coulomb model with a viscous span): the slide across damped at
   * `grip` (1/s) up to `limit` (m/s²); its share at the end of the repulsors' reach (`air`) and over water.
   */
  readonly lateral: { readonly grip: number; readonly limit: number; readonly air: number; readonly water: number };
  /**
   * The yaw: with the steering assist the stick asks for a turn rate of at most `share` of what the side
   * force holds (`limit / v`), never past `rate` (rad/s), reached at `gain` (1/s); without it a torque of
   * `accel` (rad/s²) damped at `damping` (1/s). Its authority grows from `still` at a standstill to all of
   * it at `speed` (m/s), and is `air` of it with every repulsor out of reach.
   */
  readonly yaw: {
    readonly rate: number;
    readonly share: number;
    readonly gain: number;
    readonly accel: number;
    readonly damping: number;
    readonly speed: number;
    readonly still: number;
    readonly air: number;
  };
  /** The pods' trim with some out of reach: the tilt's spring (1/s²) and damper (1/s), back to level (in their share). */
  readonly trim: { readonly stiffness: number; readonly damping: number };
  /** Height over the centre of mass the side force acts at (m): the body leans a few degrees into a bend. */
  readonly bankArm: number;
  /**
   * The air brake (the handbrake): the drag times `drag`, the rear's side force times `rearGrip` (with the
   * driving assist's help, `assisted`), deployed at `rate` of its travel a second. Near the ground it
   * also brakes the slide along the ground to a stop, as a wheel's brake: `hold.damping` (1/s) times the
   * speed, at most `hold.accel` (m/s²), more than a 30% street's pull, so the parking anchor catches it
   * on a slope. Parked or held at any speed; a driver on the air brake alone only below `hold.below`
   * (m/s, fading out by twice that), so a handbrake turn keeps its slide.
   */
  readonly airBrake: {
    readonly drag: number;
    readonly rearGrip: number;
    readonly assisted: number;
    readonly rate: number;
    readonly hold: { readonly accel: number; readonly damping: number; readonly below: number };
  };
}

/**
 * Tessen's patrol car (ADR-0116 §1, §3): Karol Miklas's Merc Hovercar at 4.60 m, its pods where a GT
 * coupe's wheels are (2.64 m apart along it, 1.54 m across). Tuned on the test floor
 * (`sim/test/hover-physics.test.ts`): 0-100 km/h in some 4.7 s, a top speed in 190-220 km/h, slower than
 * the player's sports car (question 9), turning on the spot at a crawl as no car does.
 */
export const TESSEN_HOVER: HoverSpec = {
  mass: 1600,
  half: { x: 1.12, y: 0.64, z: 2.3 },
  comHeight: 0.45,
  // Its close-up's seat (`extras.seat` of `veh-tessen-hi`, ADR-0116 stage 2): the hips 1.01 m over the ground at the hover.
  hips: 1.01,
  repulsors: {
    pods: [
      { x: -0.77, y: -0.45, z: 1.36 },
      { x: 0.77, y: -0.45, z: 1.36 },
      { x: -0.77, y: -0.45, z: -1.27 },
      { x: 0.77, y: -0.45, z: -1.27 },
    ],
    hover: 0.6,
    reach: 1.8,
    floor: 0.12,
    idle: 0.23,
    frequency: 1.2,
    damping: 0.6,
    maxG: 2.5,
  },
  thrust: { accel: 6.5, power: 260_000, brake: 9, reverse: 4, reverseTop: 12 },
  drag: { area: 0.75, linear: 0.03 },
  lateral: { grip: 3.2, limit: 8.5, air: 0.25, water: 0.6 },
  yaw: { rate: 1.5, share: 0.85, gain: 6, accel: 4.5, damping: 3, speed: 12, still: 0.35, air: 0.4 },
  trim: { stiffness: 9, damping: 6 },
  bankArm: 0.45,
  airBrake: { drag: 3, rearGrip: 0.4, assisted: 0.7, rate: 6, hold: { accel: 4, damping: 16, below: 4 } },
};

/**
 * The civilian hovercar (ADR-0116 stage 7a): Karol Miklas's Cyberpunk Hovercar at 4.70 m, a three-wheeler on rings,
 * one under its nose and two behind on struts (`tools/city_vehicle_cyber.py`, the pods the rings' undersides as
 * baked: 1.585 m ahead of the body's middle and 0.585 m behind it, the rear ones 1.65 m apart). Its box from the
 * rings' undersides to its fin (1.78 m), the centre of mass 0.6 m over them. Its physics the patrol car's, lighter
 * and a little slower; its weight on its rings by the lever rule (the nose's ring 0.27 of it, each rear one 0.365).
 */
export const CYBER_HOVER: HoverSpec = {
  mass: 1350,
  half: { x: 1.07, y: 0.89, z: 2.35 },
  comHeight: 0.6,
  hips: 1.0,
  repulsors: {
    pods: [
      { x: 0, y: -0.6, z: 1.585 },
      { x: -0.826, y: -0.6, z: -0.585 },
      { x: 0.826, y: -0.6, z: -0.585 },
    ],
    hover: 0.35,
    reach: 1.8,
    floor: 0.1,
    idle: 0.15,
    frequency: 1.2,
    damping: 0.6,
    maxG: 2.5,
  },
  thrust: { accel: 6, power: 220_000, brake: 9, reverse: 4, reverseTop: 12 },
  drag: { area: 0.8, linear: 0.03 },
  lateral: { grip: 3.2, limit: 8.5, air: 0.25, water: 0.6 },
  yaw: { rate: 1.5, share: 0.85, gain: 6, accel: 4.5, damping: 3, speed: 12, still: 0.35, air: 0.4 },
  trim: { stiffness: 9, damping: 6 },
  bankArm: 0.45,
  airBrake: { drag: 3, rearGrip: 0.4, assisted: 0.7, rate: 6, hold: { accel: 4, damping: 16, below: 4 } },
};

/** The bodies on repulsors and their specs; every other drives on wheels. */
const HOVER_SPECS: Readonly<Partial<Record<VehicleModel, HoverSpec>>> = { "tessen-hover": TESSEN_HOVER, "cyber-hover": CYBER_HOVER };

/** What carries a body (ADR-0116 §2): its wheels, or its repulsors. */
export const propulsionOf = (model: VehicleModel): "wheels" | "hover" => (HOVER_SPECS[model] ? "hover" : "wheels");

/** The spec of a body on repulsors, or null for one on wheels. */
export const hoverSpec = (model: VehicleModel): HoverSpec | null => HOVER_SPECS[model] ?? null;

/** The body of any drivable vehicle (collisions, inertia, the seat), whatever carries it. */
export const bodySpec = (model: VehicleModel): BodySpec => HOVER_SPECS[model] ?? vehicleSpec(model);

/** The centre of mass over the ground of a body on repulsors at its hover (m): the pods' underside at `hover`. */
export const hoverRest = (spec: HoverSpec): number => spec.repulsors.hover - (spec.repulsors.pods[0]?.y ?? 0);

/** The centre of mass over the ground of a body on repulsors nobody drives (m): the pods' underside at `idle`. */
export const hoverIdleRest = (spec: HoverSpec): number => spec.repulsors.idle - (spec.repulsors.pods[0]?.y ?? 0);
