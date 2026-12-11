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
  return {
    // How far the point moves along `dir` for a unit impulse there along it.
    give: (r: V3, dir: V3): number => 1 / spec.mass + dot(dir, cross(inv(cross(r, dir)), r)),
    push: (r: V3, j: V3): void => {
      car.vel = add(car.vel, scale(j, 1 / spec.mass));
      car.ang = add(car.ang, inv(cross(r, j)));
    },
    shift: (r: V3, n: V3, out: number): void => {
      car.pos = add(car.pos, scale(n, out / spec.mass));
      car.q = integrate(car.q, inv(cross(r, scale(n, out))), 1);
    },
  };
};

/**
 * The body's point at `r` (from its centre of mass) taken `depth` out along `n`: the body moved and
 * turned as by a pseudo-impulse (Catto's position solver, no speed gained), then an impulse there taking
 * out its speed into `n` (no bounce). Returns that impulse (N·s), 0 with the point moving out.
 */
export const pushOut = (car: CarState, spec: VehicleSpec, r: V3, n: V3, depth: number): number => {
  const body = answer(car, spec);
  body.shift(r, n, depth / body.give(r, n));
  const into = dot(add(car.vel, cross(car.ang, r)), n);
  if (into >= 0) return 0;
  const jn = -into / body.give(r, n);
  body.push(r, scale(n, jn));
  return jn;
};
