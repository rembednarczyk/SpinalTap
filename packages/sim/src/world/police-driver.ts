import { type DriveInput, bodySpec } from "@seki/core";
import { onRoad } from "../content/lublin/roads";
import { inBuilding } from "../content/lublin/places";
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
 * of the street's blocks by their making): it brakes for what stands on its way. Held up by a body (hers,
 * or one lying on the lane), it goes round it as the traffic goes round her (`PASS_AFTER` of
 * `traffic-yield.ts`): its way `aside` metres to the side away from it, until past it, then back.
 * Differences: any body, not hers only (a crew sees what lies on the road), and its car keeps to the
 * way off to the side by its controls, so it leaves a wider room (`PASS_ROOM`) and goes by slowly.
 * Held up by a car standing on its way for good (another unit on its call, G-1799; a wreck, a car nobody drives, G-1802), it goes round it as the traffic goes round
 * a wreck (`traffic-wrecks.ts`), on its left only, where the way round is free; else it waits behind it.
 */

/** Comfortable braking and the sideways acceleration it takes bends at (m/s²): below the car's 9 and 8.5. */
const BRAKE = 4;
const LATERAL = 3.5;
/**
 * Braking to a stop, its speed runs this far behind the one it aims at (s of its drive): `BRAKE_GAIN` brakes at `BRAKE` only
 * some 1.4 m/s over it. Not reckoned with, it came to rest 1.4 m past where it stops (G-1805).
 */
export const BRAKE_LAG = 0.4;
/** It aims this much short of the place it stops at, its way's end or its place in a row (m). */
export const PLACE_SHORT = 0.5;
/** The look-ahead of the pursuit: its least, its growth with the speed (s) and its most (m). */
const LOOK = { least: 6, per: 0.6, most: 16 } as const;
/** The bends ahead are read every this many metres. */
const BEND_STEP = 3;
/**
 * On Tessen's hunt after her car, farther from her than its crew sees (stage 6c), a bend's turn is read over this chord
 * (m), the look-ahead its pursuit steers by at about 10 m/s (`LOOK`): the arc it drives through a corner of the lane's
 * line, not a turn within 3 m. Read each 3 m, Grafa's corners held it to 10 m/s on average and 47 m behind her driving
 * 12 m/s, past its crew's sight (G-1588). On a call it reads each `BEND_STEP`: cutting the corners there took it off
 * the carriageway at Grafa's junctions.
 */
export const CHASE_CHORD = 12;
/** The gap it stops short of what stands on its way (m), and the room it leaves beside it (m). */
export const STOP_GAP = 2.5;
const SIDE_ROOM = 0.4;
/** The pursuit's gains on the speed: throttle and brake per m/s off. */
const THROTTLE_GAIN = 0.5;
const BRAKE_GAIN = 0.35;
/** The car's turn rate at full stick with the assist (rad/s) and the share of it it has at a standstill, full from `FULL_AT` (m/s): `TESSEN_HOVER`'s yaw. */
const TURN = { rate: 1.5, grip: 0.85 * 8.5, still: 0.35, fullAt: 12 } as const;

/** The traffic's going round her (`traffic-yield.ts`, `traffic-drive.ts`): held up this long (s), as far aside as this (m), at these rates (m/s). */
const PASS_AFTER = 2.5;
const MAX_ASIDE = 2.8;
const ASIDE_RATE = 1.2;
const BACK_RATE = 0.6;
/** Room it leaves a body going round it (m), and how fast it goes by (m/s): a car driven by its controls cuts in a little. */
const PASS_ROOM = 0.9;
const PASS_SPEED = 2;
const PASS_LOOK = 3;
/** Held up: standing still within this much of the gap it stops short of (m). */
const HELD_SLACK = 2;
/** More room it stops short of a body, or of a car it goes round, than of a car (m): enough to turn round it from a standstill. */
export const BODY_ROOM = 2.5;

/**
 * Something standing or driving on the way: where, its velocity (m/s), its half width and half length (m); `pass`: one it
 * may go round, a body, or a car with a heading standing there for good (`roundCar`).
 */
export interface Obstacle {
  readonly x: number;
  readonly z: number;
  readonly vx: number;
  readonly vz: number;
  readonly w: number;
  readonly l: number;
  readonly pass?: boolean;
  /** A car's heading: it is then a box of `w` by `l` half sizes, not a disc (stage 6b, v1742: a car's corner across the way). */
  readonly yaw?: number;
  /** More room it stops short of it than `STOP_GAP` (m): another of Tessen's cars, `SEPARATION` behind it (stage 6c). */
  readonly room?: number;
  /**
   * The room it leaves beside it when it drives across the way or into it (m): another of Tessen's cars on a call, `SIDE_SEPARATION`.
   * The way is read this far to either side of the car's middle line, so it waits for it farther back from a merge (G-1597, PR #1880).
   */
  readonly side?: number;
}

/**
 * Is the car's middle at `p` in the way of obstacle `o` moved on by `t` s: within `room` (m) of its disc, or of its box
 * if it has a heading.
 */
const meets = (o: Obstacle, p: { x: number; z: number }, t: number, room: number): boolean => {
  const [dx, dz] = [p.x - o.x - o.vx * t, p.z - o.z - o.vz * t];
  // Farther along an axis than both half sizes and the room beside each, a metre to spare, it meets neither the disc nor
  // the box: the same answer without the roots, read for every obstacle at every metre of the way ahead each step (G-1771).
  const far = 2 * room + o.w + o.l + 1;
  if (Math.abs(dx) > far || Math.abs(dz) > far) return false;
  if (Math.hypot(dx, dz) < room + o.w) return true;
  if (o.yaw === undefined) return false;
  const [s, c] = [Math.sin(o.yaw), Math.cos(o.yaw)];
  const [ex, ez] = [Math.max(0, Math.abs(dx * c - dz * s) - o.w), Math.max(0, Math.abs(dx * s + dz * c) - o.l)];
  return Math.hypot(ex, ez) < room;
};

/** `o`'s half extents across and along a way heading (`tx`, `tz`): a body's disc, a car's box turned to it. */
const extentOn = (o: Obstacle, tx: number, tz: number): { w: number; l: number } => {
  if (o.yaw === undefined) return { w: o.w, l: o.l };
  const along = Math.abs(Math.sin(o.yaw) * tx + Math.cos(o.yaw) * tz);
  const across = Math.sqrt(Math.max(0, 1 - along * along));
  return { w: o.w * along + o.l * across, l: o.l * along + o.w * across };
};

/** Slower than this (m/s) an obstacle stands: it keeps only `SIDE_ROOM` beside it, so two cars waiting for each other move off. */
const MOVING = 1;
/** Is `o` a car standing, or all but? */
const standing = (o: Obstacle): boolean => o.yaw !== undefined && Math.hypot(o.vx, o.vz) < MOVING;

/**
 * From the first place `p` on the way within the car's room of `o` moved on by `t` s (`meets`) to `o` itself (m). A car standing: on to its near
 * end along the way, whichever way it stands (G-1805: read short of `p`, it held the car `room` and its half width further
 * back); never back from `p`: that end is then beside the way. A body, or a car on the move, keeps more room: short of `p`
 * by its half size.
 */
const shortOf = (o: Obstacle, p: { x: number; z: number; tx: number; tz: number }, t: number): number => {
  if (o.yaw === undefined) return -o.l;
  if (!standing(o)) return -o.w;
  return Math.max(0, (o.x + o.vx * t - p.x) * p.tx + (o.z + o.vz * t - p.z) * p.tz - extentOn(o, p.tx, p.tz).l);
};

/** How it goes round a body on its way: its way's offset to the side (m, right of it as the traffic's `lanePose`) and how long a body has held it up (s). */
export interface GoingRound {
  aside: number;
  blocked: number;
}

/** An obstacle crosses the way where its heading is more than this off the way's (rad) and less than this off the way back. */
const ACROSS = Math.PI / 6;

/**
 * The room beside its middle line the car keeps from obstacle `o` (m): its half width and `SIDE_ROOM`, or `o.side` for one
 * on the move across the way where the way passes nearest it (into the way at a merge, or over it). A car on the way ahead,
 * followed or coming the other way, keeps the near room: the way there runs along its heading.
 */
const besideRoom = (o: Obstacle, path: LanePath, along: number, ahead: number, halfW: number): number => {
  const v = Math.hypot(o.vx, o.vz);
  if (o.side === undefined || v < MOVING) return halfW + SIDE_ROOM;
  const at = poseOn(path, progressOn(path, o.x, o.z, along, 0, ahead));
  return Math.abs(o.vx * at.tx + o.vz * at.tz) / v < Math.cos(ACROSS) ? halfW + o.side : halfW + SIDE_ROOM;
};

/** Where a moving obstacle is read: now and where it drives in these many seconds (a car crossing the way ahead closes it before it is on it). */
const FORESEE = [0, 0.5, 1, 1.5, 2];
/**
 * Another of Tessen's driving across the way or into it (`besideRoom`'s side room) is read this much further on (s): two
 * seconds let one coming at a walking pace round the corner into a merge (slowed for its bend) stop only when the other was
 * already on it, its nose 4 m short of the other's sweep (G-1690: Turystyczna into Grafa, the boxes 0.91 m apart).
 */
const FORESEE_ACROSS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];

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

/** The point `aside` m off the way at arc length `s` (to its right as the traffic's `lanePose`), with the way's heading. */
const offWay = (path: LanePath, s: number, aside: number): { x: number; z: number; tx: number; tz: number } => {
  const p = poseOn(path, s);
  return { x: p.x + p.tz * aside, z: p.z - p.tx * aside, tx: p.tx, tz: p.tz };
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

/** The fastest it may drive now and still take the bends ahead, each read over `chord`, at `LATERAL` and stop at the way's end. */
const bendSpeed = (path: LanePath, along: number, v: number, chord: number): number => {
  let most = Math.sqrt(2 * BRAKE * Math.max(0, path.length - along - PLACE_SHORT));
  const reach = Math.min(path.length - along, 10 + (v * v) / (2 * BRAKE));
  for (let d = BEND_STEP; d <= reach; d += BEND_STEP) {
    // The turn over the chord ending `d` ahead; near the car it reaches back past it, over the arc it is on.
    const prev = poseOn(path, Math.max(0, along + d - chord));
    const p = poseOn(path, along + d);
    const turn = Math.abs(Math.atan2(prev.tx * p.tz - prev.tz * p.tx, prev.tx * p.tx + prev.tz * p.tz));
    if (turn < 1e-3) continue;
    const bend = Math.sqrt((LATERAL * chord) / turn);
    most = Math.min(most, Math.sqrt(bend * bend + 2 * BRAKE * Math.max(0, d - BEND_STEP)));
  }
  return most;
};

/**
 * The gap to the nearest obstacle on the way ahead (m), past both bodies; Infinity with none. A moving one
 * is read where it is and where it drives in the next seconds (`FORESEE`): a car crossing or coming into
 * the way closes it before it is on it. One behind the car's middle is not ahead of it (a car following
 * it would otherwise stop it). To a car standing it is less what the driver's braking takes to bite (`lag` s of its drive).
 */
export const gapAhead = (car: CarState, path: LanePath, along: number, obstacles: readonly Obstacle[], aside = 0, lag = 0): number => {
  const half = bodySpec(car.model).half;
  const v = Math.max(0, forwardSpeed(car));
  const reach = half.z + 6 + (v * v) / (2 * BRAKE);
  const here = poseOn(path, along);
  let gap = Infinity;
  for (const o of obstacles) {
    // Read past the room it stops short of it too (another of Tessen's, `SEPARATION`): else, slowing for one standing
    // ahead, it loses it within that room and drives on (G-1663).
    const ahead = reach + (o.room ?? 0);
    const horizon = o.side === undefined ? FORESEE : FORESEE_ACROSS;
    const far = ahead + o.l + 4 + horizon[horizon.length - 1]! * Math.hypot(o.vx, o.vz);
    if (Math.abs(o.x - car.pos.x) > far || Math.abs(o.z - car.pos.z) > far) continue;
    if ((o.x - car.pos.x) * here.tx + (o.z - car.pos.z) * here.tz < 0) continue;
    const room = besideRoom(o, path, along, far, half.x);
    const times = room > half.x + SIDE_ROOM ? FORESEE_ACROSS : FORESEE;
    for (let d = 0; d <= ahead && d - half.z - o.l < gap; d += 1) {
      const p = offWay(path, along + d, aside);
      const t = times.find((at) => meets(o, p, at, room));
      if (t !== undefined) {
        gap = d - half.z + shortOf(o, p, t) - (standing(o) ? lag * v : 0) - (o.pass && o.yaw === undefined ? BODY_ROOM : 0) - (o.room ?? 0);
        break;
      }
    }
  }
  return gap;
};

/** The look-ahead of the pursuit at `speed` (m/s). */
export const lookAhead = (speed: number): number => Math.min(LOOK.most, LOOK.least + LOOK.per * speed);

/** The wheel to `target` (pure pursuit, Coulter), within the turn the car has at its speed; also its angle off it (rad). */
export const steerAt = (car: CarState, target: { readonly x: number; readonly z: number }): { steer: number; alpha: number } => {
  const speed = Math.abs(forwardSpeed(car));
  const yaw = attitude(car.q).yaw;
  const want = Math.atan2(target.x - car.pos.x, target.z - car.pos.z);
  const alpha = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
  const dist = Math.max(1, Math.hypot(target.x - car.pos.x, target.z - car.pos.z));
  const rate = (2 * Math.max(speed, 2) * Math.sin(alpha)) / dist;
  const authority = TURN.still + (1 - TURN.still) * Math.min(1, speed / TURN.fullAt);
  const most = Math.min(TURN.rate, TURN.grip / Math.max(3, speed)) * authority;
  // Positive steer turns left, which lowers the heading.
  return { steer: Math.max(-1, Math.min(1, -rate / most)), alpha };
};

/** Throttle and brake from its forward speed `v` to `goal` (m/s), and the wheel `steer`. */
export const speedTo = (v: number, goal: number, steer: number): DriveInput => {
  const off = goal - v;
  const stand = goal < 0.3 && Math.abs(v) < 2;
  return {
    throttle: stand ? 0 : Math.max(0, Math.min(1, THROTTLE_GAIN * off)),
    // Braking is reverse thrust: under a walking pace it would back the car, so the air brake holds it there.
    brake: off < -0.5 && v > 1 ? Math.max(0, Math.min(1, -BRAKE_GAIN * off)) : 0,
    steer,
    handbrake: stand,
  };
};

/**
 * The driver's controls this step: the wheel by pure pursuit of the point `LOOK` ahead on the way, as
 * the turn rate the steering assist holds (`hover.ts`: the stick asks for `rate·authority` at most); the
 * speed by the least of `cruise`, the bends ahead (read over `chord`), the way's end and the gap ahead (Gipps: it stops
 * `STOP_GAP` short), by throttle and brake; the air brake on once it should stand.
 */
export const pursue = (car: CarState, path: LanePath, along: number, cruise: number, gap: number, aside = 0, chord = BEND_STEP): DriveInput => {
  const v = forwardSpeed(car);
  const speed = Math.abs(v);
  // Going round a body it looks nearer, to be off its way within the room it stopped short of it.
  const look = aside !== 0 && cruise <= PASS_SPEED ? PASS_LOOK : lookAhead(speed);
  const { steer, alpha } = steerAt(car, offWay(path, along + look, aside));
  let goal = Math.min(cruise, bendSpeed(path, along, speed, chord), Math.sqrt(2 * BRAKE * Math.max(0, gap - STOP_GAP)));
  // Facing away from its way (a sharp turn from a standstill): round slowly.
  if (Math.abs(alpha) > 1.2) goal = Math.min(goal, 3);
  return speedTo(v, goal, steer);
};

/** Going round a car parked on its way, as far aside as this at most (m): into the next lane, a lane being 2.75–3.5 m wide (the traffic's round a wreck, `traffic-wrecks.ts`). */
export const ROUND_MAX = 3.5;

/** What it goes round: the obstacle, its place across the way and along it, its half extents across and along the way (m). */
interface Passed {
  readonly o: Obstacle;
  readonly lat: number;
  readonly fwd: number;
  readonly w: number;
  readonly l: number;
}

/**
 * The nearest one it may go round (`pass`) in its way or beside it, ahead of its tail; null with none. A body from beside
 * its middle to `reach` ahead (the traffic's `beside`), read along the way `aside` off it. A car parked on the way itself,
 * within the room `gapAhead` keeps beside one standing (G-1799), as far ahead as a body, read from where it stops short of
 * each: its near end less the room it keeps behind it, `BODY_ROOM` short of a body's middle. Not further: going round a
 * body, one parked far on would keep it aside and at `PASS_SPEED` to its end (one of its own row's 60 m on, 27 s).
 */
const passedBy = (car: CarState, path: LanePath, along: number, aside: number, obstacles: readonly Obstacle[]): Passed | null => {
  const half = bodySpec(car.model).half;
  const v = Math.max(0, forwardSpeed(car));
  const reach = half.z + 6 + BODY_ROOM + (v * v) / (2 * BRAKE);
  const here = poseOn(path, along);
  let near: Passed | null = null;
  for (const o of obstacles) {
    if (!o.pass) continue;
    const fwd = (o.x - here.x) * here.tx + (o.z - here.z) * here.tz;
    // Across the way where it is (the way bends).
    const by = poseOn(path, along + Math.max(0, fwd));
    const lat = (o.x - by.x) * by.tz - (o.z - by.z) * by.tx;
    const { w, l } = extentOn(o, by.tx, by.tz);
    const off = o.yaw === undefined ? Math.abs(lat - aside) >= half.x + w + PASS_ROOM : Math.abs(lat) - w >= half.x + SIDE_ROOM;
    const ahead = o.yaw === undefined ? fwd : fwd - l - (o.room ?? 0) + BODY_ROOM;
    if (fwd < -half.z - l || ahead > reach || off) continue;
    if (!near || fwd < near.fwd) near = { o, lat, fwd, w, l };
  }
  return near;
};

/** Is the car's left side on the carriageway from its tail to past `by` going round it `c` m to the right of the way. */
const roundOnRoad = (car: CarState, path: LanePath, along: number, by: Passed, c: number): boolean => {
  const half = bodySpec(car.model).half;
  const end = by.fwd + by.l + half.z;
  const edge = c - half.x;
  for (let f = -half.z; f <= end; f += 1) {
    const p = offWay(path, along + f, edge);
    if (!onRoad(p.x, p.z) || inBuilding(p.x, p.z)) return false;
  }
  return true;
};

/**
 * Past the car it goes round it needs this much of its lane to come back into, up to the next one waiting in it (m): it comes
 * back at `BACK_RATE` as it drives off, half way back 30 m on. With less it stopped beside that one or behind it in the other lane.
 */
const BACK_ROOM = 30;

/** Does `o` stand in its lane past `by`, nearer than `BACK_ROOM` (a queue at the lights, G-1802)? */
const onWayBack = (path: LanePath, along: number, by: Passed, halfW: number, o: Obstacle): boolean => {
  const at = poseOn(path, along);
  const fwd = (o.x - at.x) * at.tx + (o.z - at.z) * at.tz;
  if (fwd < by.fwd) return false;
  const p = poseOn(path, along + fwd);
  const { w, l } = extentOn(o, p.tx, p.tz);
  return fwd - l < by.fwd + by.l + BACK_ROOM && Math.abs((o.x - p.x) * p.tz - (o.z - p.z) * p.tx) < halfW + w + SIDE_ROOM;
};

/**
 * Is the way round `by` on its left, `c` m to the right of the way (c < 0), free (G-1799, as the traffic's round a wreck):
 * the car's left side on the carriageway from its tail to past `by`, and no other obstacle beside that way (`SIDE_ROOM`)
 * on it now or in the time it takes to go by at `PASS_SPEED` (one coming the other way, or one coming up behind it), and
 * room in its lane past it to come back (`onWayBack`).
 */
const wayRoundFree = (car: CarState, path: LanePath, along: number, by: Passed, c: number, obstacles: readonly Obstacle[]): boolean => {
  if (!roundOnRoad(car, path, along, by, c)) return false;
  const half = bodySpec(car.model).half;
  const end = by.fwd + by.l + half.z;
  const here = poseOn(path, along);
  const seconds = (end + half.z) / PASS_SPEED;
  for (const o of obstacles) {
    if (o === by.o) continue;
    if (standing(o) && !o.pass && onWayBack(path, along, by, half.x, o)) return false;
    const { w, l } = extentOn(o, here.tx, here.tz);
    const [dx, dz] = [o.x - here.x, o.z - here.z];
    if (Math.abs(dx * here.tz - dz * here.tx - c) >= half.x + w + SIDE_ROOM) continue;
    const fwd = dx * here.tx + dz * here.tz;
    const to = fwd + (o.vx * here.tx + o.vz * here.tz) * seconds;
    if (Math.max(fwd, to) > -half.z - l && Math.min(fwd, to) < end + l) return false;
  }
  return true;
};

/**
 * How far aside it goes round a car parked on its way (G-1799), `clear` off its middle: on its left, the side a car goes
 * round another on (art. 23 ust. 1 pkt 2 PoRD, `docs/prawo-drogowe.md`), within `ROUND_MAX` where the way round there is
 * free, and once stepped to it, on till past it; else 0, and it waits behind it. Not on its right: there the cars of the
 * streets joining its own stand waiting to come out (a probe on Grafa by Turystyczna ran into one, 8 kJ).
 */
const roundCar = (car: CarState, path: LanePath, along: number, aside: number, by: Passed, clear: number, obstacles: readonly Obstacle[]): number => {
  const left = by.lat - clear;
  // Aside already (round it, or round a body just before it): on round it while the carriageway has room for it there.
  if (aside < 0) return roundOnRoad(car, path, along, by, Math.max(-ROUND_MAX, left)) ? Math.max(-ROUND_MAX, left) : 0;
  return Math.abs(left) <= ROUND_MAX && wayRoundFree(car, path, along, by, left, obstacles) ? left : 0;
};

/**
 * One step of going round a body or a car parked on its way (the traffic's `PASS_AFTER`): held up by one `PASS_AFTER` s
 * (standing short of it, with nothing else nearer on its way), its way steps aside as far as it takes to leave
 * `PASS_ROOM`, away from a body, round a car as `roundCar` says, and stays there till past it; then back onto the way.
 * The most it may drive meanwhile (m/s): `PASS_SPEED` going by, else Infinity.
 */
export const goRound = (st: GoingRound, car: CarState, path: LanePath, along: number, obstacles: readonly Obstacle[], dt: number): number => {
  const gap = gapAhead(car, path, along, obstacles, st.aside);
  const held = Math.abs(forwardSpeed(car)) < 0.5 && gap < STOP_GAP + HELD_SLACK && gap < gapAhead(car, path, along, obstacles.filter((o) => !o.pass), st.aside);
  const by = passedBy(car, path, along, st.aside, obstacles);
  // A car it goes round held by it, and on round it once aside: not held by a body it went round before it (G-1799).
  const passable = by !== null && (by.o.yaw === undefined || held || st.aside < 0);
  if (held) st.blocked += dt;
  else if (!(st.blocked > PASS_AFTER && passable)) st.blocked = Math.max(0, st.blocked - dt);
  let target = 0;
  const passing = st.blocked > PASS_AFTER && passable;
  if (passing) {
    const clear = bodySpec(car.model).half.x + by.w + PASS_ROOM;
    // A body: round it on the side away from it as it stands now (once aside, it keeps that side), as far as it takes.
    if (by.o.yaw !== undefined) target = roundCar(car, path, along, st.aside, by, clear, obstacles);
    else target = Math.max(-MAX_ASIDE, Math.min(MAX_ASIDE, by.lat - st.aside >= 0 ? by.lat - clear : by.lat + clear));
  }
  const rate = (target !== 0 ? ASIDE_RATE : BACK_RATE) * dt;
  // Short of a car it has yet to go round it is back in its lane: it goes round one only from there, held by it (G-1799).
  if (st.blocked > PASS_AFTER || by === null || by.o.yaw !== undefined) st.aside += Math.max(-rate, Math.min(rate, target - st.aside));
  return passing ? PASS_SPEED : Infinity;
};
