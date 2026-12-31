import { bodySpec } from "@seki/core";
import { onRoad } from "../content/lublin/roads";
import { inBuilding } from "../content/lublin/places";
import { BODY_ROOM, BRAKE, LOOK_ON, type Obstacle, PASS_LOOK, PASS_SPEED, SIDE_ROOM, STOP_GAP, extentOn, gapAhead, meets, offWay, poseOn, progressOn, standing } from "./police-driver";
import type { LanePath } from "./police-lanes";
import { ROUND_MAX, oneWayBeside } from "./police-one-way";
import type { overIsClear } from "./police-solids";
import { attitude } from "./vehicle/frame";
import { type CarState, forwardSpeed } from "./vehicle/state";

/*
 * What a patrol car's driver (`police-driver.ts`) goes round on its way, and how far aside: a body as the traffic goes round
 * her (G-1164), and what stands there for good, another unit on its call (G-1799), a wreck, a car nobody drives (G-1802).
 * Such a car it goes round as the traffic goes round a wreck (`traffic-wrecks.ts`), on its left only, where nobody drives the
 * other way (`mayRound`) and the way round is free; else it waits behind it.
 */

/** The traffic's going round her (`traffic-yield.ts`, `traffic-drive.ts`): held up this long (s), as far aside as this (m), at these rates (m/s). */
const PASS_AFTER = 2.5;
const MAX_ASIDE = 2.8;
const ASIDE_RATE = 1.2;
const BACK_RATE = 0.6;
/** Room it leaves a body going round it (m): a car driven by its controls cuts in a little. */
const PASS_ROOM = 0.9;
/** And no less than this where the map leaves it no more (G-2234): `gapAhead` keeps `SIDE_ROOM` beside it, and stopped it there with less. */
const PASS_LEAST = 0.6;
/**
 * Held up this long (s) by somebody the map leaves it no place round, it goes round them all the same, as on the hunt, at `PASS_SPEED` (G-2234): standing
 * till they left, it never came to its call past her, on Słowikowskiego before its hood.
 */
const LAST_RESORT = 10;
/** Held up: standing still within this much of the gap it stops short of (m). */
const HELD_SLACK = 2;

/** How it goes round a body on its way: its way's offset to the side (m, right of it as the traffic's `lanePose`) and how long a body has held it up (s). */
export interface GoingRound {
  aside: number;
  blocked: number;
}

/** The way round is read each this many metres: each metre, in a bend, what it met beside the wreck it had not read before it set off (G-1802). */
const ROUND_STEP = 0.25;
/** It is tried further aside in steps of this much (m). */
const ASIDE_STEP = 0.1;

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
  const reach = half.z + LOOK_ON + BODY_ROOM + (v * v) / (2 * BRAKE);
  const here = poseOn(path, along);
  let near: Passed | null = null;
  for (const o of obstacles) {
    if (!o.pass) continue;
    const straight = (o.x - here.x) * here.tx + (o.z - here.z) * here.tz;
    // Across the way where it is (the way bends): a car's place along it, read straight ahead it was over a metre off in a bend (G-1802).
    const fwd = o.yaw === undefined || straight <= 0 ? straight : progressOn(path, o.x, o.z, along, 0, reach + o.l + (o.room ?? 0) + 5) - along;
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
  return edgeOnRoad(path, along - half.z, by.fwd + by.l + 2 * half.z, () => c - half.x);
};

/** Is the line `edge(f)` m to the right of the way on the carriageway from `from` along it for `length` m (`f`: m from there)? */
const edgeOnRoad = (path: LanePath, from: number, length: number, edge: (f: number) => number): boolean => {
  for (let f = 0; f <= length; f += ROUND_STEP) {
    const p = offWay(path, from + f, edge(f));
    if (!onRoad(p.x, p.z) || inBuilding(p.x, p.z)) return false;
  }
  return true;
};

/**
 * Past the car it goes round it needs this much of its lane to come back into, up to the next one waiting in it (m): it is
 * back in it half way there. With less it stopped beside that one or behind it in the other lane.
 */
const BACK_ROOM = 30;
/** How far it drives till it is back in its lane from `c` (m): its way at `BACK_RATE` driving at `PASS_SPEED`, its car `PASS_LOOK` behind it. */
const wayBack = (c: number): number => (Math.abs(c) * PASS_SPEED) / BACK_RATE + PASS_LOOK;
/** The way bends sharply where it turns by more than this within `BACK_ROOM` (rad): Grafa into the roundabout by 1.4, elsewhere under 0.3. */
const SHARP = 0.8;

/** Does the way bend sharply within `room` m from `from`, a bend and back too? */
const bends = (path: LanePath, from: number, room: number): boolean => {
  const a = poseOn(path, from);
  for (let d = 1; d <= room; d++) {
    const b = poseOn(path, from + d);
    if (a.tx * b.tx + a.tz * b.tz < Math.cos(SHARP)) return true;
  }
  return false;
};

/**
 * The obstacles as a unit on `path` reads them: a car standing for good on it one to go round only where nobody drives the
 * other way beside its lane by the map (`oneWayBeside`), from where its tail stands behind it to `BACK_ROOM` past it, back in its
 * lane well before (G-1802, G-2135), and within `ROUND_MAX` aside. It stops short of that one with room to turn out, as of a
 * body; of any other as ever.
 */
export const mayRound = (path: LanePath, along: number, half: { x: number; z: number }, obstacles: readonly Obstacle[]): Obstacle[] =>
  obstacles.map((o) => {
    if (!o.pass || o.yaw === undefined) return o;
    // Not on the way so near, it is not read by it now, nor are the streets there.
    const s = progressOn(path, o.x, o.z, along, BACK_ROOM, 2 * BACK_ROOM);
    const at = poseOn(path, s);
    if (Math.hypot(o.x - at.x, o.z - at.z) > BACK_ROOM) return o;
    const room = Math.max(o.room ?? 0, BODY_ROOM);
    const { w, l } = extentOn(o, at.tx, at.tz);
    const aside = half.x + w + PASS_ROOM - ((o.x - at.x) * at.tz - (o.z - at.z) * at.tx);
    const may = aside <= ROUND_MAX && oneWayBeside(path, s - l - room - STOP_GAP - 2 * half.z, s + l + half.z + BACK_ROOM);
    return may ? { ...o, room } : { ...o, pass: false };
  });

/**
 * May it come back into its lane past `by` from `c`, at `PASS_SPEED` at the slowest (G-1802): its left side on the carriageway, and
 * no sharp bend there? Aside inside a bend, or turned out of it to come back, it ran wide onto the pavement across the road;
 * and with a queue before the roundabout it stood in the other lane.
 */
const backInLane = (car: CarState, path: LanePath, along: number, by: Passed, c: number): boolean => {
  const half = bodySpec(car.model).half;
  const [end, perMetre] = [along + by.fwd + by.l + half.z, BACK_RATE / PASS_SPEED];
  return !bends(path, end, BACK_ROOM) && edgeOnRoad(path, end, -c / perMetre, (f) => c + f * perMetre - half.x);
};

/**
 * Coming back slowly it straightens out over the last of it (m), down to this share of `BACK_RATE`: turned to its lane yet, it
 * ran a metre to its right as it drove off, into one waiting beside it before the roundabout (G-1802).
 */
const STRAIGHTEN = 0.7;
const LAST_RATE = 0.1;

/** Driving off as it comes back it runs up to this much further out than its way there (m): in Słowikowskiego's bend, into the post by its left kerb (19 kJ). */
const WIDE = 1;

/** Does it go by what the map has there (`mapClear`), kept `c` m aside of its way for `ahead` m? Read by steps of `ASIDE_STEP`. */
const mapLeaves = (mapClear: typeof overIsClear, path: LanePath, along: number, ahead: number, c: number): boolean => mapClear(path, along, ahead, Math.round(c / ASIDE_STEP) * ASIDE_STEP);

/**
 * May it drive off yet as it comes back into its lane from `aside`: no sharp bend ahead, its outer side on the carriageway, for
 * `BACK_ROOM` and what it takes to brake, nor on a call (`mapClear`) something the map has as near to its way there as it runs `WIDE`?
 */
const clearToDriveOff = (car: CarState, path: LanePath, along: number, aside: number, mapClear: typeof overIsClear | null): boolean => {
  const v = forwardSpeed(car);
  const room = BACK_ROOM + (v * v) / (2 * BRAKE);
  if (mapClear && !mapLeaves(mapClear, path, along, BACK_ROOM, aside + Math.sign(aside) * WIDE)) return false;
  return !bends(path, along, room) && edgeOnRoad(path, along, room, () => aside + Math.sign(aside) * bodySpec(car.model).half.x);
};

/**
 * Does `o` stand in its lane past `by`, nearer than `BACK_ROOM`, or would it, braking at `BRAKE` now (a queue at the lights,
 * and one driving up to its end: it went round, the queue filled the room and it stood beside it, G-1802)?
 */
const onWayBack = (path: LanePath, along: number, by: Passed, halfW: number, o: Obstacle): boolean => {
  const fwd = progressOn(path, o.x, o.z, along, 0, by.fwd + by.l + BACK_ROOM + 2 * o.l) - along;
  if (fwd < by.fwd) return false;
  const p = poseOn(path, along + fwd);
  const { w, l } = extentOn(o, p.tx, p.tz);
  const v = Math.max(0, o.vx * p.tx + o.vz * p.tz);
  return fwd - l + (v * v) / (2 * BRAKE) < by.fwd + by.l + BACK_ROOM && Math.abs((o.x - p.x) * p.tz - (o.z - p.z) * p.tx) < halfW + w + SIDE_ROOM;
};

/** Is `o` on the way round to `end` ahead, `c` to its right, now or by when the car is there at `PASS_SPEED`; read from `at`, `from` m ahead on the way? */
const inWayRound = (o: Obstacle, at: { x: number; z: number; tx: number; tz: number }, from: number, half: { x: number; z: number }, c: number, end: number): boolean => {
  const { w, l } = extentOn(o, at.tx, at.tz);
  const [dx, dz] = [o.x - at.x, o.z - at.z];
  if (Math.abs(dx * at.tz - dz * at.tx - c) >= half.x + w + SIDE_ROOM) return false;
  const fwd = from + dx * at.tx + dz * at.tz;
  const to = fwd + (o.vx * at.tx + o.vz * at.tz) * ((end + half.z) / PASS_SPEED);
  return Math.max(fwd, to) > -half.z - l && Math.min(fwd, to) < end + l;
};

/**
 * The offset `left` it needs round `by`, or as much more as it takes for the way that far aside to clear it: in a bend that way
 * runs nearer to it than its side tells, and held by it there it stood in the lane beside (G-1802). Past `ROUND_MAX` with none.
 */
const clearOf = (path: LanePath, along: number, by: Passed, left: number, half: { x: number; z: number }): number => {
  // Past it as far on as it is read standing beside it (`gapAhead`): the way may turn round it there.
  const end = by.fwd + by.l + half.z + LOOK_ON;
  const clears = (c: number): boolean => {
    for (let f = 0; f <= end; f += ROUND_STEP) if (meets(by.o, offWay(path, along + f, c), 0, half.x + SIDE_ROOM)) return false;
    return true;
  };
  let c = left;
  while (c >= -ROUND_MAX && !clears(c)) c -= ASIDE_STEP;
  return c;
};

/**
 * Is the way round `by` on its left, `c` m to the right of the way (c < 0), free (G-1799, as the traffic's round a wreck):
 * the car's left side on the carriageway from its tail to past `by`, and no other obstacle beside that way (`SIDE_ROOM`)
 * on it now or in the time it takes to go by at `PASS_SPEED` (one coming the other way, or one coming up behind it), and
 * its lane past it to come back into (`backInLane`, `onWayBack`). Free on past `by` till it is back in its lane (`wayBack`), its
 * nose and the gap it stops at beyond; one standing in the lane beside there, or
 * coming up behind in it, it met on its way back (G-1802, Grafa: 4.5-8.4 kJ).
 */
const wayRoundFree = (car: CarState, path: LanePath, along: number, by: Passed, c: number, obstacles: readonly Obstacle[]): boolean => {
  if (!roundOnRoad(car, path, along, by, c) || !backInLane(car, path, along, by, c)) return false;
  const half = bodySpec(car.model).half;
  const end = by.fwd + by.l + half.z;
  const back = end + wayBack(c) + half.z + STOP_GAP;
  const here = poseOn(path, along);
  for (const o of obstacles) {
    if (o === by.o) continue;
    if (!o.pass && onWayBack(path, along, by, half.x, o)) return false;
    if (inWayRound(o, here, 0, half, c, end)) return false;
    // Farther on read along the way, not straight ahead: the way bends (G-1802).
    const s = progressOn(path, o.x, o.z, along, path.length, path.length);
    if (standing(o) && s - along <= end) continue;
    if (s > 0 && s < path.length && inWayRound(o, poseOn(path, s), s - along, half, c, back)) return false;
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
  const left = clearOf(path, along, by, by.lat - clear, bodySpec(car.model).half);
  // Aside already (round it, or round a body just before it): on round it while the carriageway has room for it there.
  if (aside < 0) return roundOnRoad(car, path, along, by, Math.max(-ROUND_MAX, left)) ? Math.max(-ROUND_MAX, left) : 0;
  return Math.abs(left) <= ROUND_MAX && wayRoundFree(car, path, along, by, left, obstacles) ? left : 0;
};

/** How far right of its way its car is (m), and how far right of it it is turned (its sine). */
export const offIts = (car: CarState, path: LanePath, along: number): { side: number; turned: number } => {
  const p = poseOn(path, along);
  const yaw = attitude(car.q).yaw;
  return { side: (car.pos.x - p.x) * p.tz - (car.pos.z - p.z) * p.tx, turned: Math.sin(yaw) * p.tz - Math.cos(yaw) * p.tx };
};

/** Turned no further to its lane than this (sine) it is straight in it: driving off sooner it ran up to 1.8 m past it to its right. */
const STRAIGHT = 0.1;

/**
 * Is it on its way back from the lane on its left, past a car it went round there, that one behind its tail on the way: its
 * way out there yet, or, no further on than it takes (`wayBack`, and `LOOK_ON` to straighten out), its car, which follows it?
 */
const backFromCar = (st: GoingRound, car: CarState, path: LanePath, along: number, obstacles: readonly Obstacle[]): boolean => {
  const { side, turned } = offIts(car, path, along);
  if (st.aside >= 0 && side >= 0 && turned <= STRAIGHT) return false;
  const half = bodySpec(car.model).half;
  const most = st.aside < 0 ? BACK_ROOM : wayBack(ROUND_MAX) + LOOK_ON;
  return obstacles.some((o) => {
    if (!o.pass || o.yaw === undefined) return false;
    const s = progressOn(path, o.x, o.z, along, 2 * BACK_ROOM, 0);
    const p = poseOn(path, s);
    const { w, l } = extentOn(o, p.tx, p.tz);
    const past = along - s - half.z - l;
    return past > 0 && past < most && Math.abs((o.x - p.x) * p.tz - (o.z - p.z) * p.tx) - w < half.x + SIDE_ROOM;
  });
};

/**
 * The gap ahead on its way `aside` (`gapAhead`). On its way back from the lane on its left its car is further out than
 * its way: what stands before it there holds it too, or it drove off past one into its side (G-1802).
 */
export const gapRound = (st: GoingRound, car: CarState, path: LanePath, along: number, obstacles: readonly Obstacle[], lag = 0): number => {
  const gap = gapAhead(car, path, along, obstacles, st.aside, lag);
  if (!backFromCar(st, car, path, along, obstacles)) return gap;
  return Math.min(gap, gapAhead(car, path, along, obstacles, Math.min(st.aside, offIts(car, path, along).side), lag));
};

/**
 * How far aside it goes round the body `by`: on the side away from it as it stands now (once aside, it keeps that side), as far as it takes. On a call only
 * where its car goes by what the map has standing there (`mapClear`, null on the hunt), else on the other side, else nearer to them; with no such place it
 * stays where it is (G-2234: it drove into the lamp by Szkolna's corner) till `last` (`LAST_RESORT`).
 */
const roundBody = (car: CarState, path: LanePath, along: number, aside: number, by: Passed, mapClear: typeof overIsClear | null, last: boolean): number => {
  const half = bodySpec(car.model).half;
  const side = by.lat - aside >= 0 ? -1 : 1;
  const at = (to: number, room: number): number => by.lat + to * (half.x + by.w + room);
  const most = (c: number): number => Math.max(-MAX_ASIDE, Math.min(MAX_ASIDE, c));
  if (!mapClear) return most(at(side, PASS_ROOM));
  // Till its tail is past them; on its way back into its lane it slows down for what is there (`besideSpeed`).
  const clear = (c: number): boolean => mapLeaves(mapClear, path, along, by.fwd + by.l + half.z, c);
  for (const room of [PASS_ROOM, PASS_LEAST]) {
    const near = most(at(side, room));
    if (clear(near)) return near;
    const far = at(-side, room);
    if (aside === 0 && Math.abs(far) <= MAX_ASIDE && clear(far)) return far;
  }
  return last ? most(at(side, PASS_ROOM)) : aside;
};

/**
 * One step of going round a body or a car parked on its way (the traffic's `PASS_AFTER`): held up by one `PASS_AFTER` s
 * (standing short of it, with nothing else nearer on its way), its way steps aside as far as it takes to leave
 * `PASS_ROOM`, away from a body, round a car as `roundCar` says, and stays there till past it; then back onto the way.
 * The most it may drive meanwhile (m/s): `PASS_SPEED` going by, coming back from round a car, and coming back where it may
 * not drive off yet; else Infinity. `mapClear`: `roundBody`'s.
 */
export const goRound = (st: GoingRound, car: CarState, path: LanePath, along: number, obstacles: readonly Obstacle[], dt: number, mapClear: typeof overIsClear | null = null): number => {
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
    if (by.o.yaw !== undefined) target = roundCar(car, path, along, st.aside, by, bodySpec(car.model).half.x + by.w + PASS_ROOM, obstacles);
    else target = roundBody(car, path, along, st.aside, by, mapClear, st.blocked > LAST_RESORT);
  }
  const tight = !passing && st.aside !== 0 && !clearToDriveOff(car, path, along, st.aside, mapClear);
  const past = !passing && backFromCar(st, car, path, along, obstacles);
  const back = tight ? BACK_RATE * Math.min(1, LAST_RATE + Math.abs(st.aside) / STRAIGHTEN) : BACK_RATE;
  const rate = (target !== 0 ? ASIDE_RATE : back) * dt;
  // Short of a car it has yet to go round it is back in its lane: it goes round one only from there, held by it (G-1799).
  if (st.blocked > PASS_AFTER || by === null || by.o.yaw !== undefined) st.aside += Math.max(-rate, Math.min(rate, target - st.aside));
  return passing || tight || past ? PASS_SPEED : Infinity;
};
