import type { GroundPoint, Slope, Vec3 } from "@seki/core";
import { type Aabb, overFootprint, rayAabb, raySolid, resolveCircleAabb, topAt } from "./collision";
import type { Entity } from "./components";
import { type Prism, circleTouchesPrism, closestOnPrism, overPrism, rayPrism, resolveCirclePrism } from "./prism";

/**
 * One piece of geometry a body collides with (ADR-0043): a solid's box (with its sloped top,
 * ADR-0020), or one convex prism of a solid made of prisms. `box` is the broad phase either way.
 * The box paths are the code of before, step for step, so a world without prisms moves the same.
 */
export interface Collider {
  readonly box: Aabb;
  readonly slope: Slope | undefined;
  readonly prism: Prism | null;
  /** Its solid's top holds no foot (`Entity.noFoothold`, G-1060). */
  readonly soft?: true;
}

export type SolidEntity = Entity & { solid: Aabb };

/** The colliders of solids, in the solids' order (a prism solid gives its parts in their order). */
export const collidersOf = (solids: readonly SolidEntity[]): Collider[] => {
  const out: Collider[] = [];
  for (const s of solids) {
    const soft = s.noFoothold ? ({ soft: true } as const) : {};
    if (s.prisms) for (const p of s.prisms) out.push({ box: p.box, slope: undefined, prism: p, ...(p.soft ? { soft: true as const } : soft) });
    else out.push({ box: s.solid, slope: s.slope, prism: null, ...soft });
  }
  return out;
};

/** Point of the collider's footprint closest to (x, z), written into `out`. */
export const closestXZ = (c: Collider, x: number, z: number, out: { x: number; z: number }): { x: number; z: number } => {
  if (c.prism) return closestOnPrism(c.prism, x, z, out);
  out.x = Math.max(c.box.min.x, Math.min(x, c.box.max.x));
  out.z = Math.max(c.box.min.z, Math.min(z, c.box.max.z));
  return out;
};

/** Height of the top at a point of the footprint. */
export const colliderTop = (c: Collider, x: number, z: number): number => (c.prism ? c.prism.top : topAt(c.box, c.slope, x, z));

/** True when (x, z) is on the footprint, grown by `margin`. */
export const overCollider = (c: Collider, x: number, z: number, margin = 0): boolean =>
  overFootprint(c.box, x, z, margin) && (!c.prism || overPrism(c.prism, x, z, margin));

/** Does a circle touch the footprint? */
export const circleTouches = (c: Collider, x: number, z: number, radius: number, near: { x: number; z: number }): boolean => {
  const b = c.box;
  if (x < b.min.x - radius || x > b.max.x + radius || z < b.min.z - radius || z > b.max.z + radius) return false;
  if (c.prism) {
    if (!circleTouchesPrism(c.prism, x, z, radius)) return false;
    closestOnPrism(c.prism, x, z, near);
    return true;
  }
  closestXZ(c, x, z, near);
  const dx = x - near.x;
  const dz = z - near.z;
  return dx * dx + dz * dz < radius * radius;
};

/** Does an edge of the convex polygon `a` (either winding; a segment's one) part it from `b`? Touching parts them. */
const parted = (a: readonly GroundPoint[], b: readonly GroundPoint[]): boolean => {
  for (let i = 0; i < a.length; i++) {
    const p = a[i]!;
    const q = a[(i + 1) % a.length]!;
    const [nx, nz] = [q.z - p.z, p.x - q.x];
    let [aMin, aMax, bMin, bMax] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const v of a) [aMin, aMax] = [Math.min(aMin, nx * v.x + nz * v.z), Math.max(aMax, nx * v.x + nz * v.z)];
    for (const v of b) [bMin, bMax] = [Math.min(bMin, nx * v.x + nz * v.z), Math.max(bMax, nx * v.x + nz * v.z)];
    if (aMax <= bMin || bMax <= aMin) return true;
  }
  return false;
};

/**
 * Does the convex polygon `outline` (a box's footprint, or a segment) overlap the footprint (the
 * separating axis test, Ericson, "Real-Time Collision Detection", 4.4.1)? Touching does not.
 */
export const outlineOverlaps = (c: Collider, outline: readonly GroundPoint[]): boolean => {
  const b = c.box;
  const own = c.prism?.points ?? [
    { x: b.min.x, z: b.min.z },
    { x: b.max.x, z: b.min.z },
    { x: b.max.x, z: b.max.z },
    { x: b.min.x, z: b.max.z },
  ];
  return !parted(outline, own) && !parted(own, outline);
};

/** Pushes a circle out of the footprint. */
export const pushCircleOut = (c: Collider, x: number, z: number, radius: number): { x: number; z: number } =>
  c.prism ? resolveCirclePrism(x, z, radius, c.prism) : resolveCircleAabb(x, z, radius, c.box);

/** Distance along a ray to the collider, or null. */
export const rayCollider = (origin: Vec3, dir: Vec3, c: Collider, maxDist: number): number | null => {
  if (!c.prism) return raySolid(origin, dir, c.box, c.slope, maxDist);
  return rayPrism(origin, dir, c.prism, maxDist);
};

/** Distance along a ray to a solid entity (its box, or the nearest of its prisms behind the box test), or null. */
export const raySolidEntity = (origin: Vec3, dir: Vec3, e: SolidEntity, maxDist: number): number | null => {
  if (!e.prisms) return raySolid(origin, dir, e.solid, e.slope, maxDist);
  if (rayAabb(origin, dir, e.solid, maxDist) === null) return null;
  let best: number | null = null;
  for (const p of e.prisms) {
    const t = rayPrism(origin, dir, p, best ?? maxDist);
    if (t !== null && (best === null || t < best)) best = t;
  }
  return best;
};

/**
 * Does a ray hit a solid entity within `maxDist`: `raySolidEntity(...) !== null`, without looking
 * for the nearest of its prisms once one is hit (an early-out query: a sight line asks whether, not
 * where). The prisms before the first hit are asked as `raySolidEntity` asks them, so the same answer.
 */
export const raySolidEntityHits = (origin: Vec3, dir: Vec3, e: SolidEntity, maxDist: number): boolean => {
  if (!e.prisms) return raySolid(origin, dir, e.solid, e.slope, maxDist) !== null;
  if (rayAabb(origin, dir, e.solid, maxDist) === null) return false;
  for (const p of e.prisms) if (rayPrism(origin, dir, p, maxDist) !== null) return true;
  return false;
};
