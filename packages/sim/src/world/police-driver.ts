import { type DriveInput, bodySpec } from "@seki/core";
import type { LanePath } from "./police-lanes";
import { attitude } from "./vehicle/frame";
import { type CarState, forwardSpeed } from "./vehicle/state";

/*
 * The driver of a patrol car on a call (ADR-0116 §4, stage 5a). Patterns: pure pursuit (Coulter 1992, as
 * ADR-0113 walks its pedestrians) for the wheel, the car ahead's rule of Gipps (1981) for the speed, as
 * the traffic keeps it, and Command: it does not move the car, it sets the `DriveInput` a player's keys
 * would, and the car's physics (`hover.ts`) does the rest, its steering assist included. Differences: the
 * look-ahead grows with the speed (Coulter's is fixed), and the speed also keeps to the bends ahead
 * (the lateral grip's share) and stops at the way's end; no rays round obstacles yet (the lanes are clear
 * of the street's blocks by their making): it brakes for what stands on its way.
 */

/** Comfortable braking and the sideways acceleration it takes bends at (m/s²): below the car's 9 and 8.5. */
const BRAKE = 4;
const LATERAL = 3.5;
/** The look-ahead of the pursuit: its least, its growth with the speed (s) and its most (m). */
const LOOK = { least: 6, per: 0.6, most: 16 } as const;
/** The bends ahead are read every this many metres. */
const BEND_STEP = 3;
/** The gap it stops short of what stands on its way (m), and the room it leaves beside it (m). */
const STOP_GAP = 2.5;
const SIDE_ROOM = 0.4;
/** The pursuit's gains on the speed: throttle and brake per m/s off. */
const THROTTLE_GAIN = 0.5;
const BRAKE_GAIN = 0.35;
/** The car's turn rate at full stick with the assist (rad/s) and the share of it it has at a standstill, full from `FULL_AT` (m/s): `TESSEN_HOVER`'s yaw. */
const TURN = { rate: 1.5, grip: 0.85 * 8.5, still: 0.35, fullAt: 12 } as const;

/** Something standing or driving on the way: where, its velocity (m/s), its half width and half length (m). */
export interface Obstacle {
  readonly x: number;
  readonly z: number;
  readonly vx: number;
  readonly vz: number;
  readonly w: number;
  readonly l: number;
}

/** Where a moving obstacle is read: now and where it drives in these many seconds (a car crossing the way ahead closes it before it is on it). */
const FORESEE = [0, 0.5, 1, 1.5, 2];

/** The point at arc length `s` along the way (clamped), with its heading. */
export const poseOn = (path: LanePath, s: number): { x: number; z: number; tx: number; tz: number } => {
  const { points, cum } = path;
  if (points.length < 2) return { x: points[0]?.[0] ?? 0, z: points[0]?.[1] ?? 0, tx: 0, tz: 1 };
  const at = Math.max(0, Math.min(path.length, s));
  let lo = 1;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid]! < at) lo = mid + 1;
    else hi = mid;
  }
  const [a, b] = [points[lo - 1]!, points[lo]!];
  const len = cum[lo]! - cum[lo - 1]!;
  const t = len > 1e-9 ? (at - cum[lo - 1]!) / len : 0;
  const [tx, tz] = len > 1e-9 ? [(b[0] - a[0]) / len, (b[1] - a[1]) / len] : [0, 1];
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, tx, tz };
};

/** The way's speed at arc length `s` (its route's, m/s). */
export const speedOn = (path: LanePath, s: number): number => {
  const k = path.cum.findIndex((c) => c >= s);
  return path.speeds[k < 0 ? path.speeds.length - 1 : k] ?? 0;
};

/** How far along the way (x, z) is: the nearest point of the way within `back` behind and `ahead` past `from` (m). */
export const progressOn = (path: LanePath, x: number, z: number, from: number, back = 5, ahead = 30): number => {
  const { points, cum } = path;
  let best = { s: from, d: Infinity };
  for (let k = 1; k < points.length; k++) {
    if (cum[k]! < from - back) continue;
    if (cum[k - 1]! > from + ahead) break;
    const [a, b] = [points[k - 1]!, points[k]!];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const len2 = dx * dx + dz * dz;
    const t = len2 > 1e-12 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2)) : 0;
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best.d) best = { s: cum[k - 1]! + t * (cum[k]! - cum[k - 1]!), d };
  }
  return best.s;
};

/** The fastest it may drive now and still take the bends ahead at `LATERAL` and stop at the way's end. */
const bendSpeed = (path: LanePath, along: number, v: number): number => {
  let most = Math.sqrt(2 * BRAKE * Math.max(0, path.length - along - 0.5));
  const reach = Math.min(path.length - along, 10 + (v * v) / (2 * BRAKE));
  let prev = poseOn(path, along);
  for (let d = BEND_STEP; d <= reach; d += BEND_STEP) {
    const p = poseOn(path, along + d);
    const turn = Math.abs(Math.atan2(prev.tx * p.tz - prev.tz * p.tx, prev.tx * p.tx + prev.tz * p.tz));
    prev = p;
    if (turn < 1e-3) continue;
    const bend = Math.sqrt((LATERAL * BEND_STEP) / turn);
    most = Math.min(most, Math.sqrt(bend * bend + 2 * BRAKE * Math.max(0, d - BEND_STEP)));
  }
  return most;
};

/**
 * The gap to the nearest obstacle on the way ahead (m), past both bodies; Infinity with none. A moving one
 * is read where it is and where it drives in the next seconds (`FORESEE`): a car crossing or coming into
 * the way closes it before it is on it. One behind the car's middle is not ahead of it (a car following
 * it would otherwise stop it).
 */
export const gapAhead = (car: CarState, path: LanePath, along: number, obstacles: readonly Obstacle[]): number => {
  const half = bodySpec(car.model).half;
  const v = Math.max(0, forwardSpeed(car));
  const reach = half.z + 6 + (v * v) / (2 * BRAKE);
  const here = poseOn(path, along);
  let gap = Infinity;
  for (const o of obstacles) {
    const far = reach + o.l + 4 + 2 * Math.hypot(o.vx, o.vz);
    if (Math.abs(o.x - car.pos.x) > far || Math.abs(o.z - car.pos.z) > far) continue;
    if ((o.x - car.pos.x) * here.tx + (o.z - car.pos.z) * here.tz < 0) continue;
    for (let d = 0; d <= reach && d - half.z - o.l < gap; d += 1) {
      const p = poseOn(path, along + d);
      if (FORESEE.some((t) => Math.hypot(o.x + o.vx * t - p.x, o.z + o.vz * t - p.z) < half.x + o.w + SIDE_ROOM)) {
        gap = d - half.z - o.l;
        break;
      }
    }
  }
  return gap;
};

/**
 * The driver's controls this step: the wheel by pure pursuit of the point `LOOK` ahead on the way, as
 * the turn rate the steering assist holds (`hover.ts`: the stick asks for `rate·authority` at most); the
 * speed by the least of `cruise`, the bends ahead, the way's end and the gap ahead (Gipps: it stops
 * `STOP_GAP` short), by throttle and brake; the air brake on once it should stand.
 */
export const pursue = (car: CarState, path: LanePath, along: number, cruise: number, gap: number): DriveInput => {
  const v = forwardSpeed(car);
  const speed = Math.abs(v);
  const look = Math.min(LOOK.most, LOOK.least + LOOK.per * speed);
  const target = poseOn(path, along + look);
  const yaw = attitude(car.q).yaw;
  const want = Math.atan2(target.x - car.pos.x, target.z - car.pos.z);
  const alpha = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
  const dist = Math.max(1, Math.hypot(target.x - car.pos.x, target.z - car.pos.z));
  const rate = (2 * Math.max(speed, 2) * Math.sin(alpha)) / dist;
  const authority = TURN.still + (1 - TURN.still) * Math.min(1, speed / TURN.fullAt);
  const most = Math.min(TURN.rate, TURN.grip / Math.max(3, speed)) * authority;
  // Positive steer turns left, which lowers the heading.
  const steer = Math.max(-1, Math.min(1, -rate / most));
  let goal = Math.min(cruise, bendSpeed(path, along, speed), Math.sqrt(2 * BRAKE * Math.max(0, gap - STOP_GAP)));
  // Facing away from its way (a sharp turn from a standstill): round slowly.
  if (Math.abs(alpha) > 1.2) goal = Math.min(goal, 3);
  const off = goal - v;
  const stand = goal < 0.3 && speed < 2;
  return {
    throttle: stand ? 0 : Math.max(0, Math.min(1, THROTTLE_GAIN * off)),
    // Braking is reverse thrust: under a walking pace it would back the car, so the air brake holds it there.
    brake: off < -0.5 && v > 1 ? Math.max(0, Math.min(1, -BRAKE_GAIN * off)) : 0,
    steer,
    handbrake: stand,
  };
};
