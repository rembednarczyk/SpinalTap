import { bodySpec } from "@seki/core";
import type { SimContext } from "../world/context";
import { tessenHunts } from "../world/police-chase";
import { type Vehicle, bodyMeetsCar } from "./traffic-bodies";
import { CIVIL_REACTION, safeSpeed, stopWay } from "./traffic-headway";

type Pose = { readonly x: number; readonly z: number; readonly tx: number; readonly tz: number };
type Half = { readonly l: number; readonly w: number };

/** A car's half extent along a lane at `pose` and across it: a car left across it fills more of it than one parked along it. */
const extentOn = (yaw: number, h: { readonly x: number; readonly z: number }, pose: Pose): { ext: number; side: number } => {
  const along = Math.abs(Math.sin(yaw) * pose.tx + Math.cos(yaw) * pose.tz);
  const across = Math.sqrt(Math.max(0, 1 - along * along));
  return { ext: h.z * along + h.x * across, side: h.z * across + h.x * along };
};

type Seen = { readonly fwd: number; readonly at: Pose };

/** The lane bends away from the straight line ahead where it runs this far off it (m); up to there the straight reading holds, as ever. */
const BENT = 0.1;

/**
 * Where on the way ahead (`way`, a point every `step` m of the lane from the vehicle on) the car at (x, z) is, the lane bending on
 * the way there: how far along it (m), and the lane's heading there. Null on the straight, or with the car past the way's end.
 */
const onBend = (x: number, z: number, pose: Pose, way: readonly { readonly x: number; readonly z: number }[], step: number): Seen | null => {
  let near = 0;
  let best = Infinity;
  for (let k = 0; k < way.length; k++) {
    const d = (way[k]!.x - x) ** 2 + (way[k]!.z - z) ** 2;
    if (d < best) [near, best] = [k, d];
  }
  if (near === 0 || near === way.length - 1) return null;
  const [p, a, b] = [way[near]!, way[near - 1]!, way[near + 1]!];
  if (Math.abs((p.x - pose.x) * pose.tz - (p.z - pose.z) * pose.tx) < BENT) return null;
  const len = Math.max(1e-9, Math.hypot(b.x - a.x, b.z - a.z));
  const at = { x: p.x, z: p.z, tx: (b.x - a.x) / len, tz: (b.z - a.z) / len };
  return { fwd: near * step + (x - p.x) * at.tx + (z - p.z) * at.tz, at };
};

/**
 * The player's cars with physics (ADR-0097) and Tessen's on a call seen by the street's traffic: the most a vehicle of the
 * traffic at `pose`, `half` its half length and width, may drive to stop `gap0` short of the nearest
 * of them in its way, within `reach` (m/s; Infinity with none). As the vehicle ahead going its way
 * (the safe speed of the car-following model, Gipps 1981: its reaction's way and both braking ways), with the car's
 * footprint turned to the lane. One of Tessen's on a call is read along the lane's bend too (`way`, G-2136): straight ahead
 * of a vehicle in Grafa's bend one parked round it was beside the way till 6 m short of it. On Tessen's hunt straight ahead, as ever.
 */
export const roomBeforePlayerCars = (ctx: SimContext, y: number, pose: Pose, half: Half, reach: number, brake: number, gap0: number, margin: number, reaction = CIVIL_REACTION, way: { readonly points: () => readonly { readonly x: number; readonly z: number }[]; readonly step: number } | null = null): number => {
  let allowed = Infinity;
  for (const c of ctx.world.with("car")) {
    if (Math.abs(c.position.y - y) > 2) continue;
    const h = bodySpec(c.car.model).half;
    const hold = ({ fwd, at }: Seen): void => {
      if (fwd <= 0 || fwd > reach + 6) return;
      const { ext, side } = extentOn(c.yaw, h, at);
      if (Math.abs((c.position.x - at.x) * at.tz - (c.position.z - at.z) * at.tx) > half.w + side + margin) return;
      // Behind it as behind the vehicle ahead, at its speed along the lane (art. 19 ust. 2 pkt 3 PoRD; ADR-0133 point 3).
      allowed = Math.min(allowed, safeSpeed(fwd - half.l - ext, Math.max(0, c.car.vel.x * at.tx + c.car.vel.z * at.tz), gap0, brake, reaction));
    };
    const [dx, dz] = [c.position.x - pose.x, c.position.z - pose.z];
    hold({ fwd: dx * pose.tx + dz * pose.tz, at: pose });
    if (!way || !c.police || tessenHunts(ctx.state.domain.heat) || Math.hypot(dx, dz) > reach + 6) continue;
    const bend = onBend(c.position.x, c.position.z, pose, way.points(), way.step);
    if (bend) hold(bend);
  }
  return allowed;
};

/** Slower than this (m/s) a car with physics is about to stand: a vehicle's body is read against where it comes to rest. */
const COMING_TO_REST = 3;
/** Short of where its body would meet the car it stops this much (m), as before another's body (`giveWayToBody`). */
const SHORT = 1;

/**
 * The most the vehicle `self` may drive to stop short of where its body would meet a car with physics standing beside its lane,
 * or coming to rest there (m/s; Infinity with none), within `reach` m (G-2151). `roomBeforePlayerCars` reads its lane's line and
 * width; round a sharp corner its nose swings out by its half length, as `bodiesMeet` reads it for the traffic's own: into
 * Turystyczna one ran its nose into a unit standing 4.7 m off its lane's line to let it by (18 kJ). Hers left there, one
 * abandoned and a unit parked alike; Tessen's on its hunt as ever.
 */
export const roomBeforeStanding = (ctx: SimContext, self: Vehicle, reach: number, brake: number): number => {
  let allowed = Infinity;
  const hunt = tessenHunts(ctx.state.domain.heat);
  for (const c of ctx.world.with("car")) {
    if (Math.abs(c.position.y - self.position.y) > 2 || (c.police && hunt)) continue;
    const { x: vx, z: vz } = c.car.vel;
    const v = Math.hypot(vx, vz);
    const h = bodySpec(c.car.model).half;
    const far = reach + self.vehicle.half.l + h.z + 2;
    if (v >= COMING_TO_REST || Math.abs(c.position.x - self.position.x) > far || Math.abs(c.position.z - self.position.z) > far) continue;
    const rest = v / (2 * brake);
    const at = bodyMeetsCar(self, reach, { x: c.position.x + vx * rest, z: c.position.z + vz * rest, yaw: c.yaw, half: { l: h.z, w: h.x } });
    if (at !== null) allowed = Math.min(allowed, Math.sqrt(2 * brake * Math.max(0, at - SHORT)));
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
