import type { VehicleSpec } from "@seki/core";
import { answer, solve } from "./contact";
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
  /**
   * The edge of a solid's footprint nearest (x, z) within `reach`, of the solids `solidIn` reads: its way
   * (`along`, unit), the way off its line towards (x, z) (`out`, unit) and how far (x, z) is off its line
   * (`gap`); null with none, and on a test floor.
   */
  wallBy?(x: number, z: number, floor: number, height: number, reach: number): WallEdge | null;
}

/** A wall's edge by a point (`CarGround.wallBy`). */
export type WallEdge = { along: { x: number; z: number }; out: { x: number; z: number }; gap: number };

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

/**
 * How fast the strut extends (m/s) for the bump stop to give back none of its push (G-1230). As an
 * elastic spring (250 kN/m, the damper an eighth of critical against it) the stop threw a wheel back
 * at some two thirds of the speed it came in with: a hatchback whose bumper struck a dip's far bank
 * pitched up at 3 rad/s, came down on its rear axle and left the dip nose down at 2 rad/s, over its
 * bonnet on landing. The pattern: the suspension limit of PhysX's vehicles with no restitution
 * (`PxVehiclePhysXSuspensionLimitConstraintParams::restitution` 0), a jounce bumper's hysteresis,
 * here on a compliant stop: its push faded by the rebound's speed, as Hunt and Crossley's damping
 * (k·x·(1 + d·ẋ), 1975) on the way out alone. Unlike theirs, the way in is left as it was (damped too,
 * the stop threw cars driven into a ditch over its wall instead); unlike a stop switched off at once,
 * the push stays continuous at a standstill and does not chatter.
 */
const REBOUND = 0.2;

/** A tyre's half width (m), as `run-over`'s: a kept contact off the tread is let go. */
const TYRE_HALF = 0.12;

/**
 * Round a kept contact (m): the ground `round` about it, seen from `seen` over it (its floor, not one
 * over it), at its height less `drop` keeps it; lower, it is let go.
 */
const KEPT = { round: 0.03, drop: 0.02, seen: 0.1 } as const;

/**
 * The ground still under a kept contact (G-1233, verifier of #1602): a bump of someone lying that got
 * up, or a floor gone from under it, lets it go, as Box2D drops a persistent point once its shapes
 * part. The highest of nine heights 3 cm round: the ray's last point lies a few mm past a step's edge.
 */
const groundStillAt = (g: CarGround, at: V3): boolean => {
  let top = -Infinity;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) top = Math.max(top, g.heightAt(at.x + a * KEPT.round, at.z + b * KEPT.round, at.y + KEPT.seen));
  return top >= at.y - KEPT.drop;
};

/**
 * The wheel's last contact kept while its circle still reaches it (G-1233): the ray is a line through
 * the wheel's middle, the wheel a disc. Rolling over a ledge's edge the ray left the top 1-2 cm past
 * the edge with the disc still on it; a van pitched nose down on a 3 m ledge dropped its rear there,
 * the ray found the top again 0.24 m deep in the stroke, and the spring and the stop gave back 1.3 kJ
 * they never took in, a rock each second, so the car never stood still to be turned back. The
 * pattern: contact persistence of Box2D's manifolds (a point kept from step to step while the shapes
 * still touch) on the wheel's disc, the shape PhysX's vehicles sweep in place of the ray
 * (`PxVehiclePhysXRoadGeometryQueryType::eSWEEP`). Unlike a sweep, no new ground is looked for: the
 * ray's miss keeps only the point it last stood on, the disc's ray `t` to it (`u` along the body,
 * the depth below the mount), till the disc rolls off it, it falls past the tread or `reach`, or the
 * ground under it goes (`groundStillAt`).
 */
const keptContact = (car: CarState, spec: VehicleSpec, g: CarGround, i: number, from: V3, down: V3, reach: number): { t: number; at: V3 } | null => {
  const at = car.wheels[i]!.contact;
  if (!at || !groundStillAt(g, at)) return null;
  const rel = sub(at, from);
  const r = spec.wheelRadius;
  const u = dot(rel, toWorld(car.q, v3(0, 0, 1)));
  if (Math.abs(u) >= r || Math.abs(dot(rel, toWorld(car.q, v3(1, 0, 0)))) > TYRE_HALF) return null;
  const t = dot(rel, down) + r - Math.sqrt(r * r - u * u);
  return t >= 0 && t <= reach ? { t, at } : null;
};

/** Where each wheel's ray from its mount, down the body's axis, meets the ground within `reach`, or the contact its disc keeps (`keptContact`). */
const wheelRays = (car: CarState, spec: VehicleSpec, g: CarGround, reach: number): ({ t: number; at: V3 } | null)[] => {
  const down = toWorld(car.q, v3(0, -1, 0));
  return car.wheels.map((_, i) => {
    const from = add(car.pos, toWorld(car.q, mountOf(spec, i)));
    return groundHit(g, from, down, reach) ?? keptContact(car, spec, g, i, from, down, reach);
  });
};

/** The axles' wheels (front, then rear), left and right: an axle's pair goes at once (`bottomOut`). */
const AXLES = [
  [0, 1],
  [2, 3],
] as const;

/**
 * The suspension's hard limit (G-1203): a wheel's ray shorter than `nearest` (the spring past its bump
 * stop) has the wheel against the body's arch, a rigid contact, not a spring. Ground that came under a
 * wheel past it at once (a car set down astride a 0.3 m kerb, a turn set down on a ridge) was taken by
 * the spring and the stop at their cap, 37 kN a wheel, working through the overlap as the body rose,
 * and by the damper reading the jump as the strut's speed (120 kN in a substep): the energy of a roll
 * the car never had, and it went over at 2 m/s. The pattern: the suspension limit constraint of
 * PhysX's vehicles (`PxVehiclePhysXSuspensionLimitConstraintParams`, along the suspension, no bounce),
 * solved by position only, as Catto's position solver (NGS) moves bodies apart without speed. The
 * overlap goes axle by axle (its overlap less what its mounts rose meanwhile) before the forces, an
 * axle's two wheels at once (G-1255): Box2D's block solver for a manifold's two points (`solve`), not
 * Gauss-Seidel's one after the other. Wheel by wheel from the left, the right wheel took what was left
 * after the left one's shift, the left the whole of its own: a start and its mirror drifted 1.6e-3
 * apart in 2 s over a dip. Unlike Box2D, a single pass, the front axle before the rear (an order the
 * mirror keeps). The speed into the stop is left to the spring, the stop and the damper (`strutSpeed`),
 * which take it on all four wheels at once. Unlike PhysX's, no velocity impulse: one wheel's, solved
 * before the others in a single pass, rolled a car landing on uneven ground (a 0.6 m hump at 20 m/s, a
 * 0.45 m ditch at 15 m/s) onto its side. Returns the wheels it held, or null with none past the stop.
 */
const bottomOut = (car: CarState, spec: VehicleSpec, hits: readonly ({ t: number } | null)[], nearest: number): boolean[] | null => {
  if (!hits.some((hit) => hit && hit.t < nearest)) return null;
  const down = toWorld(car.q, v3(0, -1, 0));
  const up = toWorld(car.q, v3(0, 1, 0));
  const mountAt = (i: number): V3 => toWorld(car.q, mountOf(spec, i));
  const from = hits.map((_, i) => add(car.pos, mountAt(i)));
  const body = answer(car, spec);
  const held = hits.map(() => false);
  for (const axle of AXLES) {
    // Only the wheels past their stops: a shift at one mount raises the other one of its axle too (in every model).
    const past = axle.flatMap((i) => {
      const hit = hits[i];
      const over = hit ? nearest - hit.t + dot(sub(add(car.pos, mountAt(i)), from[i]!), down) : 0;
      return over > 0 ? [{ i, over }] : [];
    });
    if (past.length === 0) continue;
    const rs = past.map((p) => mountAt(p.i));
    const x = solve(body, rs, rs.map(() => up), past.map((p) => p.over));
    body.move(
      x.reduce((j, xi) => add(j, scale(up, xi)), v3(0, 0, 0)),
      rs.reduce((l, r, k) => add(l, cross(r, scale(up, x[k]!))), v3(0, 0, 0)),
    );
    past.forEach((p, k) => (held[p.i] = x[k]! > 0));
  }
  return held;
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
 * `k·x + c·ẋ` (bump and rebound damping apart), the bump stop past the travel (giving nothing back
 * on the way out, `REBOUND`) and the anti-roll bar `k_arb·(x_l − x_r)` across each axle; past the stop
 * the hard limit (`bottomOut`). Writes each wheel's load, contact and normal; returns the forces
 * (world) at the contacts, along the ground's normal.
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
    const stop = xi > s.travel ? s.stop * (xi - s.travel) * Math.max(0, 1 + Math.min(0, rate) / REBOUND) : 0;
    const damp = (rate > 0 ? s.bump : s.rebound) * rate;
    const f = Math.max(0, k * xi + damp + bar + stop);
    // The spring pushes along the body's axis; the ground takes it along its normal.
    const along = Math.max(0, -dot(down, w.normal));
    w.load = f * along;
    out.push({ at: w.contact, force: scale(w.normal, w.load) });
  });
  return out;
};
