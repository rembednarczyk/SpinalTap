import { applyDamage } from "@seki/core";
import type { World } from "miniplex";
import type { Entity } from "../world/components";
import { bodyHeightOf } from "../world/hitboxes";
import { type GroundField, groundOf } from "../world/ground";
import { ladderTopAt } from "../world/ladder-top";
import { type Collider, circleTouches, closestXZ, collidersOf, colliderTop, overCollider, pushCircleOut, rayCollider } from "../world/solids";
import type { SimContext, System } from "../world/context";
import { inCreationOrder } from "../world/ordering";
import { collidersAt, solidIndexOf } from "../world/solid-index";
import { worldTimeScale } from "./ability-system";
import { NOISE_LANDING, hearNoise } from "./ai/ganger-hearing";
import { offTheBank, ontoDeckSide } from "./bank";
import { SNAP_DOWN, STEP_HEIGHT } from "./step";

const ITERATIONS = 2;
/** How far around a mover's step its colliders are gathered, beyond its radius, metres. */
const REACH_MARGIN = 3;

export { SNAP_DOWN, STEP_HEIGHT } from "./step";
export const GRAVITY = 20;
/** How far past an edge the centre may hang before the character drops. */
const EDGE_MARGIN = 0.05;

/** Falls from up to this height (feet, from the highest point) do no harm (ADR-0021). */
export const FALL_SAFE_HEIGHT = 4;
/** Damage per metre of fall above FALL_SAFE_HEIGHT. */
export const FALL_DAMAGE_PER_METRE = 10;
/** Landings from this high are hard: a short slow walk, and a heavier sound. */
export const HARD_LANDING_HEIGHT = 2.5;
/** Seconds of slow walk after a hard landing, and after one that hurt. */
export const HARD_LANDING_SLOW = 0.35;
export const HURT_LANDING_SLOW = 0.6;

const near = { x: 0, z: 0 };

/**
 * Does the collider stop a character whose feet are at `feet` (ADR-0020)? Ledges low enough are
 * stepped onto; a top with no foothold (a railing over a drop, G-372) stops her up to its top.
 */
const blocks = (solids: readonly Collider[], field: GroundField, c: Collider, x: number, z: number, radius: number, feet: number, height: number): boolean => {
  if (c.box.min.y >= feet + height) return false;
  if (!circleTouches(c, x, z, radius, near)) return false;
  const top = colliderTop(c, near.x, near.z);
  return top > feet + STEP_HEIGHT || (top > feet && !foothold(solids, field, c, near.x, near.z, top));
};

/**
 * Height of the floor under a point for feet at `feet`: the ground (the street plane, or the
 * terrain of the chunk, ADR-0043, or a bridge's deck within a step up, G-062) or the highest top
 * within a step up.
 */
export const groundAt = (solids: readonly Collider[], field: GroundField, x: number, z: number, feet: number): number => {
  let ground = field.heightAt(x, z, feet + STEP_HEIGHT);
  for (const c of collidersAt(solids, x, z, EDGE_MARGIN)) {
    if (!overCollider(c, x, z, EDGE_MARGIN)) continue;
    const top = colliderTop(c, x, z);
    if (top > ground && top <= feet + STEP_HEIGHT && foothold(solids, field, c, x, z, top)) ground = top;
  }
  return ground;
};

/**
 * A top narrower than this holds no foot on its own (G-372): a railing (0.2 m), a lift's gate,
 * a thin wall (0.4 m). A pull-up ends half a metre in, so it reaches nothing narrower head-on.
 */
const FOOTHOLD_WIDTH = 0.45;
/** How far past a thin top's side its neighbour is felt for: beyond the margin a centre may hang over. */
const FOOTHOLD_SIDE = 2 * EDGE_MARGIN;
const footAt = { x: 0, z: 0 };
/** Tops this close are one floor. */
const LEVEL = 0.01;
/** How many thin slivers of one floor in a row a foothold is felt through. */
const LEVEL_HOPS = 3;
/**
 * What holds a body on a top: one `width` wide on its own, a thinner one a floor beside it within `step` under its top up
 * to `up` over it; with `pairs` a thin top beside it as wide as `width` with it (a body lying across both).
 */
export interface Hold {
  readonly width: number;
  readonly step: number;
  readonly up: number;
  readonly pairs: boolean;
}
/** A walker's foot: a step up or down to the floor beside, or a wall to lean on (a cornice against its house); it stands on one top. */
const FOOT: Hold = { width: FOOTHOLD_WIDTH, step: STEP_HEIGHT, up: Infinity, pairs: false };

/** The narrowest way across a footprint: its width and the direction, with the extent along it. */
interface Across {
  readonly width: number;
  readonly nx: number;
  readonly nz: number;
  readonly lo: number;
  readonly hi: number;
}
const acrossPrism = new WeakMap<NonNullable<Collider["prism"]>, Across>();

/** A convex footprint is narrowest square to one of its edges. */
const across = (c: Collider): Across => {
  const b = c.box;
  if (!c.prism) {
    const alongZ = b.max.z - b.min.z < b.max.x - b.min.x;
    return alongZ ? { width: b.max.z - b.min.z, nx: 0, nz: 1, lo: b.min.z, hi: b.max.z } : { width: b.max.x - b.min.x, nx: 1, nz: 0, lo: b.min.x, hi: b.max.x };
  }
  const known = acrossPrism.get(c.prism);
  if (known) return known;
  let best: Across = { width: Infinity, nx: 1, nz: 0, lo: 0, hi: 0 };
  for (const n of c.prism.normals) {
    let [lo, hi] = [Infinity, -Infinity];
    for (const p of c.prism.points) [lo, hi] = [Math.min(lo, n.x * p.x + n.z * p.z), Math.max(hi, n.x * p.x + n.z * p.z)];
    if (hi - lo < best.width) best = { width: hi - lo, nx: n.x, nz: n.z, lo, hi };
  }
  acrossPrism.set(c.prism, best);
  return best;
};

/**
 * Is there floor within a step of `top` at a point beside the thin top `self`, or a wall rising
 * through that height? Another thin top only with a foothold of its own: level with it (the next
 * sliver of a roof, LEVEL_HOPS of them at most) or lower (the next step down a flight, the
 * heights only fall). Railings, a gate and a thin wall meeting at a corner, of one height or
 * not, hold no foot together: the one met has a drop on both sides of it there too.
 */
const supported = (solids: readonly Collider[], field: GroundField, self: Collider, x: number, z: number, top: number, hold: Hold, hops: number, width: number): boolean => {
  const ground = field.heightAt(x, z, top + hold.step);
  if (ground >= top - hold.step && ground <= top + hold.up) return true;
  // Down a flight the point leaves the body's rectangle: the solids' every part there (20.11).
  for (const c of collidersAt(solids, x, z, EDGE_MARGIN)) {
    if (c === self || c.soft || c.box.min.y > top + hold.step || !overCollider(c, x, z, EDGE_MARGIN)) continue;
    const t = colliderTop(c, x, z);
    if (t < top - hold.step || t > top + hold.up) continue;
    const w = across(c).width;
    if (w >= hold.width || (hold.pairs && width + w >= hold.width)) return true;
    const level = Math.abs(t - top) < LEVEL;
    if ((level ? hops > 0 : t < top) && foothold(solids, field, c, x, z, t, hold, level ? hops - 1 : hops)) return true;
  }
  return false;
};

/**
 * Can a body stand on the top of `c` at (x, z) (G-372)? Any top FOOTHOLD_WIDTH wide; a thinner
 * one only with floor or a wall about its height on one side of it (a sliver of a roof between
 * the others, a cornice against its house), not a railing or a gate with a drop on both sides.
 * `hold` the body's: a walker's foot by default, a lying body's for a throw (G-1215).
 */
export const foothold = (solids: readonly Collider[], field: GroundField, c: Collider, x: number, z: number, top: number, hold = FOOT, hops = LEVEL_HOPS): boolean => {
  // A shrub's leaves hold no foot however wide (G-1060).
  if (c.soft) return false;
  const a = across(c);
  if (a.width >= hold.width) return true;
  const q = closestXZ(c, x, z, footAt);
  const [qx, qz] = [q.x, q.z];
  const d = a.nx * qx + a.nz * qz;
  const [out, back] = [a.hi - d + FOOTHOLD_SIDE, d - a.lo + FOOTHOLD_SIDE];
  return supported(solids, field, c, qx + a.nx * out, qz + a.nz * out, top, hold, hops, a.width) || supported(solids, field, c, qx - a.nx * back, qz - a.nz * back, top, hold, hops, a.width);
};

/** Lowest underside above a head at `head` over the point, or Infinity: a jump stops there. */
const ceilingAt = (solids: readonly Collider[], x: number, z: number, head: number): number => {
  let ceiling = Infinity;
  for (const c of collidersAt(solids, x, z, 0)) {
    if (c.box.min.y >= head - 1e-6 && c.box.min.y < ceiling && overCollider(c, x, z)) ceiling = c.box.min.y;
  }
  return ceiling;
};

/**
 * Is there room over the feet to stand up: no solid's underside between a step over them and a
 * standing body's height, over its footprint? Under a ceiling lower than that (W-3's culvert, ADR-0082) there is not,
 * and the player stays crouched though the key is let go.
 */
export const roomToStand = (world: World<Entity>, e: Entity): boolean => {
  if (!e.body) return true;
  const { x, y, z } = e.position;
  const r = e.body.radius;
  for (const c of solidIndexOf(world).collidersNear(x - r, z - r, x + r, z + r)) {
    if (c.box.min.y > y + STEP_HEIGHT && c.box.min.y < y + e.body.height && circleTouches(c, x, z, r, near)) return false;
  }
  return true;
};

/** Ledges the hands catch in the air: their top from a step above the feet up to this (ADR-0021 addendum). */
export const MANTLE_REACH = 1.3;
/** Seconds of a pull-up: the first part lifts, the rest steps onto the ledge. */
export const MANTLE_TIME = 0.5;
const MANTLE_LIFT = 0.65;
/** How far onto the ledge the pull-up ends, beyond the body's radius. */
const MANTLE_INSET = 0.12;

/**
 * A ledge in front of an airborne player moving into it (ADR-0021 addendum): a solid that
 * blocks at `to`, whose top is a step to MANTLE_REACH above the feet, with room to stand on it.
 * Returns where the pull-up ends, or null.
 */
const ledgeAhead = (solids: readonly Collider[], field: GroundField, e: Entity & { body: NonNullable<Entity["body"]> }, x: number, z: number, vx: number, vz: number): Entity["position"] | null => {
  const speed = Math.hypot(vx, vz);
  if (speed < 0.5) return null;
  const feet = e.position.y;
  const [dx, dz] = [vx / speed, vz / speed];
  for (const s of solids) {
    if (!blocks(solids, field, s, x, z, e.body.radius, feet, e.body.height)) continue;
    // A point just over the edge, past the body's radius, in the direction of travel.
    const reach = e.body.radius + MANTLE_INSET;
    let tx = e.position.x + dx * (reach + e.body.radius);
    let tz = e.position.z + dz * (reach + e.body.radius);
    // Run at a slant into a corner, it lands in or past the wall beside the ledge (G-1079): the hands
    // catch the edge across from her instead, on her side of that wall.
    if (sideInTheWay(solids, field, e, s, tx, tz, dx, dz)) [tx, tz] = [edge.x + edgeIn.x * reach, edge.z + edgeIn.z * reach];
    if (!overCollider(s, tx, tz)) continue;
    const top = colliderTop(s, tx, tz);
    if (top - feet <= STEP_HEIGHT || top - feet > MANTLE_REACH) continue;
    // Room for her body on the ledge, reached past nothing standing on it (G-1076): a wall by its
    // edge, a pavilion on its base, a slot narrower than she is between two walls, a gap in a fence
    // on its edge narrower than she is (G-1080).
    const at = roomOnLedge(solids, field, e, tx, tz, top);
    if (!at || groundAt(solids, field, at.x, at.z, top) !== top || ceilingAt(solids, at.x, at.z, top) < top + e.body.height) continue;
    if (bodyCrosses(solids, field, e, s, at.x, at.z, top)) continue;
    return { x: at.x, y: top, z: at.z };
  }
  return null;
};

/** The point of a ledge's edge across from her and the way onto the ledge there: set by sideInTheWay. */
const edge = { x: 0, z: 0 };
const edgeIn = { x: 0, z: 0 };

/**
 * Is the pull-up's point (x, z), reached moving along (dx, dz) into the ledge `s`, in or past another
 * solid that stops a body standing on the ledge: a wall beside it, at a corner (G-1079)? If so, sets
 * `edge` and `edgeIn` to where the hands catch instead, as a ledge grab snaps to the edge's nearest
 * point and turns square to it (the mantle check of Unreal's Advanced Locomotion System traces down
 * along the wall's normal, not along the run).
 */
const sideInTheWay = (solids: readonly Collider[], field: GroundField, e: Body, s: Collider, x: number, z: number, dx: number, dz: number): boolean => {
  closestXZ(s, e.position.x, e.position.z, edge);
  const [nx, nz] = [edge.x - e.position.x, edge.z - e.position.z];
  const d = Math.hypot(nx, nz);
  // Her centre over the ledge, or moving off its edge rather than into it: no edge to catch across.
  if (d < 1e-6 || nx * dx + nz * dz <= 0) return false;
  [edgeIn.x, edgeIn.z] = [nx / d, nz / d];
  return crossesSolid(solids, field, e, e.position.x, e.position.z, x, z, colliderTop(s, edge.x, edge.z));
};

/** How far a settled footprint may still overlap a solid, metres: the push-out's rounding. */
const FIT_SLACK = 1e-3;

/**
 * Where her body fits with its feet at `feet` near (x, z): off the sides of what stops her there, as
 * the push-out would after the pull-up; null when the centre is in such a solid or the body still
 * does not fit (squeezed between solids).
 */
const roomOnLedge = (solids: readonly Collider[], field: GroundField, e: Entity & { body: NonNullable<Entity["body"]> }, x: number, z: number, feet: number): { x: number; z: number } | null => {
  const { radius, height } = e.body;
  for (let i = 0; i < ITERATIONS; i++) {
    for (const s of solids) {
      if (!blocks(solids, field, s, x, z, radius, feet, height)) continue;
      if (overCollider(s, x, z)) return null;
      ({ x, z } = pushCircleOut(s, x, z, radius));
    }
  }
  return solids.some((s) => blocks(solids, field, s, x, z, radius - FIT_SLACK, feet, height)) ? null : { x, z };
};

/** Spacing of her footprints along a pull-up's way, metres: they miss the swept body's sides by under 4 mm. */
const SWEEP_STEP = 0.1;
/** How far her swept body may graze a solid, metres: a centimetre is a touch, not a way through. */
const SWEEP_SLACK = 0.01;

/**
 * Does her body, feet at `feet`, pass through a solid that stops it on the pull-up's way from where
 * she is to (x, z) onto the ledge `ledge` (G-1080)? Her footprint swept along the way (continuous
 * collision detection with a swept circle, sampled closer than its width), not only her centre's
 * line (G-485): the centre slips through a gap in a fence on the ledge's edge narrower than she is,
 * and her body went into the fence on both sides. The ledge itself is her floor there, and so is a
 * top within LEVEL of her feet (the next piece of a sloping kerb). A solid she already overlaps (the
 * push-out in an inner corner leaves her short of her radius) stops only a way deeper into it, as a
 * sweep starting in penetration lets the body out (Unreal's sweeps, PhysX's initial overlap).
 */
const bodyCrosses = (solids: readonly Collider[], field: GroundField, e: Body, ledge: Collider, x: number, z: number, feet: number): boolean => {
  const { x: fx, z: fz } = e.position;
  const radius = e.body.radius - SWEEP_SLACK;
  const height = bodyHeightOf(e);
  const floor = feet + LEVEL;
  const n = Math.max(1, Math.ceil(Math.hypot(x - fx, z - fz) / SWEEP_STEP));
  const [minX, maxX, minZ, maxZ] = [Math.min(fx, x) - radius, Math.max(fx, x) + radius, Math.min(fz, z) - radius, Math.max(fz, z) + radius];
  for (const s of solids) {
    if (s === ledge || s.box.max.x < minX || s.box.min.x > maxX || s.box.max.z < minZ || s.box.min.z > maxZ) continue;
    let r = radius;
    if (blocks(solids, field, s, fx, fz, r, floor, height)) {
      r = Math.hypot(fx - near.x, fz - near.z) - SWEEP_SLACK;
      if (r <= 0) return true;
    }
    for (let i = 1; i <= n; i++) if (blocks(solids, field, s, fx + ((x - fx) * i) / n, fz + ((z - fz) * i) / n, r, floor, height)) return true;
  }
  return false;
};

const ease = (v: number) => v * v * (3 - 2 * v);

/** Shares of the rise and of the way across a pull-up has done: a ledge's lifts, then steps over; a ladder's top goes as its clip (ADR-0127). */
const mantleShares = (m: NonNullable<Entity["mantle"]>): { readonly up: number; readonly across: number } => {
  if (m.ladderTop) return ladderTopAt(m.t);
  const f = m.t / m.duration;
  return { up: ease(Math.min(1, f / MANTLE_LIFT)), across: ease(Math.max(0, (f - MANTLE_LIFT) / (1 - MANTLE_LIFT))) };
};

/** Moves a pull-up on; at its end the character stands on the ledge. */
const stepMantle = (m: NonNullable<Entity["mantle"]>, e: Entity, dt: number): void => {
  m.t = Math.min(m.duration, m.t + dt);
  const { up, across } = mantleShares(m);
  e.position = {
    x: m.from.x + (m.to.x - m.from.x) * across,
    y: m.from.y + (m.to.y - m.from.y) * up,
    z: m.from.z + (m.to.z - m.from.z) * across,
  };
  if (m.t >= m.duration) delete e.mantle;
};

/** Bounds of neighbouring districts may leave a seam this wide between them (ADR-0024). */
const SEAM = 0.5;

/**
 * A move from inside a district to a point outside every district (ADR-0021 addendum). The
 * seam towards a neighbouring district is not outside: it is crossed on the way there.
 */
const leavesWorld = (ctx: SimContext, from: Entity["position"], to: Entity["position"]): boolean => {
  const here = ctx.streamer.chunkIdAt(from);
  return here !== "" && ctx.streamer.chunkIdAt(to) === "" && !ctx.streamer.nearOtherChunk(to, SEAM, here);
};

/** Fall damage for a drop of `drop` metres (ADR-0021): none up to FALL_SAFE_HEIGHT, then linear. */
export const fallDamage = (drop: number): number => (drop > FALL_SAFE_HEIGHT ? Math.round((drop - FALL_SAFE_HEIGHT) * FALL_DAMAGE_PER_METRE) : 0);

/**
 * Back on the ground at `ground` after time in the air (ADR-0021). A long drop hurts through
 * the usual damage path (`DamageDealt`, zone "leg", the faller as its own source) and slows
 * the next steps.
 */
const land = (ctx: SimContext, e: Entity, ground: number): void => {
  const drop = Math.max(0, (e.airPeak ?? ground) - ground);
  delete e.airPeak;
  const hard = drop >= HARD_LANDING_HEIGHT;
  const damage = e.health ? fallDamage(drop) : 0;
  const at = { x: e.position.x, y: ground, z: e.position.z };
  if (hard) e.landing = damage > 0 ? HURT_LANDING_SLOW : HARD_LANDING_SLOW;
  if (damage > 0 && e.health) {
    e.health = applyDamage(e.health, damage);
    // Nobody pushed: a fatal fall is not held against the player (death system).
    e.lastHitBy = e.id;
    e.lastHitStyle = undefined;
    e.lastHitCause = "fall";
    ctx.bus.emit("DamageDealt", { sourceId: e.id, targetId: e.id, amount: damage, critical: false, zone: "leg", at });
  }
  ctx.bus.emit("Landed", { entityId: e.id, drop, hard, damage, at });
  // The player's landing is heard around (ADR-0069), from a jump or a drop past a step down.
  if (e.player && drop > SNAP_DOWN) hearNoise(ctx, at, NOISE_LANDING);
};

type Body = Entity & { body: NonNullable<Entity["body"]> };
type Mover = Body & { velocity: NonNullable<Entity["velocity"]> };

/** Where the colliders handed to a mover are complete: a footprint centred outside it may touch others. */
interface Reach {
  readonly minX: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxZ: number;
}

const within = (r: Reach | null, x: number, z: number): boolean => !r || (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);

/** A push-out that left the reach of its colliders: done again with every solid. */
const FAR = { x: NaN, z: NaN } as const;

const ray = { x: 0, y: 0, z: 0 };
const rayDir = { x: 0, y: 0, z: 0 };

/**
 * Does the centre's way from (fx, fz) to (x, z) cross the footprint of a solid that stops her
 * there (G-485)? Felt just above the solid's bottom, so a sloped top is above the ray throughout.
 */
const crossesSolid = (solids: readonly Collider[], field: GroundField, e: Entity, fx: number, fz: number, x: number, z: number, feet: number): boolean => {
  const len = Math.hypot(x - fx, z - fz);
  if (len < 1e-9) return false;
  [rayDir.x, rayDir.z] = [(x - fx) / len, (z - fz) / len];
  for (const s of solids) {
    [ray.x, ray.y, ray.z] = [fx, s.box.min.y + Math.min(0.01, (s.box.max.y - s.box.min.y) / 2), fz];
    const t = rayCollider(ray, rayDir, s, len);
    if (t !== null && blocks(solids, field, s, fx + rayDir.x * t, fz + rayDir.z * t, 1e-3, feet, bodyHeightOf(e))) return true;
  }
  return false;
};

/**
 * Pushes a footprint at (x, z) out of the bodies it overlaps and the solids it bumps into.
 * Solids come last and a body never pushes the centre across one (G-485): bodies give, walls
 * do not, so a body lying by a wall cannot press her into it or through a thin one.
 * Returns FAR when a push carried it out of `reach` (the colliders near the mover).
 */
const pushOut = (solids: readonly Collider[], field: GroundField, bodies: readonly Body[], e: Mover, x: number, z: number, feet: number, reach: Reach | null): { x: number; z: number } => {
  for (let i = 0; i < ITERATIONS; i++) {
    for (const other of bodies) {
      if (other === e || Math.abs(other.position.y - feet) >= e.body.height) continue;
      const dx = x - other.position.x;
      const dz = z - other.position.z;
      const min = e.body.radius + other.body.radius;
      const d = Math.hypot(dx, dz);
      if (d < min && d > 1e-6) {
        const px = other.position.x + (dx / d) * min;
        const pz = other.position.z + (dz / d) * min;
        if (!within(reach, px, pz)) return FAR;
        if (!crossesSolid(solids, field, e, x, z, px, pz, feet)) [x, z] = [px, pz];
      }
    }
    // Crouched, the body is lower (ADR-0069): it passes under what a standing one bumps into (ADR-0082's culvert).
    const height = bodyHeightOf(e);
    for (const s of solids) {
      if (!blocks(solids, field, s, x, z, e.body.radius, feet, height)) continue;
      // Sunk onto a top with no foothold (G-372): off it the side she came from, not past its middle.
      const back = colliderTop(s, near.x, near.z) <= feet + STEP_HEIGHT && overCollider(s, x, z);
      ({ x, z } = pushCircleOut(s, back ? e.position.x : x, back ? e.position.z : z, e.body.radius));
      if (!within(reach, x, z)) return FAR;
    }
  }
  return { x, z };
};

/**
 * The horizontal part of a step: velocity, then push-out. Returns where the feet end up, or
 * null when the player caught a ledge in the air and starts a pull-up instead.
 */
const moveAcross = (
  ctx: SimContext,
  e: Mover,
  solids: readonly Collider[],
  field: GroundField,
  bodies: readonly Body[],
  dt: number,
  reach: Reach | null,
): { x: number; z: number } | null => {
  const feet = e.position.y;
  let x = e.position.x;
  let z = e.position.z;
  if (e.velocity.x !== 0 || e.velocity.z !== 0) {
    x += e.velocity.x * dt;
    z += e.velocity.z * dt;
    if (field.hasTerrain) ({ x, z } = offTheBank(field, e.position, x, z, feet));
    // In the air, pressing into a ledge within reach: pull up onto it instead of sliding down.
    // Not with a body on her shoulder (ADR-0065): both hands are full.
    if (e.player && e.fall !== undefined && ctx.session.carrying === null) {
      const to = ledgeAhead(solids, field, e, x, z, e.velocity.x, e.velocity.z);
      if (to && !leavesWorld(ctx, e.position, to)) {
        e.mantle = { from: e.position, to, duration: MANTLE_TIME, t: 0 };
        delete e.fall;
        delete e.airPeak;
        ctx.bus.emit("Mantled", { entityId: e.id, at: to });
        return null;
      }
    }
    const [bx, bz] = [x, z];
    ({ x, z } = pushOut(solids, field, bodies, e, x, z, feet, reach));
    if (Number.isNaN(x)) return FAR;
    // Pushed out of a solid onto a bridge's deck more than a step up, past its side (G-903): she stays.
    if (field.hasTerrain && (x !== bx || z !== bz) && ontoDeckSide(field, e.position, x, z, feet)) [x, z] = [e.position.x, e.position.z];
  }
  // The edge of the world is a wall: a jump over a parapet or an outer wall never lands
  // outside every district (the street plane y = 0 runs on beyond them).
  if (e.player && leavesWorld(ctx, e.position, { x, y: feet, z })) {
    x = e.position.x;
    z = e.position.z;
  }
  return { x, z };
};

/**
 * The vertical part of a step at (x, z): on the floor (stepping up, following stairs down),
 * or in the air (falling, or flying a jump up to a ceiling). Returns the new height of the feet.
 */
const moveVertically = (ctx: SimContext, e: Mover, solids: readonly Collider[], field: GroundField, x: number, z: number, dt: number): number => {
  const feet = e.position.y;
  const ground = groundAt(solids, field, x, z, feet);
  const rising = (e.fall ?? 0) > 0;
  if (!rising && (ground >= feet || (e.fall === undefined && feet - ground <= SNAP_DOWN))) {
    if (e.fall !== undefined) land(ctx, e, ground);
    delete e.fall;
    return ground;
  }
  let vy = (e.fall ?? 0) - GRAVITY * dt;
  let next = feet + vy * dt;
  if (vy > 0) {
    // Head against an underside: the jump stops rising there.
    const height = bodyHeightOf(e);
    const ceiling = Math.min(ceilingAt(solids, x, z, feet + height), field.ceilingAt(x, z, feet + height));
    if (next + height > ceiling) {
      next = Math.max(feet, ceiling - height);
      vy = 0;
    }
  }
  const y = Math.max(ground, next);
  // Leaving the ground without a jump: the fall is measured from here.
  e.airPeak = e.fall === undefined ? Math.max(feet, y) : Math.max(e.airPeak ?? feet, y);
  if (y === ground) {
    land(ctx, e, ground);
    delete e.fall;
  } else e.fall = vy;
  return y;
};

/**
 * Integrates velocity, resolves character footprints against geometry and other bodies, then
 * puts the feet on the floor: stepping up ledges, following stairs down, falling off edges and
 * flying a jump (ADR-0021). Characters on a ladder are moved by the ladder system instead.
 */
export const movementSystem: System = {
  name: "movement",
  run(ctx) {
    const { world } = ctx;
    const enemyDt = ctx.dt * worldTimeScale(ctx);
    // Creation order, not world order: chunks streamed back in are appended to the world, and
    // push-out against overlapping boxes depends on the order they are visited. Each mover gets
    // the colliders near it from the index (ADR-0043), in that order; a push that carries it
    // beyond them is done again against every solid, so the outcome is the full scan's.
    const index = solidIndexOf(world);
    let all: Collider[] | null = null;
    const everything = (): Collider[] => (all ??= collidersOf(inCreationOrder(world.with("solid"))));
    const field = groundOf(world);
    // Background passers-by (ADR-0040) give way to everyone and push nobody: they never change the saved state.
    const bodies = inCreationOrder(world.with("body")).filter((b) => !b.passerby);
    for (const e of inCreationOrder(world.with("velocity", "body"))) {
      if (e.climb) continue;
      // At the wheel (ADR-0097) the vehicle system seats her.
      if (e.player && ctx.session.driving !== null) continue;
      const dt = e.player ? ctx.dt : enemyDt;
      if (e.mantle) {
        stepMantle(e.mantle, e, dt);
        continue;
      }
      const m = e.body.radius + REACH_MARGIN;
      const tx = e.position.x + e.velocity.x * dt;
      const tz = e.position.z + e.velocity.z * dt;
      const q = { minX: Math.min(e.position.x, tx) - m, minZ: Math.min(e.position.z, tz) - m, maxX: Math.max(e.position.x, tx) + m, maxZ: Math.max(e.position.z, tz) + m };
      let solids: readonly Collider[] = index.collidersNear(q.minX, q.minZ, q.maxX, q.maxZ);
      const inset = e.body.radius + 0.1;
      let across = moveAcross(ctx, e, solids, field, bodies, dt, { minX: q.minX + inset, minZ: q.minZ + inset, maxX: q.maxX - inset, maxZ: q.maxZ - inset });
      if (across === FAR) {
        solids = everything();
        across = moveAcross(ctx, e, solids, field, bodies, dt, null);
      }
      if (!across) continue;
      const { x, z } = across;
      const y = moveVertically(ctx, e, solids, field, x, z, dt);
      if (x !== e.position.x || y !== e.position.y || z !== e.position.z) e.position = { x, y, z };
    }
  },
};
