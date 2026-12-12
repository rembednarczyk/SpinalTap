import type { VehicleSpec } from "@seki/core";
import { inertia } from "./body";
import { type V3, add, cross, dot, integrate, scale, toBody, toWorld, v3 } from "./frame";
import type { CarState } from "./state";

/*
 * A rigid contact of the car's body (G-1158, G-1203): the body's own against the ground
 * (`groundContacts`, `pushOut`) and a wheel's against its arch past the bump stop (`bottomOut`, by
 * position only: `shift`).
 */

/** How the body answers an impulse at `r` from its centre of mass (world), its rotation read as it turns. */
export const answer = (car: CarState, spec: VehicleSpec) => {
  const I = inertia(spec);
  const inv = (w: V3): V3 => {
    const b = toBody(car.q, w);
    return toWorld(car.q, v3(b.x / I.x, b.y / I.y, b.z / I.z));
  };
  // How far the point at `r` moves along `dir` for a unit impulse along `along` at `at`.
  const couple = (r: V3, dir: V3, at: V3, along: V3): number => dot(dir, along) / spec.mass + dot(dir, cross(inv(cross(at, along)), r));
  // The body moved and turned as by a pseudo-impulse `j` with its moment `l` (no speed gained).
  const move = (j: V3, l: V3): void => {
    car.pos = add(car.pos, scale(j, 1 / spec.mass));
    car.q = integrate(car.q, inv(l), 1);
  };
  return {
    // How far the point moves along `dir` for a unit impulse there along it.
    give: (r: V3, dir: V3): number => couple(r, dir, r, dir),
    couple,
    push: (r: V3, j: V3): void => {
      car.vel = add(car.vel, scale(j, 1 / spec.mass));
      car.ang = add(car.ang, inv(cross(r, j)));
    },
    shift: (r: V3, n: V3, out: number): void => move(scale(n, out), cross(r, scale(n, out))),
    move,
  };
};

/** A point of the body at `r` (from its centre of mass) `depth` into the ground, out along `n`. */
export interface Contact {
  readonly r: V3;
  readonly n: V3;
  readonly depth: number;
}

/**
 * The least impulses `x >= 0` of two contacts coupled by `k` (`k12` the one's give to the other's
 * impulse) with `k x >= b`, each `x` 0 or its `k x = b` (a linear complementarity problem of two):
 * Box2D's block solver (Catto, `b2ContactSolver::SolveVelocityConstraints`), its four cases in turn.
 * Ill-conditioned (G-1253), shared and never all to the first, which is the left of a mirrored pair:
 * two points at one spot both ways hold, so each takes half; two pushed apart along one line (a body
 * jammed between two faces) neither does, so each takes half its own, as Jacobi's averaged
 * constraints (Macklin et al., "Unified Particle Physics for Real-Time Applications", 2014). Box2D
 * keeps the first point alone there.
 */
const block = (k11: number, k12: number, k22: number, b1: number, b2: number): readonly [number, number] => {
  const det = k11 * k22 - k12 * k12;
  if (det > 1e-6 * k11 * k22) {
    const x1 = (k22 * b1 - k12 * b2) / det;
    const x2 = (k11 * b2 - k12 * b1) / det;
    if (x1 >= 0 && x2 >= 0) return [x1, x2];
  }
  const x1 = b1 / k11;
  const x2 = b2 / k22;
  const first = x1 >= 0 && k12 * x1 >= b2;
  const second = x2 >= 0 && k12 * x2 >= b1;
  if (first && second) return [x1 / 2, x2 / 2];
  if (first) return [x1, 0];
  if (second) return [0, x2];
  return [Math.max(0, x1) / 2, Math.max(0, x2) / 2];
};

/** The least impulses `x >= 0` along `dirs` at `rs` with each point's speed along its own raised by `b` at least (one point, or two by `block`). */
export const solve = (body: ReturnType<typeof answer>, rs: readonly V3[], dirs: readonly V3[], b: readonly number[]): number[] => {
  const k = (i: number, j: number): number => body.couple(rs[i]!, dirs[i]!, rs[j]!, dirs[j]!);
  if (rs.length === 1) return [Math.max(0, b[0]! / k(0, 0))];
  return [...block(k(0, 0), k(0, 1), k(1, 1), b[0]!, b[1]!)];
};

/**
 * Newton's restitution of the body's edge against the ground (G-1227): its two points coming into it
 * faster than `from` (m/s) leave at `e` of that, as Box2D's contacts (restitution over its velocity
 * threshold, a body at rest not jittering). A lone point is stopped dead: bouncing it too sent 13
 * groups of cars over the humps of the probe instead of 5. A bumper and a sill crush more than they
 * spring back (G-1230): at 0.4, the old pass's overshoot kept (0.26-0.35 of the speed at their
 * middle), a car's end coming down on a ditch's lip with the pitch its bumper's strike gave it was
 * thrown back up and over the bonnet. 0.1 sent the fewest cars over in the probe's dips, humps and
 * ditches (at 0 a van's mirrored starts rolled 0.47 apart in a ditch; from 0.2 more went over in them).
 */
const BOUNCE = { e: 0.1, from: 1 } as const;

/**
 * The body's points (one, or two mirrored across it, G-1227) taken out of the ground at once: the
 * body moved and turned as by pseudo-impulses moving them `depth` out along `n` (Catto's position
 * solver, no speed gained), then impulses there taking out their speeds into `n` and bouncing
 * (`BOUNCE`), the two solved together (`block`). Taken one after the other, the first took it all and
 * rolled the body over a ground alike under both. Returns the impulses (N·s), 0 at a point moving out.
 */
export const pushOut = (car: CarState, spec: VehicleSpec, cs: readonly Contact[]): number[] => {
  const body = answer(car, spec);
  const rs = cs.map((c) => c.r);
  const ns = cs.map((c) => c.n);
  const out = solve(body, rs, ns, cs.map((c) => c.depth));
  body.move(
    cs.reduce((j, c, i) => add(j, scale(c.n, out[i]!)), v3(0, 0, 0)),
    cs.reduce((l, c, i) => add(l, cross(c.r, scale(c.n, out[i]!))), v3(0, 0, 0)),
  );
  const into = cs.map((c) => -dot(add(car.vel, cross(car.ang, c.r)), c.n));
  const jn = solve(body, rs, ns, cs.length === 2 ? into.map((v) => (v > BOUNCE.from ? v * (1 + BOUNCE.e) : v)) : into);
  cs.forEach((c, i) => body.push(c.r, scale(c.n, jn[i]!)));
  return jn;
};
