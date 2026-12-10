import { type BodySpec, type VehicleModel, type VehicleSpec, hoverRest, hoverSpec, vehicleSpec } from "@seki/core";
import { type Quat, type V3, add, cross, integrate, scale, toBody, toWorld, v3 } from "./frame";

/*
 * The rigid body a drivable vehicle shares, on wheels or on repulsors (ADR-0116 §3, Component): its
 * inertia, its integration, and its height over the ground at rest. What carries it (`suspension.ts`
 * and `tyre.ts`, or `hover.ts`) only adds forces.
 */

export const GRAVITY = 9.81;
/** Density of air (kg/m³). */
export const AIR = 1.2;
/** A solid or the ground lower than this over the car's floor is driven over (kerbs, low steps), not hit (m). */
export const DRIVE_OVER = 0.25;

/** The moving part of a body: the centre of mass, rotation, velocity and angular velocity in the world. */
export interface MovingBody {
  pos: V3;
  q: Quat;
  vel: V3;
  ang: V3;
}

/** The body's inertia (diagonal, its own frame) from its box: m/3·(b² + c²) of the half extents. */
export const inertia = (spec: BodySpec): V3 => {
  const { x, y, z } = spec.half;
  const m = spec.mass / 3;
  return v3(m * (y * y + z * z), m * (x * x + z * z), m * (x * x + y * y));
};

/**
 * One substep of the body under the sum of the forces `f` and their torque about the centre of mass
 * (world): semi-implicit Euler, velocities first, then the position and the rotation by the
 * quaternion (renormalized), the inertia in the body's frame with the gyroscopic term (ADR-0097 §2.6).
 */
export const integrateBody = (b: MovingBody, spec: BodySpec, f: V3, torque: V3, dt: number): void => {
  b.vel = add(b.vel, scale(f, dt / spec.mass));
  const I = inertia(spec);
  const wb = toBody(b.q, b.ang);
  const tb = toBody(b.q, torque);
  const gyro = cross(wb, v3(I.x * wb.x, I.y * wb.y, I.z * wb.z));
  const wb2 = v3(wb.x + ((tb.x - gyro.x) / I.x) * dt, wb.y + ((tb.y - gyro.y) / I.y) * dt, wb.z + ((tb.z - gyro.z) / I.z) * dt);
  b.ang = toWorld(b.q, wb2);
  b.pos = add(b.pos, scale(b.vel, dt));
  b.q = integrate(b.q, b.ang, dt);
};

/** A spring's compression under a quarter of the car's weight (m): where the standing car rests on it. */
export const staticSag = (spec: VehicleSpec): number => (spec.mass * GRAVITY) / 4 / spec.suspension.spring[0];

/** The height of a car's centre of mass over flat ground with the springs at their static sag. */
export const restHeight = (spec: VehicleSpec): number => spec.suspension.rest + spec.wheelRadius - staticSag(spec);

/**
 * The centre of mass over the ground of a body standing (ADR-0116 §3): a car on its springs' sag, a
 * car on repulsors at its hover. The ground under the body is its centre this much lower: where the
 * renderer stands its model, where its collisions start.
 */
export const restOf = (model: VehicleModel): number => {
  const hover = hoverSpec(model);
  return hover ? hoverRest(hover) : restHeight(vehicleSpec(model));
};

/** How high the body reaches over the ground under it at rest (m): a car's box, the hover and the box over it on repulsors. */
export const roofOf = (model: VehicleModel): number => {
  const hover = hoverSpec(model);
  return hover ? hover.repulsors.hover + hover.half.y * 2 : vehicleSpec(model).half.y * 2;
};
