import type { VehicleSpec } from "@seki/core";
import { DRIVE_OVER, inertia, restHeight } from "./body";
import { type V3, add, cross, dot, integrate, length, normalize, scale, sub, toBody, toWorld, v3 } from "./frame";
import type { CarState } from "./state";
import type { CarGround } from "./suspension";

/*
 * The body against the ground (G-1158). The wheels' rays (`suspension.ts`) carry the car up what they
 * reach; a bank steeper than that (W-3's basin's, 1.7 m over 1.5 m) rose past the front mounts, the
 * rays saw no ground, and the body drove into the terrain and fell under the map. The pattern: the
 * raycast vehicle (Bullet's `btRaycastVehicle`), whose chassis is a rigid body meeting the ground by
 * its own collision shape; the contacts solved by sequential impulses and pushed out of the ground as
 * Box2D's position solver does (Catto, "Iterative Dynamics with Temporal Coherence", GDC 2005;
 * nonlinear Gauss-Seidel), the push shared between moving and turning the body as an impulse is.
 * Unlike Bullet's chassis, the shape is a few points of the box against the height field each substep
 * (a box's vertices against a height field, as ODE's), and they lie `DRIVE_OVER` over the floor at
 * rest: what a car drives over (a kerb, a body on the road) is the wheels' (a character controller's
 * step offset), as against the solids (`collideSolids`); higher ground the body meets.
 */

/** Coulomb friction of the body sliding on the ground (a bumper on asphalt or turf; Bullet's default). */
const SCRAPE = 0.5;

/**
 * Ground more than this over a point is not ground the body meets but a wall's far side (the earth
 * round P-1 or a trench, its wall a solid, `collideSolids`): as for the wheels' rays (`groundHit`).
 */
const WALL = 0.5;

/** How far either side of a point its ground's slope is read (m), as `groundNormal`'s. */
const E = 0.25;

/** Of two one-sided slopes the gentler (minmod): on a slope both alike, at a step the side the point is on. */
const minmod = (a: number, b: number): number => (a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b);

/**
 * The ground's normal under a point (`h` its height there) from one-sided differences, the gentler of
 * each pair (G-1158 round 4). The central difference (`groundNormal`) straddles a step within `E` of
 * its edge and reads a 2 m step as a slope of 76°: the push out of the floor at its foot went sideways,
 * the point sank past `WALL` and the car fell through the lower floor.
 */
const contactNormal = (g: CarGround, x: number, z: number, h: number): V3 => {
  const dx = minmod(h - g.heightAt(x - E, z, h), g.heightAt(x + E, z, h) - h);
  const dz = minmod(h - g.heightAt(x, z - E, h), g.heightAt(x, z + E, h) - h);
  return normalize(v3(-dx, E, -dz));
};

/** How far beside a point under the ground the open air is sought (m), and in steps of how much: a step's face nearer than the ground over it is a wall to it. */
const FACE = { reach: 0.5, step: 0.05 } as const;

/** The eight level ways out through a step's face. */
const AROUND: readonly V3[] = Array.from({ length: 8 }, (_, k) => v3(Math.sin((k * Math.PI) / 4), 0, Math.cos((k * Math.PI) / 4)));

/**
 * The way a point under the ground (`h` over it) gets out, and how far along it (G-1158 round 5): the
 * ground's steps are solids to the body, a point pushed out the shorter way, as a box out of a box
 * (the separating axis's least overlap). Open air beside it nearer than the ground over it: it is in
 * a step's face, out sideways (a car rolling against a ledge's face no longer sinks into it, nor
 * through it under the lower floor). Else up onto the ground along its normal, while within `WALL`;
 * deeper with no face near it is a wall's far side, no ground of the body's.
 */
const wayOut = (g: CarGround, p: V3, h: number): { n: V3; depth: number } | null => {
  const under = h - p.y;
  const open = (n: V3, d: number): boolean => g.heightAt(p.x + n.x * d, p.z + n.z * d, p.y) <= p.y;
  for (let d: number = FACE.step; d <= Math.min(under, FACE.reach) + 1e-9; d += FACE.step) {
    // Each way open within this step, its distance narrowed down (a slanting way reaches the face
    // within the same step as the straight one): the nearest is the face's normal.
    let best: { n: V3; depth: number } | null = null;
    for (const n of AROUND) {
      if (!open(n, d)) continue;
      let [lo, hi] = [d - FACE.step, d];
      for (let k = 0; k < 6; k++) [lo, hi] = open(n, (lo + hi) / 2) ? [lo, (lo + hi) / 2] : [(lo + hi) / 2, hi];
      if (!best || hi < best.depth) best = { n, depth: hi };
    }
    if (best) return best;
  }
  if (under > WALL) return null;
  const n = contactNormal(g, p.x, p.z, h);
  return { n, depth: under * n.y };
};

/** Its up nearer the vertical than this (cos 45°): its roof cannot reach the ground, only its floor is asked. */
const UPRIGHT = 0.7;

/**
 * How far apart the body's points lie across it (m), at most (G-1195). Point samples against a height
 * field miss what of the ground rises between them, so a step's edge under a car rolling off it went
 * into its floor between its two sides' points (0.6 m deep), and the car hung on it with its middle in
 * the step. Between two points `s` apart the edge reaches in `s/2` at most (rolled 45°): at 0.3 m with
 * the floor's `DRIVE_OVER` it stays within the kerb a car drives over.
 */
const ACROSS = 0.3;

/**
 * The body's points that meet the ground (its frame): rows at its front, middle and back, each across
 * its width every `ACROSS` at most, on its floor `DRIVE_OVER` over the floor at rest, and on its roof,
 * which a car on its side or its roof lies on (round 2, the user's decision of 6.12: nothing of it goes
 * through the ground).
 */
const skidPoints = (spec: VehicleSpec, roof: boolean): V3[] => {
  const { x, z } = spec.half;
  const levels = roof ? [DRIVE_OVER - restHeight(spec), 2 * spec.half.y - spec.comHeight] : [DRIVE_OVER - restHeight(spec)];
  const n = Math.ceil((2 * x) / ACROSS);
  const across = Array.from({ length: n + 1 }, (_, i) => -x + (2 * x * i) / n);
  return levels.flatMap((y) => [z, 0, -z].flatMap((at) => across.map((ax) => v3(ax, y, at))));
};

/**
 * Each point of the body under the ground (seen from it, as a wheel's mount sees it): the body moved
 * and turned so the point is out on the ground's plane, then an impulse there taking out its speed
 * into the ground (no bounce) and, up to `SCRAPE` of that, its slide along it.
 */
export const groundContacts = (car: CarState, spec: VehicleSpec, g: CarGround): void => {
  const I = inertia(spec);
  const inv = (w: V3): V3 => {
    const b = toBody(car.q, w);
    return toWorld(car.q, v3(b.x / I.x, b.y / I.y, b.z / I.z));
  };
  for (const local of skidPoints(spec, toWorld(car.q, v3(0, 1, 0)).y < UPRIGHT)) {
    const r = toWorld(car.q, local);
    const p = add(car.pos, r);
    const h = g.heightAt(p.x, p.z, p.y);
    if (h <= p.y) continue;
    const way = wayOut(g, p, h);
    if (!way) continue;
    const { n } = way;
    // How far the point moves along `dir` for a unit impulse there along it.
    const give = (dir: V3): number => 1 / spec.mass + dot(dir, cross(inv(cross(r, dir)), r));
    // Out of the ground by its depth along the way out, as a pseudo-impulse.
    const out = way.depth / give(n);
    car.pos = add(car.pos, scale(n, out / spec.mass));
    car.q = integrate(car.q, inv(cross(r, scale(n, out))), 1);
    const push = (j: V3): void => {
      car.vel = add(car.vel, scale(j, 1 / spec.mass));
      car.ang = add(car.ang, inv(cross(r, j)));
    };
    const into = dot(add(car.vel, cross(car.ang, r)), n);
    if (into >= 0) continue;
    const jn = -into / give(n);
    push(scale(n, jn));
    const vp = add(car.vel, cross(car.ang, r));
    const slide = sub(vp, scale(n, dot(vp, n)));
    const s = length(slide);
    if (s < 1e-6) continue;
    const t = scale(slide, 1 / s);
    push(scale(t, -Math.min(s / give(t), SCRAPE * jn)));
  }
};
