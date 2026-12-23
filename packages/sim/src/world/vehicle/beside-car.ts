import { type EntityId, bodySpec } from "@seki/core";
import { BODY_RADIUS } from "../../content/walker-size";
import type { Entity } from "../components";
import type { SimContext } from "../context";
import { STEP_HEIGHT } from "../../systems/step";
import { BODY } from "../factory";
import { solidIndexOf } from "../solid-index";
import { closestXZ, collidersOf } from "../solids";
import { driveModeOf } from "./drive-mode";
import type { CarState } from "./state";

/*
 * What stands round a car where she gets out of it, in or by it (ADR-0136 stage 1): the city's solids
 * (the parked cars among them), the street's vehicles and the cars with physics, each as how far a
 * point on the ground is from its footprint. That distance is convex along a straight way, so the
 * nearest a way comes to it is found by a search (`leastAlong`).
 */

export type P2 = { x: number; z: number };
/** How far a point is from the footprint of something standing there (m, 0 inside it). */
export type Gap = (p: P2) => number;

/** Rounding let through where a body stands against something (m). */
const TOUCH = 1e-6;

/** The distance from a box of half-sizes (hx to its right, hz ahead) at `at`, heading `yaw`. */
const boxGap = (at: P2, yaw: number, hx: number, hz: number): Gap => {
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  return (p) => {
    const [dx, dz] = [p.x - at.x, p.z - at.z];
    return Math.hypot(Math.max(0, Math.abs(dx * tz - dz * tx) - hx), Math.max(0, Math.abs(dx * tx + dz * tz) - hz));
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
      (e.parkedCar ? parked : walls).push((p) => {
        closestXZ(c, p.x, p.z, near);
        return Math.hypot(p.x - near.x, p.z - near.z);
      });
    }
  }
  return { walls, parked };
};

/** The street's vehicles and the cars with physics (hers left standing, Tessen's; G-1088) on the floor `y`, without `self`. */
export const carGaps = (ctx: SimContext, y: number, self: EntityId | null): Gap[] => {
  const out: Gap[] = [];
  for (const v of ctx.world.with("vehicle")) {
    if (v.id !== self && Math.abs(v.position.y - y) < BODY.height) out.push(boxGap(v.position, v.yaw, v.vehicle.half.w, v.vehicle.half.l));
  }
  for (const e of ctx.world.with("car") as Iterable<Entity & { car: CarState }>) {
    const half = bodySpec(e.car.model).half;
    if (e.id !== self && Math.abs(floorOf(e) - y) < BODY.height) out.push(boxGap(e.position, e.yaw, half.x, half.z));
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
  gaps.every((g) => g(p) >= (now ? Math.min(BODY_RADIUS, g(now)) : BODY_RADIUS) - TOUCH);
