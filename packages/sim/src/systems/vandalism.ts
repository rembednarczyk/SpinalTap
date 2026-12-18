import { type Facing, VEHICLE_SIZE, type Vec3, meleeReach } from "@seki/core";
import type { Entity, ParkedCarRef } from "../world/components";
import type { SimContext } from "../world/context";
import { clearShot } from "../world/hitscan";
import { inCreationOrder } from "../world/ordering";
import { offend } from "../world/street";

/*
 * Her damage to the street's property is a crime once someone sees it (ADR-0116 stage 8d2, `vandalism`): a blow of
 * hers that reaches a parked car of the map, or a shot of hers that ends on one. One report a car (`street.smashed`),
 * not one a blow. Pattern: GTA, where a smashed car is a deed of its own, apart from the shot that did it. The city has
 * no shop windows and no street cameras as things yet (the cameras are the contracts' sites'), so the cars are all.
 */

type Parked = Entity & { parkedCar: ParkedCarRef };

/** A shot's end this far off a car's body still counts as on it (m): the ray stops at its solid's face. */
const ON_BODY = 0.15;
/** The blow's aim stops this short of the car's face (m), so the line to it is not taken by the car itself. */
const SHORT_OF_FACE = 0.2;

/** (x, z) in the car's own frame: along its length, across it. */
const local = (p: Parked, x: number, z: number): { along: number; across: number } => {
  const [tx, tz] = [Math.sin(p.parkedCar.yaw), Math.cos(p.parkedCar.yaw)];
  const dx = x - p.position.x;
  const dz = z - p.position.z;
  return { along: dx * tx + dz * tz, across: dx * tz - dz * tx };
};

/** The point of the car's footprint nearest to (x, z), at `y`. */
const nearestOn = (p: Parked, x: number, z: number, y: number): Vec3 => {
  const { width, length } = VEHICLE_SIZE[p.parkedCar.model];
  const [tx, tz] = [Math.sin(p.parkedCar.yaw), Math.cos(p.parkedCar.yaw)];
  const l = local(p, x, z);
  const along = Math.max(-length / 2, Math.min(length / 2, l.along));
  const across = Math.max(-width / 2, Math.min(width / 2, l.across));
  return { x: p.position.x + along * tx + across * tz, y, z: p.position.z + along * tz - across * tx };
};

/** Is `at` on the car's body (its box, `ON_BODY` round it)? */
const onBody = (p: Parked, at: Vec3): boolean => {
  const { width, length, height } = VEHICLE_SIZE[p.parkedCar.model];
  const l = local(p, at.x, at.z);
  return Math.abs(l.along) <= length / 2 + ON_BODY && Math.abs(l.across) <= width / 2 + ON_BODY && at.y >= p.position.y - ON_BODY && at.y <= p.position.y + height + ON_BODY;
};

/** The car is smashed: `vandalism` where it stands, once a car. */
const smash = (ctx: SimContext, p: Parked): void => {
  const smashed = ctx.session.street.smashed;
  if (smashed.has(p.id)) return;
  smashed.add(p.id);
  offend(ctx, "vandalism", p.position);
};

/** Her shot's lines that ended on geometry (not on someone) at `ends`: a parked car a line ends on is smashed. */
export const shootParked = (ctx: SimContext, ends: readonly Vec3[]): void => {
  for (const p of inCreationOrder(ctx.world.with("parkedCar")) as Parked[]) if (ends.some((to) => onBody(p, to))) smash(ctx, p);
};

/**
 * Her blow from `eye` facing `facing`, `range` long in an arc of `arc` either side: a parked car whose nearest point is
 * in reach and in the arc, with nothing solid between her eye and it, is smashed.
 */
export const strikeParked = (ctx: SimContext, eye: Vec3, facing: Facing, range: number, arc: number): void => {
  for (const p of inCreationOrder(ctx.world.with("parkedCar")) as Parked[]) {
    if (Math.abs(p.position.x - facing.x) > range + 8 || Math.abs(p.position.z - facing.z) > range + 8) continue;
    const near = nearestOn(p, facing.x, facing.z, Math.min(eye.y, p.position.y + VEHICLE_SIZE[p.parkedCar.model].height * 0.6));
    if (!meleeReach(facing, near.x, near.z, 0, range, arc)) continue;
    const d = Math.max(1e-6, Math.hypot(near.x - eye.x, near.y - eye.y, near.z - eye.z));
    const k = Math.max(0, d - SHORT_OF_FACE) / d;
    if (clearShot(ctx.world, eye, { x: eye.x + (near.x - eye.x) * k, y: eye.y + (near.y - eye.y) * k, z: eye.z + (near.z - eye.z) * k })) smash(ctx, p);
  }
};
