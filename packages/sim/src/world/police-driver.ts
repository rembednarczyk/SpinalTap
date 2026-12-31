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
 * of the street's blocks by their making): it brakes for what stands on its way. Held up by a body (hers,
 * or one lying on the lane), it goes round it as the traffic goes round her (`PASS_AFTER` of
 * `traffic-yield.ts`): its way `aside` metres to the side away from it, until past it, then back.
 * Differences: any body, not hers only (a crew sees what lies on the road), and its car keeps to the
 * way off to the side by its controls, so it leaves a wider room (`PASS_ROOM`) and goes by slowly.
 * What it goes round, and how, is `police-round.ts`'s.
 */

/** Comfortable braking and the sideways acceleration it takes bends at (m/s²): below the car's 9 and 8.5. */
export const BRAKE = 4;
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
export const BEND_STEP = 3;
/**
 * On Tessen's hunt after her car, farther from her than its crew sees (stage 6c), a bend's turn is read over this chord
 * (m), the look-ahead its pursuit steers by at about 10 m/s (`LOOK`): the arc it drives through a corner of the lane's
 * line, not a turn within 3 m. Read each 3 m, Grafa's corners held it to 10 m/s on average and 47 m behind her driving
 * 12 m/s, past its crew's sight (G-1588). On a call it reads each `BEND_STEP`: cutting the corners there took it off
 * the carriageway at Grafa's junctions.
 */
export const CHASE_CHORD = 12;
/** It reads its way this far past its nose standing, its braking way more driving (m). */
export const LOOK_ON = 6;
/** The gap it stops short of what stands on its way (m), and the room it leaves beside it (m). */
export const STOP_GAP = 2.5;
export const SIDE_ROOM = 0.4;
/** The pursuit's gains on the speed: throttle and brake per m/s off. */
const THROTTLE_GAIN = 0.5;
const BRAKE_GAIN = 0.35;
/**
 * The car's turn rate at full stick with the assist (rad/s) and the share of it it has at a standstill, full from `FULL_AT` (m/s): `TESSEN_HOVER`'s yaw.
 * `slide`: how fast its side force stops a slide (1/s, its `lateral.grip`).
 */
const TURN = { rate: 1.5, grip: 0.85 * 8.5, still: 0.35, fullAt: 12, slide: 3.2 } as const;
/**
 * The share of its turn rate the car has at `speed` (m/s), as its yaw gives it (`yawTorque`, `hover.ts`): no more than at a
 * standstill up to 4.2 m/s. Read growing evenly from there (`everAuthority`) it counted on 0.57 of it at 4 m/s, where it has
 * 0.35, turned too little and ran up to 3.8 m wide out of a corner (G-2164, G-2167).
 */
const turnAuthority = (speed: number): number => Math.min(1, Math.max(TURN.still, speed / TURN.fullAt));
/** The share its driver counts on on Tessen's hunt and going round something, as ever: its column, its PIT and the way round are tuned to it. */
const everAuthority = (speed: number): number => TURN.still + (1 - TURN.still) * Math.min(1, speed / TURN.fullAt);

/** How fast it goes by what it goes round (m/s, `police-round.ts`), and how near it then looks along its way (m). */
export const PASS_SPEED = 2;
export const PASS_LOOK = 3;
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
  /** The room it leaves beside it instead of `SIDE_ROOM` (m): a car parked by the street, `PARKED_ROOM` (G-2150). */
  readonly beside?: number;
}

/**
 * Is the car's middle at `p` in the way of obstacle `o` moved on by `t` s: within `room` (m) of its disc, or of its box
 * if it has a heading.
 */
export const meets = (o: Obstacle, p: { x: number; z: number }, t: number, room: number): boolean => {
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
export const extentOn = (o: Obstacle, tx: number, tz: number): { w: number; l: number } => {
  if (o.yaw === undefined) return { w: o.w, l: o.l };
  const along = Math.abs(Math.sin(o.yaw) * tx + Math.cos(o.yaw) * tz);
  const across = Math.sqrt(Math.max(0, 1 - along * along));
  return { w: o.w * along + o.l * across, l: o.l * along + o.w * across };
};

/** Slower than this (m/s) an obstacle stands: it keeps only `SIDE_ROOM` beside it, so two cars waiting for each other move off. */
const MOVING = 1;
/** Is `o` a car standing, or all but? */
export const standing = (o: Obstacle): boolean => o.yaw !== undefined && Math.hypot(o.vx, o.vz) < MOVING;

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

/** An obstacle crosses the way where its heading is more than this off the way's (rad) and less than this off the way back. */
const ACROSS = Math.PI / 6;

/**
 * The room beside its middle line the car keeps from obstacle `o` (m): its half width and `SIDE_ROOM`, or `o.side` for one
 * on the move across the way where the way passes nearest it (into the way at a merge, or over it). A car on the way ahead,
 * followed or coming the other way, keeps the near room: the way there runs along its heading.
 */
const besideRoom = (o: Obstacle, path: LanePath, along: number, ahead: number, halfW: number): number => {
  const v = Math.hypot(o.vx, o.vz);
  if (o.side === undefined || v < MOVING) return halfW + (o.beside ?? SIDE_ROOM);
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
export const offWay = (path: LanePath, s: number, aside: number): { x: number; z: number; tx: number; tz: number } => {
  const p = poseOn(path, s);
  return { x: p.x + p.tz * aside, z: p.z - p.tx * aside, tx: p.tx, tz: p.tz };
};

/** The way's speed at arc length `s` (its route's, m/s). */
export const speedOn = (path: LanePath, s: number): number => {
  const k = path.cum.findIndex((c) => c >= s);
  return path.speeds[k < 0 ? path.speeds.length - 1 : k] ?? 0;
};

/** A piece of the way running back the way the car came is read as this much farther off than it lies (m): two of a street's lanes. */
const FACED = 5;

/**
 * How far along the way (x, z) is: the nearest point of the way within `back` behind and `ahead` past `from` (m). For a car heading `yaw` its
 * way in and out of a turn back at a point, one line, are told apart by which it faces (G-2186).
 */
export const progressOn = (path: LanePath, x: number, z: number, from: number, back = 5, ahead = 30, yaw: number | null = null): number => {
  const { points, cum } = path;
  let best = { s: from, d: Infinity };
  for (let k = 1; k < points.length; k++) {
    if (cum[k]! < from - back) continue;
    if (cum[k - 1]! > from + ahead) break;
    const [a, b] = [points[k - 1]!, points[k]!];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const len2 = dx * dx + dz * dz;
    const t = len2 > 1e-12 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2)) : 0;
    const against = yaw !== null && Math.sin(yaw) * dx + Math.cos(yaw) * dz < 0;
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) + (against ? FACED : 0);
    if (d < best.d) best = { s: cum[k - 1]! + t * (cum[k]! - cum[k - 1]!), d };
  }
  return best.s;
};

/** On a call it takes a turn at this share of the turn rate its stick has (`TURN`): the rest straightens it out of the turn. */
const TURN_SHARE = 0.9;
/** The slowest it takes a turn (m/s), however sharp. */
const CREEP = 1;
/**
 * The fastest it turns along an arc of `curve` (1/m) at `TURN_SHARE` of its turn rate (`turnAuthority`); Infinity on one wide enough
 * that it turns along it at any speed.
 * Never under `CREEP`: aiming at a speed `speedTo` stands at, it stood for good at a turn back within 3 m (Lubartowska, S 621).
 */
const turnSpeed = (curve: number): number => {
  const most = TURN_SHARE * TURN.rate;
  return curve > most / TURN.fullAt ? Math.max(CREEP, (most * TURN.still) / curve) : Infinity;
};

/** The fastest it may drive now and still take the bends ahead, each read over `chord`, at `LATERAL` and stop at the way's end. */
export const bendSpeed = (path: LanePath, along: number, v: number, chord: number, call: boolean): number => {
  let most = Math.sqrt(2 * BRAKE * Math.max(0, path.length - along - PLACE_SHORT));
  const reach = Math.min(path.length - along, 10 + (v * v) / (2 * BRAKE));
  // On a call from the arc it is on, half behind it and half ahead: driving off as soon as the way ahead was straight, still turning,
  // it ran half a metre wide into the pole by Hipoteczna's corner (G-2167).
  for (let k = call ? 0 : 1; k * BEND_STEP <= reach; k++) {
    const d = k === 0 ? BEND_STEP / 2 : k * BEND_STEP;
    // The turn over the chord ending `d` ahead; near the car it reaches back past it, over the arc it is on.
    const prev = poseOn(path, Math.max(0, along + d - chord));
    const p = poseOn(path, along + d);
    const turn = Math.abs(Math.atan2(prev.tx * p.tz - prev.tz * p.tx, prev.tx * p.tx + prev.tz * p.tz));
    if (turn < 1e-3) continue;
    const bend = Math.sqrt((LATERAL * chord) / turn);
    most = Math.min(most, Math.sqrt(bend * bend + 2 * BRAKE * Math.max(0, d - BEND_STEP)));
    // On a call, into a corner sharper than its car turns at that speed (3 Maja's, a radius of 5 m) no faster than it turns,
    // down to it by the corner, what its braking takes to bite reckoned with: it ran wide of it, its stick at the stop (G-2137).
    const corner = call ? turnSpeed(turn / chord) : Infinity;
    if (corner < bend) most = Math.min(most, Math.sqrt(corner * corner + 2 * BRAKE * Math.max(0, d - BEND_STEP - BRAKE_LAG * v)));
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
  const reach = half.z + LOOK_ON + (v * v) / (2 * BRAKE);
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

/** On a call its look-ahead takes it off its way by this much at most (m): a unit is 1.12 m wide to each side, the lane beside may run 2.6 m off (G-1803). */
const CUT = 0.2;
/** The look-ahead is shortened to that in steps of this much (m). */
const LOOK_BACK = 0.5;
/** Turned further than this off its way (rad) it is not out of the corner yet. */
const STRAIGHT = 0.05;

/** How far its car is turned off the way's heading `at` (rad). */
const turnedOff = (car: CarState, at: { readonly tx: number; readonly tz: number }): number => {
  const yaw = attitude(car.q).yaw;
  return Math.abs(Math.atan2(Math.sin(yaw) * at.tz - Math.cos(yaw) * at.tx, Math.sin(yaw) * at.tx + Math.cos(yaw) * at.tz));
};

/**
 * The look-ahead on its way whose straight line leaves the way by `CUT` at most (G-1803), at the least `PASS_LOOK` and what it
 * grows with the speed by past `PASS_SPEED`: the full one round a corner drew it into the queue standing in the lane beside, and
 * into the wall inside the corner. The least one till it is straight out of the corner; then the full one, back to its lane's line gently.
 */
export const lookOn = (car: CarState, path: LanePath, along: number): number => {
  const speed = Math.abs(forwardSpeed(car));
  const least = PASS_LOOK + LOOK.per * Math.max(0, speed - PASS_SPEED);
  const from = poseOn(path, along);
  if (turnedOff(car, from) > STRAIGHT) return least;
  for (let look = lookAhead(speed); look > least; look -= LOOK_BACK) {
    const to = poseOn(path, along + look);
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    const len = Math.max(1e-9, Math.hypot(dx, dz));
    let off = 0;
    for (let d = 1; d < look && off <= CUT; d++) {
      const p = poseOn(path, along + d);
      off = Math.abs((p.x - from.x) * dz - (p.z - from.z) * dx) / len;
    }
    if (off <= CUT) return look;
  }
  return least;
};

/** The way's curve at `along`, half of `BEND_STEP` behind it and half ahead (1/m, to the right). */
export const curveAt = (path: LanePath, along: number): number => {
  const [a, b] = [poseOn(path, along - BEND_STEP / 2), poseOn(path, along + BEND_STEP / 2)];
  return Math.atan2(b.tx * a.tz - b.tz * a.tx, a.tx * b.tx + a.tz * b.tz) / BEND_STEP;
};

/**
 * It steers by the curve it is at this much later (s): its car drives where its nose points only that long after it turns. By the one it was at it drove
 * on straight where a bend began and ended, and with its look-ahead cutting the next one by half a metre it ran 0.8 m wide between two (G-2233, G-2235).
 */
export const TURNS_IN = 1 / TURN.slide;

/** Under this (m/s) which way its car drives says nothing yet; and it is reckoned with up to this much off its nose (rad). */
const CARRIED = { from: 0.5, most: 0.4 } as const;
/**
 * How far off its nose its car drives on a straight way (rad, to its right): a cambered street carries it off sideways, and steering by its nose it kept
 * 0.25 m off its line on Słowikowskiego, into the one it went by there (G-2203). By where it drives it keeps to its line.
 */
const carriedOff = (car: CarState, path: LanePath, along: number): number => {
  const v = forwardSpeed(car);
  if (v < CARRIED.from) return 0;
  const { yaw } = attitude(car.q);
  const off = Math.atan2(car.vel.x * Math.cos(yaw) - car.vel.z * Math.sin(yaw), v) + (v * curveAt(path, along)) / TURN.slide;
  return Math.max(-CARRIED.most, Math.min(CARRIED.most, off));
};

/**
 * The wheel to `target` (pure pursuit, Coulter), within the turn the car has at its speed; also its angle off it (rad). On a
 * call in its lane, on a way of `curve` there (1/m, to the right), it reckons with the turn it has (`turnAuthority`) and with its slide: turning
 * it drives outward of where its nose points, by its turn rate over `TURN.slide` (0.16 rad at 0.5 rad/s).
 */
export const steerAt = (car: CarState, target: { readonly x: number; readonly z: number }, curve: number | null = null, carried = 0): { steer: number; alpha: number } => {
  const speed = Math.abs(forwardSpeed(car));
  const yaw = attitude(car.q).yaw + carried - (speed * (curve ?? 0)) / TURN.slide;
  const want = Math.atan2(target.x - car.pos.x, target.z - car.pos.z);
  const alpha = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
  const dist = Math.max(1, Math.hypot(target.x - car.pos.x, target.z - car.pos.z));
  const rate = (2 * Math.max(speed, 2) * Math.sin(alpha)) / dist;
  const most = Math.min(TURN.rate, TURN.grip / Math.max(3, speed)) * (curve === null ? everAuthority : turnAuthority)(speed);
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

/** Its way turns back at a point where two pieces of it meet at more than this (cosine, 120 degrees); its car is there from `at` short of it to `past` it (m). */
const FOLD = { cos: -0.5, at: 0.5, past: 2 } as const;
/** There it turns on the spot till its point on the way is within this off its nose (rad). */
const TURNED = 0.3;

/**
 * Where its way next turns back at a point, a lane's end into its start (G-2186), within `ahead` of `along` it or `FOLD.past` behind; null with none.
 * A corner of one route into another is an arc and turns by degrees.
 */
export const foldNear = ({ points, cum }: LanePath, along: number, ahead: number): number | null => {
  for (let k = 1; k < points.length - 1 && cum[k]! < along + ahead; k++) {
    if (cum[k]! < along - FOLD.past) continue;
    const [a, b, c] = [points[k - 1]!, points[k]!, points[k + 1]!];
    const [ux, uz, vx, vz] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
    if (ux * vx + uz * vz < FOLD.cos * Math.hypot(ux, uz) * Math.hypot(vx, vz)) return cum[k]!;
  }
  return null;
};

/**
 * The driver's controls this step: the wheel by pure pursuit of the point `LOOK` ahead on the way, as
 * the turn rate the steering assist holds (`hover.ts`: the stick asks for `rate·authority` at most); the
 * speed by the least of `cruise`, the bends ahead (read over `chord`), the way's end and the gap ahead (Gipps: it stops
 * `STOP_GAP` short), by throttle and brake; the air brake on once it should stand. On a `call`, in its lane, it keeps to its
 * line and takes a sharp corner as slowly as it turns (G-1803, G-2137); on the hunt and going round something it drives as ever.
 * On a call in its lane it steers by the way's `curve` (`steerAt`), its line kept or not, by the one it is at `curves` s later; null: by none.
 */
export const pursue = (car: CarState, path: LanePath, along: number, cruise: number, gap: number, aside = 0, chord = BEND_STEP, call = false, curves: number | null = call ? TURNS_IN : null): DriveInput => {
  const v = forwardSpeed(car);
  const speed = Math.abs(v);
  // Going round a body it looks nearer, to be off its way within the room it stopped short of it.
  const look = cruise <= PASS_SPEED ? PASS_LOOK : call ? lookOn(car, path, along) : lookAhead(speed);
  // Where its way turns back at a point it aims at that point till it is there: the one `look` ahead lies by its car or behind it then,
  // its way in and out being one line. Nor is there a curve to steer by.
  const fold = call ? foldNear(path, along, look) : null;
  const there = fold !== null && fold - along <= FOLD.at;
  const aim = fold === null || there ? along + look : fold;
  const end = offWay(path, aim, aside);
  // On a call it aims on past its way's end the way it runs there, to come to rest straight in its lane, not turned at that point.
  const past = call ? Math.max(0, aim - path.length) : 0;
  const to = { ...end, x: end.x + end.tx * past, z: end.z + end.tz * past };
  const at = steerAt(car, to, curves !== null && fold === null ? curveAt(path, along + curves * speed) : null, call && cruise <= PASS_SPEED && fold === null ? carriedOff(car, path, along) : 0);
  const { alpha } = at;
  // It turns there on the spot, its car turning as fast standing as driving slowly (`TURN.still`), with all its stick to a point straight
  // behind it: driving round at 1.3 m/s it ran 4 m wide of its lane, into the bollards by Cicha's end (G-2186).
  const turning = there && Math.abs(alpha) > TURNED;
  const steer = turning && Math.abs(alpha) > Math.PI / 2 ? -Math.sign(alpha) : at.steer;
  let goal = Math.min(cruise, bendSpeed(path, along, speed, chord, call), Math.sqrt(2 * BRAKE * Math.max(0, gap - STOP_GAP)));
  // Facing away from its way (a sharp turn from a standstill): round slowly.
  if (Math.abs(alpha) > 1.2) goal = Math.min(goal, 3);
  if (turning) goal = 0;
  // Nor, on a call, faster than the arc back onto its way and the one it straightens out on there (regulated pure pursuit,
  // Macenski et al. 2023; G-2137): out of a corner, still turned, it read the straight ahead and drove off across the road into the
  // wall there (87 kJ, 3 Maja), and back over its lane into the one on its right.
  if (call) {
    // By its nose: with the slide the wheel reckons with, the nearer it looked the sharper the arc read.
    const curve = Math.max(2 * Math.abs(Math.sin(steerAt(car, to).alpha)), turnedOff(car, to)) / Math.max(1, Math.hypot(to.x - car.pos.x, to.z - car.pos.z));
    goal = Math.min(goal, Math.sqrt(LATERAL / Math.max(1e-9, curve)), turnSpeed(curve));
  }
  return speedTo(v, goal, steer);
};
