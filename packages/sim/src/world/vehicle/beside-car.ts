import { type EntityId, type Vec3, bodySpec } from "@seki/core";
import { BODY_RADIUS } from "../../content/walker-size";
import type { Entity } from "../components";
import type { SimContext } from "../context";
import { STEP_HEIGHT } from "../../systems/step";
import type { Aabb } from "../collision";
import { BODY } from "../factory";
import { solidIndexOf } from "../solid-index";
import { closestXZ, collidersOf } from "../solids";
import { driveModeOf } from "./drive-mode";
import { approachPath, comesWithin, doorSpot, goesThrough, leastAlong } from "./door-approach";
import { type V3, attitude, toWorld, v3 } from "./frame";
import type { CarState } from "./state";
import { worldGround } from "./world-car";

/*
 * What stands round a car where she gets out of it, in or by it (ADR-0136 stage 1): the city's solids
 * (the parked cars among them), the street's vehicles and the cars with physics, each as how far a
 * point on the ground is from its footprint. That distance is convex along a straight way, so the
 * nearest a way comes to it is found by a search (`leastAlong`, `door-approach.ts`).
 */

export type P2 = { x: number; z: number };
/** How far a point is from the footprint of something standing there (m, 0 inside it); of a solid of the city's, with the box round it. */
export type Gap = ((p: P2) => number) & { box?: Aabb };

/** Is `p` at least `d` m off `g`: by the box round it where that is far enough, as of most of a street's walls (G-2344). */
export const offBy = (g: Gap, p: P2, d: number): boolean => {
  const b = g.box;
  if (b) {
    const [dx, dz] = [Math.max(0, b.min.x - p.x, p.x - b.max.x), Math.max(0, b.min.z - p.z, p.z - b.max.z)];
    if (dx * dx + dz * dz > d * d) return true;
  }
  return g(p) >= d;
};

/** Rounding let through where a body stands against something (m). */
const TOUCH = 1e-6;

/** The distance from a box of half-sizes (hx to its right, hz ahead) at `at`, heading `yaw`. */
export const carGap = (at: P2, yaw: number, hx: number, hz: number): Gap => {
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  return (p) => {
    const [dx, dz] = [p.x - at.x, p.z - at.z];
    return Math.hypot(Math.max(0, Math.abs(dx * tz - dz * tx) - hx), Math.max(0, Math.abs(dx * tx + dz * tz) - hz));
  };
};

/** The same as the push off a car has it (`traffic-push.ts`): its box is wider by a body's radius, square at its corners. */
export const pushGap = (at: P2, yaw: number, hx: number, hz: number): Gap => {
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  return (p) => {
    const [dx, dz] = [p.x - at.x, p.z - at.z];
    return Math.max(0, Math.abs(dx * tz - dz * tx) - hx, Math.abs(dx * tx + dz * tz) - hz);
  };
};

/** The floor under a car with physics: on repulsors not its model's origin, which sinks with an idle hover. */
export const floorOf = (car: Entity & { car: CarState }): number => driveModeOf(car.car).groundUnder(car.car);

/**
 * The solids within `reach` of `at` that a body on the floor `y` stands against: the city's (a building,
 * a wall, a post) and the parked cars, apart, as she may get out past a car but not past a wall.
 */
export const solidGaps = (ctx: SimContext, at: P2, reach: number, y: number): { readonly walls: Gap[]; readonly parked: Gap[] } => {
  const [walls, parked]: [Gap[], Gap[]] = [[], []];
  for (const e of solidIndexOf(ctx.world).near(at.x - reach, at.z - reach, at.x + reach, at.z + reach)) {
    for (const c of collidersOf([e])) {
      const b = c.box;
      if (b.max.y <= y + STEP_HEIGHT || b.min.y >= y + BODY.height) continue;
      if (b.max.x < at.x - reach || b.min.x > at.x + reach || b.max.z < at.z - reach || b.min.z > at.z + reach) continue;
      const near = { x: 0, z: 0 };
      const gap: Gap = (p) => {
        closestXZ(c, p.x, p.z, near);
        return Math.hypot(p.x - near.x, p.z - near.z);
      };
      gap.box = b;
      (e.parkedCar ? parked : walls).push(gap);
    }
  }
  return { walls, parked };
};

/** The street's vehicles and the cars with physics (hers left standing, Tessen's; G-1088) on the floor `y`, without `self`. */
export const carGaps = (ctx: SimContext, y: number, self: EntityId | null): Gap[] => {
  const out: Gap[] = [];
  for (const v of ctx.world.with("vehicle")) {
    if (v.id !== self && Math.abs(v.position.y - y) < BODY.height) out.push(carGap(v.position, v.yaw, v.vehicle.half.w, v.vehicle.half.l));
  }
  for (const e of ctx.world.with("car") as Iterable<Entity & { car: CarState }>) {
    const half = bodySpec(e.car.model).half;
    if (e.id !== self && Math.abs(floorOf(e) - y) < BODY.height) out.push(carGap(e.position, e.yaw, half.x, half.z));
  }
  return out;
};

/** A car slower than this stands (m/s). */
export const STANDS = 0.3;

/** A car standing in the street: its middle, its heading and the halves of its box's width and length (m). */
export interface StandingCar extends P2 {
  readonly yaw: number;
  readonly hx: number;
  readonly hz: number;
}

/** Those of the street's vehicles and of the cars with physics that stand on the floor `y`, without `self`. */
export const standingCars = (ctx: SimContext, y: number, self: EntityId | null = null): StandingCar[] => {
  const out: StandingCar[] = [];
  const level = (floor: number): boolean => Math.abs(floor - y) < BODY.height;
  for (const v of ctx.world.with("vehicle")) {
    if (v.id !== self && Math.abs(v.vehicle.v) < STANDS && level(v.position.y)) out.push({ x: v.position.x, z: v.position.z, yaw: v.yaw, hx: v.vehicle.half.w, hz: v.vehicle.half.l });
  }
  for (const e of ctx.world.with("car") as Iterable<Entity & { car: CarState }>) {
    const { x, z } = bodySpec(e.car.model).half;
    if (e.id !== self && Math.hypot(e.car.vel.x, e.car.vel.z) < STANDS && level(floorOf(e))) out.push({ x: e.position.x, z: e.position.z, yaw: e.yaw, hx: x, hz: z });
  }
  return out;
};

/** Everything within `reach` of `at` she stands against on the floor `y`, without the car `self`. */
export const gapsNear = (ctx: SimContext, at: P2, reach: number, y: number, self: EntityId | null): Gap[] => {
  const { walls, parked } = solidGaps(ctx, at, reach, y);
  return [...walls, ...parked, ...carGaps(ctx, y, self)];
};

/** Her body fits at `p` among `gaps`; where she is already closer to one of them at `now`, no closer than that. */
export const fits = (gaps: readonly Gap[], p: P2, now?: P2): boolean =>
  gaps.every((g) => offBy(g, p, (now ? Math.min(BODY_RADIUS, g(now)) : BODY_RADIUS) - TOUCH));

/** Her body fits all the way `from` -> `to`, as at its end (`fits`): room past something thin is no way there (G-2172). */
export const fitsAlong = (gaps: readonly Gap[], from: P2, to: P2): boolean => gaps.every((g) => fitsPiece(g, from, to));

/** The part of a way from `p` on by `d` between `lo` and `hi`, in shares of it: where it goes in and where out. */
const enters = (p: number, d: number, lo: number, hi: number): number => (d === 0 ? (p < lo || p > hi ? Infinity : -Infinity) : Math.min((lo - p) / d, (hi - p) / d));
const leaves = (p: number, d: number, lo: number, hi: number): number => (d === 0 ? Infinity : Math.max((lo - p) / d, (hi - p) / d));

/** Does the way a -> b stay out of the box with `d` m round it: no need to ask how far off what is in it (G-2344)? */
export const passesBy = ({ min, max }: Aabb, a: P2, b: P2, d: number): boolean => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const [x0, x1, z0, z1] = [min.x - d, max.x + d, min.z - d, max.z + d];
  return Math.max(0, enters(a.x, dx, x0, x1), enters(a.z, dz, z0, z1)) > Math.min(1, leaves(a.x, dx, x0, x1), leaves(a.z, dz, z0, z1));
};

/** The same past one gap, or with `near` no nearer than that (m). */
export const fitsPiece = (g: Gap, from: P2, to: P2, near = BODY_RADIUS): boolean =>
  (!!g.box && passesBy(g.box, from, to, BODY_RADIUS)) || !comesWithin(g, from, to, Math.min(BODY_RADIUS, near, g(from)) - TOUCH);

/** The step a gap's slope is read over (m). */
const SLOPE = 1e-4;

/** `p` moved off each of `gaps` nearer than its `near`, straight away from it; null where that leaves her too near another. */
export const offThem = (gaps: readonly Gap[], near: readonly number[], p: P2): P2 | null => {
  let q = p;
  for (const [k, g] of gaps.entries()) {
    const short = near[k]! - g(q);
    if (short <= 0) continue;
    const [nx, nz] = [g({ x: q.x + SLOPE, z: q.z }) - g({ x: q.x - SLOPE, z: q.z }), g({ x: q.x, z: q.z + SLOPE }) - g({ x: q.x, z: q.z - SLOPE })];
    const n = Math.hypot(nx, nz) || 1;
    q = { x: q.x + (nx / n) * short, z: q.z + (nz / n) * short };
  }
  return gaps.every((g, k) => g(q) >= near[k]! - TOUCH) ? q : null;
};

/** Halvings of a push cut short by what stands behind her: to well under `TOUCH`. */
const HALVINGS = 24;

/**
 * Where she ends up at `from`, pushed `depth` m along `out` with no room for all of it (a car on one side, a
 * wall or another car on the other): as far that way as there is, no nearer to anything there than her body
 * is wide or than she already was, there or at `start`, where the step found her. So her own way along the
 * car's side stands and she walks out of the wedge, also where it narrows a little (a car stands askew of the
 * wall), till her middle would be in the car (`deep`, how far she is in it). From out of the car she gets into no wedge.
 * A push that `slides` (a vehicle driving into her) goes on along what stands in its way askew. Neither takes her
 * through anything on the way, however thin (G-2172).
 */
export const wedged = (gaps: readonly Gap[], from: P2, start: P2, push: { readonly out: P2; readonly depth: number; readonly slides?: boolean }, deep: (p: P2) => number): P2 => {
  const near = gaps.map((g) => Math.min(BODY_RADIUS, g(from), g(start)));
  const at = (d: number): P2 => ({ x: from.x + push.out.x * d, z: from.z + push.out.z * d });
  // Only what the push meets on its way counts, up to the first of it: past a thin wall there is room again.
  const inWay = gaps.flatMap((g, k) => (leastAlong(g, from, at(push.depth)) < near[k]! ? [{ g, near: near[k]! }] : []));
  let [free, shut] = [0, Math.max(0, push.depth)];
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (free + shut) / 2;
    if (inWay.every((w) => leastAlong(w.g, from, at(mid)) >= w.near)) free = mid;
    else shut = mid;
  }
  const aside = push.slides ? offThem(gaps, near, at(push.depth)) : null;
  const p = aside && !gaps.some((g) => goesThrough(g, from, aside)) ? aside : at(free);
  const [was, is] = [deep(start), deep(p)];
  if (was <= TOUCH) return is <= TOUCH ? p : start;
  return was < BODY_RADIUS && is >= BODY_RADIUS ? start : p;
};

/** How far off the car she steps out (m), and how far along its side ahead of its middle. */
const STEP_OUT = 0.7;
const STEP_ALONG = 0.4;
/** Past a car beside hers she is looked a place for every `PAST_STEP` metres, up to `PAST` off her car's side. */
const PAST_STEP = 0.25;
const PAST = 4;

/** Where she gets out of her car: by the driver's door (left) with the clip, or elsewhere at once; `at` from the car's middle. */
export interface WayOut {
  readonly left: boolean;
  readonly at: V3;
}

/** The ways out in a car's frame, in the order they are tried: the driver's side, the other, its front, its rear, past the car beside it on either side. */
const waysOut = (half: { x: number; z: number }): { x: number; z: number }[] => {
  const out = [-1, 1].map((s) => ({ x: s * (half.x + STEP_OUT), z: STEP_ALONG }));
  out.push({ x: 0, z: half.z + STEP_OUT }, { x: 0, z: -half.z - STEP_OUT });
  for (let d = STEP_OUT + PAST_STEP; d <= PAST; d += PAST_STEP) for (const s of [-1, 1]) out.push({ x: s * (half.x + d), z: STEP_ALONG });
  return out;
};

/**
 * Where she can get out of `car` (ADR-0136 §3.3): the driver's side when there is room for her, else the
 * other, else its front, its rear or past the car beside it (G-1972), those with no wall between and on
 * the car's own floor, not off a deck's edge; null when all are shut.
 */
export const wayOut = (ctx: SimContext, car: Entity & { car: CarState }): WayOut | null => {
  const half = bodySpec(car.car.model).half;
  const y = floorOf(car);
  const mid = car.position;
  const { walls, parked } = solidGaps(ctx, mid, half.z + PAST + BODY_RADIUS, y);
  const gaps = [...walls, ...parked, ...carGaps(ctx, y, car.id)];
  const ground = worldGround(ctx);
  for (const [i, w] of waysOut(half).entries()) {
    const at = toWorld(car.car.q, v3(w.x, 0, w.z));
    const p = { x: mid.x + at.x, z: mid.z + at.z };
    if (!fits(gaps, p)) continue;
    if (i > 1 && (walls.some((g) => goesThrough(g, mid, p)) || Math.abs(ground.heightAt(p.x, p.z, y) - y) > STEP_HEIGHT)) continue;
    return { left: i === 0, at };
  }
  return null;
};

/** True when her body fits at `at` (from the car's middle) on its floor. */
export const roomAt = (ctx: SimContext, car: Entity & { car: CarState }, at: V3): boolean => {
  const p = { x: car.position.x + at.x, z: car.position.z + at.z };
  return fits(gapsNear(ctx, p, BODY_RADIUS, floorOf(car), car.id), p);
};

/** Her way into a car: the way she walks to its door, whether the clip of getting in plays there, the side she gets in from, and whether she gets in from where she stands. */
export interface WayIn {
  readonly walk: P2[];
  readonly clip: boolean;
  readonly right: boolean;
  readonly stays: boolean;
}

/**
 * Her way into `car` from where she stands: to the driver's door with the clip when there is room for her at
 * its start (G-1085) and a way there clear of the cars and walls round it (G-1086), else to the other door and
 * at the wheel at once, as she gets out on that side (`wayOut`; the clip is the left door's only); with both
 * shut, in a tight bay, in from where she stands.
 */
export const wayIn = (ctx: SimContext, car: Entity & { car: CarState }, from: Vec3): WayIn => {
  const half = bodySpec(car.car.model).half;
  const reach = Math.hypot(from.x - car.position.x, from.z - car.position.z) + half.x + half.z;
  const gaps = gapsNear(ctx, car.position, reach, floorOf(car), car.id);
  const free = (a: P2, b: P2): boolean => gaps.every((g) => leastAlong(g, a, b) >= Math.min(BODY_RADIUS, g(from)) - TOUCH);
  for (const right of [false, true]) {
    const walk = fits(gaps, doorSpot(car.car, right)) ? approachPath(car.car, from, right, free) : null;
    if (walk) return { walk, clip: !right, right, stays: false };
  }
  const yaw = attitude(car.car.q).yaw;
  const lat = (from.x - car.position.x) * Math.cos(yaw) - (from.z - car.position.z) * Math.sin(yaw);
  return { walk: [{ x: from.x, z: from.z }], clip: false, right: lat > 0, stays: true };
};
