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
 * Ill-conditioned (the two points at one spot), the first taking it all.
 */
const block = (k11: number, k12: number, k22: number, b1: number, b2: number): readonly [number, number] => {
  const det = k11 * k22 - k12 * k12;
  if (det > 1e-6 * k11 * k22) {
    const x1 = (k22 * b1 - k12 * b2) / det;
    const x2 = (k11 * b2 - k12 * b1) / det;
    if (x1 >= 0 && x2 >= 0) return [x1, x2];
  }
  const x1 = b1 / k11;
  if (x1 >= 0 && k12 * x1 >= b2) return [x1, 0];
  const x2 = b2 / k22;
  if (x2 >= 0 && k12 * x2 >= b1) return [0, x2];
  return [Math.max(0, x1), 0];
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
 * threshold, a body at rest not jittering). A lone point does not bounce: bouncing it too sent 13
 * groups of cars over the humps of the probe instead of 5. A bumper and a sill crush more than they
 * spring back (G-1230): at 0.4, the old pass's overshoot kept (0.26-0.35 of the speed at their
 * middle), a car's end coming down on a ditch's lip with the pitch its bumper's strike gave it was
 * thrown back up and over the bonnet. 0.1 sent the fewest cars over in the probe's dips, humps and
 * ditches (at 0 a van's mirrored starts rolled 0.47 apart in a ditch; from 0.2 more went over in them).
 */
const BOUNCE = { e: 0.1, from: 1 } as const;

/**
 * The softness of the body's contact with the ground (ADR-0120 D5, G-1235): Box2D v3's soft step
 * (Catto, "Soft Constraints", GDC 2011; `b2MakeSoft`), a spring `hertz` damped `zeta` over a substep
 * `h`. A rigid lone corner of a bumper or a sill, its mirror a centimetre over the ground, stopped dead
 * in one substep and rolled the car 1-2 rad/s onto its side in a dip; soft, its impulse spreads over
 * a few substeps while the mirror comes down too. Box2D's own (30 Hz, damped 10) is all but rigid and
 * slow to push out: more cars over in the probe's dips and ditches than rigid. From the probe: at 24 Hz
 * cars roll in the dips again, under 10 Hz a car's floor drives into a ridge narrower than it, and
 * damped critically or more it pushes out so slowly that bumpers stay in a ditch's far bank and cars
 * go over their bonnets (ditches 70 at 5 Hz). `PUSH` (m/s) the fastest the ground pushes a point
 * out (`contactPushMaxVelocity`). Arithmetic alone, no state kept: nothing new in a save.
 */
const SOFT = { hertz: 12, zeta: 0.5 } as const;
const PUSH = 3;
/**
 * A point coming into the ground slower than this (m/s) is stopped as by a rigid contact: Box2D
 * relaxes its soft contacts rigid after each substep, and without that a car lying on its roof kept
 * `(1 - massScale) / massScale` of gravity's speed of a substep, 0.1 m/s into the ground, and never
 * came to rest (`STILL` in `step.ts`, 0.05). Gravity's speed of a substep is 0.04 m/s.
 */
const REST = 0.05;

/** Box2D's `b2MakeSoft`: the share of a rigid impulse taken at once, and how fast a depth goes out (1/s). */
const soft = (h: number): { massScale: number; biasRate: number } => {
  const omega = 2 * Math.PI * SOFT.hertz;
  const a1 = 2 * SOFT.zeta + h * omega;
  const a2 = h * omega * a1;
  return { massScale: a2 / (1 + a2), biasRate: omega / a1 };
};

/**
 * The body's points (one, or two mirrored across it, G-1227) taken out of the ground at once over a
 * substep `h`, softly (`SOFT`): the body moved and turned as by pseudo-impulses moving them out along
 * `n` at `biasRate` of their depth, `PUSH` at most (Catto's position solver and Bullet's split impulse,
 * no speed gained), then impulses there taking `massScale` of their speeds into `n` out (all of it
 * under `REST`), the two solved together (`block`), and a fast pair bouncing (`BOUNCE`) on top as
 * Box2D's restitution after its soft solve. Taken one after the other, the first took it all and
 * rolled the body over a ground alike under both. Returns the impulses (N·s), 0 at a point moving out.
 */
export const pushOut = (car: CarState, spec: VehicleSpec, cs: readonly Contact[], h: number): number[] => {
  const body = answer(car, spec);
  const { massScale, biasRate } = soft(h);
  const rs = cs.map((c) => c.r);
  const ns = cs.map((c) => c.n);
  const out = solve(body, rs, ns, cs.map((c) => Math.min(biasRate * c.depth, PUSH) * h));
  body.move(
    cs.reduce((j, c, i) => add(j, scale(c.n, out[i]!)), v3(0, 0, 0)),
    cs.reduce((l, c, i) => add(l, cross(c.r, scale(c.n, out[i]!))), v3(0, 0, 0)),
  );
  const into = cs.map((c) => -dot(add(car.vel, cross(car.ang, c.r)), c.n));
  const soften = (v: number): number => Math.max(Math.min(v, REST), massScale * v) + (cs.length === 2 && v > BOUNCE.from ? BOUNCE.e * v : 0);
  const jn = solve(body, rs, ns, into.map(soften));
  cs.forEach((c, i) => body.push(c.r, scale(c.n, jn[i]!)));
  return jn;
};
