import { bodySpec } from "@seki/core";
import type { SimContext } from "../world/context";
import { CIVIL_REACTION, safeSpeed, stopWay } from "./traffic-headway";

type Pose = { readonly x: number; readonly z: number; readonly tx: number; readonly tz: number };
type Half = { readonly l: number; readonly w: number };

/** A car's half extent along a lane at `pose` and across it: a car left across it fills more of it than one parked along it. */
const extentOn = (yaw: number, h: { readonly x: number; readonly z: number }, pose: Pose): { ext: number; side: number } => {
  const along = Math.abs(Math.sin(yaw) * pose.tx + Math.cos(yaw) * pose.tz);
  const across = Math.sqrt(Math.max(0, 1 - along * along));
  return { ext: h.z * along + h.x * across, side: h.z * across + h.x * along };
};

/**
 * The player's cars with physics (ADR-0097) seen by the street's traffic: the most a vehicle of the
 * traffic at `pose`, `half` its half length and width, may drive to stop `gap0` short of the nearest
 * of them in its way, within `reach` (m/s; Infinity with none). As the vehicle ahead going its way
 * (the safe speed of the car-following model, Gipps 1981: its reaction's way and both braking ways), with the car's
 * footprint turned to the lane.
 */
export const roomBeforePlayerCars = (ctx: SimContext, y: number, pose: Pose, half: Half, reach: number, brake: number, gap0: number, margin: number, reaction = CIVIL_REACTION): number => {
  let allowed = Infinity;
  for (const c of ctx.world.with("car")) {
    if (Math.abs(c.position.y - y) > 2) continue;
    const dx = c.position.x - pose.x;
    const dz = c.position.z - pose.z;
    const fwd = dx * pose.tx + dz * pose.tz;
    if (fwd <= 0 || fwd > reach + 6) continue;
    const { ext, side } = extentOn(c.yaw, bodySpec(c.car.model).half, pose);
    if (Math.abs(dx * pose.tz - dz * pose.tx) > half.w + side + margin) continue;
    const gap = fwd - half.l - ext;
    // Behind it as behind the vehicle ahead, at its speed along the lane (art. 19 ust. 2 pkt 3 PoRD; ADR-0133 point 3).
    allowed = Math.min(allowed, safeSpeed(gap, Math.max(0, c.car.vel.x * pose.tx + c.car.vel.z * pose.tz), gap0, brake, reaction));
  }
  return allowed;
};

/**
 * Is the place where a vehicle of the traffic appears or jumps back onto its timetable (`pose`,
 * driving at `v`) clear of the cars with physics: hers, standing or driven, and Tessen's on a call
 * (G-1187, spawn-point validation)? None in its footprint with `margin` round it and the way it stands in ahead of it
 * (its reaction's and braking way, `stopWay`, G-1849), nor along the car's own stopping way at its speed: it would drive
 * into it.
 */
export const clearOfCars = (ctx: SimContext, y: number, pose: Pose, half: Half, v: number, brake: number, gap0: number, margin: number, reaction = CIVIL_REACTION): boolean => {
  const ahead = half.l + gap0 + stopWay(v, brake, reaction);
  for (const c of ctx.world.with("car")) {
    if (Math.abs(c.position.y - y) > 2) continue;
    const h = bodySpec(c.car.model).half;
    const { ext, side } = extentOn(c.yaw, h, pose);
    const speed = Math.hypot(c.car.vel.x, c.car.vel.z);
    const run = (speed * speed) / (2 * brake);
    // Along its stopping way at steps of its half width at most: no place on it falls between two.
    const n = Math.ceil(run / Math.max(0.5, h.x));
    for (let k = 0; k <= n; k++) {
      const t = n === 0 ? 0 : (run * k) / (n * speed);
      const dx = c.position.x + c.car.vel.x * t - pose.x;
      const dz = c.position.z + c.car.vel.z * t - pose.z;
      const fwd = dx * pose.tx + dz * pose.tz;
      if (Math.abs(dx * pose.tz - dz * pose.tx) < half.w + side + margin && fwd > -half.l - ext - margin && fwd < ahead + ext) return false;
    }
  }
  return true;
};
