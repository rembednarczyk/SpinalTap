import type { VehicleSpec } from "@seki/core";
import { answer } from "./contact";
import { type V3, add, cross, dot, normalize, scale, sub, toWorld, v3 } from "./frame";
import { type CarState, isFront, isLeft, mountOf } from "./state";

/**
 * The ground a car drives on: its height under a point (the world's, with the paving's lift), seen
 * from height `from` where floors lie over one another (a terrace over a car park, G-1016).
 */
export interface CarGround {
  heightAt(x: number, z: number, from?: number): number;
  /** Open water under (x, z) seen from height `from` (a river's surface, not a bridge's deck over it); a test floor has none. */
  waterAt?(x: number, z: number, from: number): boolean;
  /**
   * A solid the body is kept out of (`collideSolids`) in the convex `outline` (a box's footprint, or a
   * segment) over the floor at `floor`, for a body `height` tall on it; a test floor has none.
   */
  solidIn?(outline: readonly { x: number; z: number }[], floor: number, height: number): boolean;
}

/** The ground's normal at (x, z), from its heights 0.25 m round (central differences), on the floor at `from`. */
export const groundNormal = (g: CarGround, x: number, z: number, from?: number): V3 => {
  const e = 0.25;
  const dx = g.heightAt(x + e, z, from) - g.heightAt(x - e, z, from);
  const dz = g.heightAt(x, z + e, from) - g.heightAt(x, z - e, from);
  return normalize(v3(-dx, 2 * e, -dz));
};

/** Where the ray from `from` along `dir` (unit, downwards) meets the ground, or null within `reach`: a few fixed-point steps over the height field. */
export const groundHit = (g: CarGround, from: V3, dir: V3, reach: number): { t: number; at: V3 } | null => {
  if (dir.y >= -1e-6) return null;
  let t = (from.y - g.heightAt(from.x, from.z, from.y)) / -dir.y;
  for (let k = 0; k < 4; k++) {
    const p = add(from, scale(dir, t));
    t = (from.y - g.heightAt(p.x, p.z, from.y)) / -dir.y;
  }
  if (t < -0.5 || t > reach) return null;
  return { t: Math.max(t, 0), at: add(from, scale(dir, t)) };
};

/** How far the bump stop gives past the travel (m); past it the wheel is against the body's arch. */
const STOP = 0.1;

/** Where each wheel's ray from its mount, down the body's axis, meets the ground within `reach`. */
const wheelRays = (car: CarState, spec: VehicleSpec, g: CarGround, reach: number): ({ t: number; at: V3 } | null)[] => {
  const down = toWorld(car.q, v3(0, -1, 0));
  return car.wheels.map((_, i) => groundHit(g, add(car.pos, toWorld(car.q, mountOf(spec, i))), down, reach));
};

/**
 * The suspension's hard limit (G-1203): a wheel's ray shorter than `nearest` (the spring past its bump
 * stop) has the wheel against the body's arch, a rigid contact, not a spring. Ground that came under a
 * wheel past it at once (a car set down astride a 0.3 m kerb, a turn set down on a ridge) was taken by
 * the spring and the stop at their cap, 37 kN a wheel, working through the overlap as the body rose,
 * and by the damper reading the jump as the strut's speed (120 kN in a substep): the energy of a roll
 * the car never had, and it went over at 2 m/s. The pattern: the suspension limit constraint of
 * PhysX's vehicles (`PxVehiclePhysXSuspensionLimitConstraintParams`, along the suspension, no bounce),
 * solved by position only, as Catto's position solver (NGS) moves bodies apart without speed. The
 * overlap goes wheel by wheel (its overlap less what its mount rose meanwhile) before the forces; the
 * speed into the stop is left to the spring, the stop and the damper (`strutSpeed`), which take it on
 * all four wheels at once. Unlike PhysX's, no velocity impulse: one wheel's, solved before the others
 * in a single pass, rolled a car landing on uneven ground (a 0.6 m hump at 20 m/s, a 0.45 m ditch at
 * 15 m/s) onto its side. Returns the wheels it held, or null with none past the stop.
 */
const bottomOut = (car: CarState, spec: VehicleSpec, hits: readonly ({ t: number } | null)[], nearest: number): boolean[] | null => {
  if (!hits.some((hit) => hit && hit.t < nearest)) return null;
  const down = toWorld(car.q, v3(0, -1, 0));
  const up = toWorld(car.q, v3(0, 1, 0));
  const mountAt = (i: number): V3 => toWorld(car.q, mountOf(spec, i));
  const from = hits.map((_, i) => add(car.pos, mountAt(i)));
  const body = answer(car, spec);
  return hits.map((hit, i) => {
    const over = hit ? nearest - hit.t + dot(sub(add(car.pos, mountAt(i)), from[i]!), down) : 0;
    if (over <= 0) return false;
    body.shift(mountAt(i), up, over / body.give(mountAt(i), up));
    return true;
  });
};

/**
 * How fast the strut closes (m/s) from the body's speed at the contact along the ground's normal, as
 * Bullet's `btRaycastVehicle` reads it (`m_suspensionRelativeVelocity`): a wheel the hard limit held
 * had its ray's jump onto the ground over it, not the strut's motion; 0 with the ground across the axis.
 */
const strutSpeed = (car: CarState, contact: V3, n: V3, down: V3): number => {
  const across = dot(n, down);
  return across < -0.1 ? dot(n, add(car.vel, cross(car.ang, sub(contact, car.pos)))) / across : 0;
};

/**
 * The suspension (ADR-0097 §2.1): from each mount a ray down the body's axis, as long as the
 * spring's rest length and the wheel's radius. Compression `x`, its rate, the force
 * `k·x + c·ẋ` (bump and rebound damping apart), the bump stop past the travel and the anti-roll
 * bar `k_arb·(x_l − x_r)` across each axle; past the stop the hard limit (`bottomOut`). Writes each
 * wheel's load, contact and normal; returns the forces (world) at the contacts, along the ground's normal.
 */
export const suspensionForces = (car: CarState, spec: VehicleSpec, g: CarGround, dt: number): { at: V3; force: V3 }[] => {
  const s = spec.suspension;
  const reach = s.rest + spec.wheelRadius;
  let hits = wheelRays(car, spec, g, reach);
  const limited = bottomOut(car, spec, hits, reach - s.travel - STOP);
  if (limited?.some((l) => l)) hits = wheelRays(car, spec, g, reach);
  const down = toWorld(car.q, v3(0, -1, 0));
  const x: number[] = [];
  car.wheels.forEach((w, i) => {
    const hit = hits[i];
    if (!hit) {
      w.contact = null;
      x.push(0);
      return;
    }
    w.contact = hit.at;
    w.normal = groundNormal(g, hit.at.x, hit.at.z, hit.at.y);
    x.push(Math.min(reach - hit.t, s.travel + STOP));
  });
  const out: { at: V3; force: V3 }[] = [];
  car.wheels.forEach((w, i) => {
    const xi = x[i]!;
    const rate = w.contact && limited?.[i] ? strutSpeed(car, w.contact, w.normal, down) : (xi - w.compression) / dt;
    w.compression = xi;
    if (!w.contact) {
      w.load = 0;
      return;
    }
    const k = s.spring[isFront(i) ? 0 : 1];
    const other = x[i + (isLeft(i) ? 1 : -1)]!;
    const bar = spec.antiRoll[isFront(i) ? 0 : 1] * (xi - other);
    const stop = xi > s.travel ? s.stop * (xi - s.travel) : 0;
    const damp = (rate > 0 ? s.bump : s.rebound) * rate;
    const f = Math.max(0, k * xi + damp + bar + stop);
    // The spring pushes along the body's axis; the ground takes it along its normal.
    const along = Math.max(0, -dot(down, w.normal));
    w.load = f * along;
    out.push({ at: w.contact, force: scale(w.normal, w.load) });
  });
  return out;
};
