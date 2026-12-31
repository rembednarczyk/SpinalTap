import { type DriveInput, bodySpec } from "@seki/core";
import type { Pt } from "../content/lublin/roads";
import { LINE_ROOM } from "../content/lane-room";
import { BRAKE, BRAKE_LAG, LOOK_ON, type Obstacle, SIDE_ROOM, foldNear, meets, poseOn, speedOn, speedTo, steerAt } from "./police-driver";
import { type LanePath, lanePath } from "./police-lanes";
import { clearOfMap } from "./police-solids";
import { attitude } from "./vehicle/frame";
import { type CarState, forwardSpeed } from "./vehicle/state";

/*
 * Where a unit on a call turns back at a point of its way, turning on the spot (G-2186), with somebody standing there for good
 * (G-2202): its nose swept into her, or it came to rest against her and pushed for as long as she stood. It turns back sooner
 * then, at the last place short of there where its car swings clear, and drives back along the lane its way goes back in.
 * Its way itself is changed, which a save keeps as it is: whoever stood there may walk off half way round.
 */

/** Slower than this (m/s) somebody stands. */
const STANDS = 0.3;
/** Turning on the spot it leaves this much to whoever stands there (m), and to what the map has standing. */
const SWING_ROOM = 0.5;
const SWING_CLEAR = 0.1;
/** It is back in the lane it goes back in this far on past the place beside it (m), along an arc: its car kept to no corner there, but ran a metre wide of it. */
const BACK_ON = 8;
/** Somebody on its way this near the point (m) it would go round, and be aside of its way there, where it does not turn on the spot. */
const NEAR = 8;
/** That lane runs no farther than this off the one it leaves (m): side by side, nothing between them. */
const APART = 3.6;
/**
 * With somebody come up to the point as it stops there (G-2235) it backs up by this much at most (m), as slowly as this (m/s), to where its car swings
 * clear: turning where it stood its nose or its tail swept them along. From this far past that place on it backs up, and while it faces the way it came (cosine).
 * By Plac Zamkowy the nearest such place lies 7.5 m short of the point: where it stopped there it reached it or not by a hand's breadth.
 */
const BACK_UP = { most: 8, speed: 1.5, from: 0.5, facing: 0.5 } as const;
/** Turning on the spot it leaves those standing there this much (m), or with less between them now none, reading its turn by steps of this (rad). */
const SWEEP = { room: 0.1, step: 0.1 } as const;
/**
 * Stood there this long (s) it has no way on (G-2290): longer than those it still gets by itself hold it up, going round one the map leaves no place round
 * from `LAST_RESORT` on (at most 13.8 s, measured). Turning faster than this (rad/s) it is on its way round.
 */
const HELD = { after: 16, turning: 0.1 } as const;
/** It looks for a place by steps of this (m), and reads the way across by as much. */
const STEP = 0.5;

/**
 * Its lane turns round where it turns by more than 120 degrees (cosine) within this much of it (m): an arc tighter than its car
 * turns at the slowest it drives. It drives straight to the arc's top from `before` it, turns there on the spot, and is in the
 * lane back `past` it (m).
 */
const ROUND = { cos: -0.5, within: 4, before: 4, past: 5 } as const;
/**
 * Where its car does not swing clear at the very top it turns as near to it along the arc as it does, by these at most (m), short of it first: at (293, 121)
 * a post stood 0.3 m too near, it drove the arc round at its slowest, ran 3.5 m wide of it and into the wall across the street (G-2291).
 */
const BESIDE_TOP = [0, -0.25, 0.25, -0.5, 0.5, -0.75, 0.75, -1, 1] as const;

/** The top of the next such arc of its lane, all of it within `ahead` of `along` it (m); null with none. */
const topNear = (path: LanePath, along: number, ahead: number): number | null => {
  let [sum, n] = [0, 0];
  for (let s = along + STEP; s <= Math.min(path.length, along + ahead); s += STEP / 2) {
    const [a, b] = [poseOn(path, s - ROUND.within / 2), poseOn(path, s + ROUND.within / 2)];
    if (a.tx * b.tx + a.tz * b.tz < ROUND.cos) [sum, n] = [sum + s, n + 1];
    else if (n > 0) return sum / n;
  }
  return null;
};

/** The place on the way back past `fold` nearest to `p`, looked for as far on as `p` lies short of it and `BACK_ON` (m): its arc length, null with none beside it. */
const besideBack = (path: LanePath, fold: number, back: number, p: { x: number; z: number }): number | null => {
  let best = { s: fold, d: Infinity };
  for (let s = fold + STEP; s <= Math.min(path.length, fold + back + 2 * BACK_ON); s += STEP) {
    const q = poseOn(path, s);
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < best.d) best = { s, d };
  }
  return best.d <= APART ? best.s : null;
};

/** From `p` across to `to` on its way back, along the arc that runs out into it (a quadratic Bézier's), a point each `STEP` or so. */
const arcTo = (path: LanePath, p: { x: number; z: number }, to: number): Pt[] => {
  const q = poseOn(path, to);
  const c = { x: q.x - (q.tx * BACK_ON) / 2, z: q.z - (q.tz * BACK_ON) / 2 };
  const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / STEP);
  return Array.from({ length: n + 1 }, (_, k): Pt => {
    const t = k / n;
    const [a, b, d] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
    return [a * p.x + b * c.x + d * q.x, a * p.z + b * c.z + d * q.z];
  });
};

/** The way as far as `at`, `arc` and on from `to`. */
const across = (path: LanePath, at: number, arc: readonly Pt[], to: number): LanePath => {
  const kept = (is: (s: number) => boolean): number[] => path.cum.flatMap((s, k) => (is(s) ? [k] : []));
  const [there, back] = [kept((s) => s < at - 1e-6), kept((s) => s > to + 1e-6)];
  const speed = speedOn(path, to);
  return lanePath(
    [...there.map((k) => path.points[k]!), ...arc, ...back.map((k) => path.points[k]!)],
    [...there.map((k) => path.speeds[k]!), ...arc.map(() => speed), ...back.map((k) => path.speeds[k]!)],
    path.cost,
  );
};

/**
 * The way with a lane's end that turns round in an arc tighter than a unit's car turns made a point it turns at on the spot (G-2203): driving it round
 * at the slowest it goes it ran 1.8 m wide of it, on Kościuszki into the bollards by the lane back. Only where its car swings `clear`.
 */
const pointed = (path: LanePath, along: number, ahead: number, swing: number, clear: typeof clearOfMap): LanePath => {
  // A point it turns back at reads as such an arc too, the one made here among them.
  const top = foldNear(path, along, ahead + ROUND.within) === null ? topNear(path, along, ahead) : null;
  if (top === null || top - ROUND.before < along || top + ROUND.past > path.length) return path;
  const [p, q] = [poseOn(path, top - ROUND.before), poseOn(path, top + ROUND.past)];
  const m = BESIDE_TOP.map((off) => poseOn(path, top + off)).find((at) => clear(at.x, at.z, swing + SWING_CLEAR));
  if (!m) return path;
  const to = across(path, top - ROUND.before, [[p.x, p.z], [m.x, m.z], [q.x, q.z]], top + ROUND.past);
  // A wider arc's top turns it by less than a point it turns back at: it would read as an arc again and be cut short again, step after step.
  return foldNear(to, top - ROUND.before, ROUND.before + STEP) === null ? path : to;
};

/** A car's box as its middle line: a disc of its half width at each end of it, `yaw` its heading. */
const touches = (at: { x: number; z: number }, yaw: number, half: { x: number; z: number }, o: Obstacle, room: number): boolean =>
  meets({ x: at.x, z: at.z, vx: 0, vz: 0, w: half.x, l: half.z, yaw }, o, 0, room + o.w);

/**
 * Would the car, backing up `far` m to `to` with the heading there (`backUp` steers its tail back onto its lane's line), touch one of the `obstacles`
 * behind it, or come within `room` m of something the map has there (`clear`, G-2272)? Read over the first `read` m of it.
 */
const blockedBehind = (car: CarState, far: number, half: { x: number; z: number }, obstacles: readonly Obstacle[], clear: typeof clearOfMap, to: { x: number; z: number; tx: number; tz: number }, read = far, room = SWING_CLEAR): boolean => {
  const { yaw } = attitude(car.q);
  const [tx, tz] = [Math.sin(yaw), Math.cos(yaw)];
  const behind = obstacles.filter((o) => (o.x - car.pos.x) * tx + (o.z - car.pos.z) * tz < 0);
  const rear = half.z - half.x;
  const [now, then] = [{ x: car.pos.x - tx * rear, z: car.pos.z - tz * rear }, { x: to.x - to.tx * rear, z: to.z - to.tz * rear }];
  for (let d = 0; d <= Math.min(read, far); d += STEP) {
    const t = far > 0 ? d / far : 0;
    const tail = { x: now.x + (then.x - now.x) * t, z: now.z + (then.z - now.z) * t };
    if (behind.some((o) => meets(o, tail, 0, half.x + SWING_CLEAR)) || !clear(tail.x, tail.z, half.x + room)) return true;
  }
  return false;
};

/**
 * The way of `car`, `along` it, as it drives it past those standing where it turns back next: turned back sooner, else as it is, with none
 * of them there or no room for that, short of there or already there. `obstacles`: all on foot or wheels round it; `parked`: the cars parked there;
 * `backed`: how far it has backed up on this drive (m), no more than `BACK_UP.most` in all: before one stepping up to it again and again it backed 29 m (G-2272).
 */
export const turnShort = (car: CarState, lane: LanePath, along: number, obstacles: readonly Obstacle[], parked: () => readonly Obstacle[] = () => [], clear: typeof clearOfMap = clearOfMap, backed = 0): LanePath => {
  const v = Math.max(0, forwardSpeed(car));
  const brakes = (v * v) / (2 * BRAKE) + BRAKE_LAG * v;
  const half = bodySpec(car.model).half;
  const swing = Math.hypot(half.x, half.z);
  const ahead = brakes + 2 * LOOK_ON;
  const path = pointed(lane, along, ahead, swing, clear);
  const fold = foldNear(path, along, ahead);
  if (fold === null) return path;
  const there = obstacles.filter((o) => o.pass && Math.hypot(o.vx, o.vz) < STANDS);
  const free = (p: { x: number; z: number }, room: number): boolean => !there.some((o) => meets(o, p, 0, room));
  /** Is the way itself free of them from `from` to `to`? */
  const open = (from: number, to: number): boolean => {
    for (let s = from; s <= Math.min(path.length, to); s += STEP) if (!free(poseOn(path, s), half.x + SIDE_ROOM)) return false;
    return true;
  };
  if (free(poseOn(path, fold), swing + SWING_ROOM) && open(Math.max(along, fold - NEAR), fold + NEAR)) return path;
  const cars = parked();
  /** Is all that never moves `room` off `p`: the map's and the `parked` cars? */
  const off = (p: { x: number; z: number }, room: number): boolean => clear(p.x, p.z, room) && !cars.some((o) => meets(o, p, 0, room));
  const { yaw } = attitude(car.q);
  /** Nearer than it stops in, it backs up to `p` at `s`: facing the way it came, with nothing behind its car. */
  const backs = (s: number, p: { x: number; z: number; tx: number; tz: number }): boolean => {
    const far = Math.max(0, along - s);
    return Math.sin(yaw) * p.tx + Math.cos(yaw) * p.tz >= BACK_UP.facing && !blockedBehind(car, far, half, [...obstacles, ...cars], clear, p);
  };
  const back = Math.max(STEP, along - Math.max(0, BACK_UP.most - backed));
  for (let s = fold - STEP; s >= back; s -= STEP) {
    const p = poseOn(path, s);
    if (!free(p, swing + SWING_ROOM) || !off(p, swing + SWING_CLEAR)) continue;
    if (s < along + brakes ? !backs(s, p) : !open(along, s)) continue;
    const beside = besideBack(path, fold, fold - s, p);
    if (beside === null || beside + BACK_ON > path.length) continue;
    const arc = arcTo(path, p, beside + BACK_ON);
    if (!arc.every(([x, z]) => free({ x, z }, half.x + SIDE_ROOM) && off({ x, z }, LINE_ROOM))) continue;
    const turned = across(path, s, arc, beside + BACK_ON);
    // In a bend of its lane the arc may leave it by less than a turn back: it would drive round there, wide.
    if (foldNear(turned, s, STEP) !== null) return turned;
  }
  return path;
};

/**
 * The controls of a unit past the point it turns back at (`turnShort` made it one behind it): back to it, and it stands while one of the `obstacles`
 * is behind it there; null with none to back up to, or where it would touch what the map has there: that never leaves, and it turns where it is.
 */
export const backUp = (car: CarState, path: LanePath, along: number, obstacles: readonly Obstacle[], clear: typeof clearOfMap = clearOfMap): DriveInput | null => {
  const fold = foldNear(path, along, STEP);
  if (fold === null) return null;
  const p = poseOn(path, fold - 1e-3);
  const over = (car.pos.x - p.x) * p.tx + (car.pos.z - p.z) * p.tz;
  const { yaw } = attitude(car.q);
  if (over < BACK_UP.from || Math.sin(yaw) * p.tx + Math.cos(yaw) * p.tz < BACK_UP.facing) return null;
  const v = forwardSpeed(car);
  // Its tail runs back onto the line at once: read straight behind it, and a hand's breadth off, a wall it went by held it by Szewska for good.
  const blocked = (who: readonly Obstacle[], map: typeof clearOfMap): boolean => blockedBehind(car, over, bodySpec(car.model).half, who, map, p, STEP, 0);
  if (blocked(obstacles, () => true)) return speedTo(v, 0, 0);
  if (blocked([], clear)) return null;
  // Its nose out to the side it is off that line to: so its tail runs back onto it, where a sloping street carries it off sideways.
  const off = 2 * ((car.pos.x - p.x) * p.tz - (car.pos.z - p.z) * p.tx);
  const { steer } = steerAt(car, { x: car.pos.x + p.tx * LOOK_ON + p.tz * off, z: car.pos.z + p.tz * LOOK_ON - p.tx * off });
  return { throttle: 0, brake: v > -BACK_UP.speed ? 1 : 0, steer, handbrake: false };
};

/**
 * `input` of a unit turning on the spot where its way turns back, by those standing there (G-2235): where it would sweep one along it stands till
 * they are gone. Not the other way round: its box sweeps the whole circle in half a turn, and that way is the longer one.
 */
export const sweepClear = (car: CarState, path: LanePath, along: number, input: DriveInput, obstacles: readonly Obstacle[]): DriveInput => {
  const fold = input.handbrake && input.steer !== 0 ? foldNear(path, along, STEP) : null;
  const there = fold === null ? [] : obstacles.filter((o) => o.pass && o.yaw === undefined && Math.hypot(o.vx, o.vz) < STANDS);
  if (fold === null || there.length === 0) return input;
  const half = bodySpec(car.model).half;
  const { yaw } = attitude(car.q);
  const out = poseOn(path, fold + STEP);
  // Turning to its left lowers its heading.
  const left = (((yaw - Math.atan2(out.tx, out.tz)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  /** Does it turn by `angle` with nobody nearer to it than `SWEEP.room`, one nearer than that already not touched? */
  const clears = (side: number, angle: number): boolean =>
    there.every((o) => {
      const room = touches(car.pos, yaw, half, o, SWEEP.room) ? 0 : SWEEP.room;
      for (let a = SWEEP.step; a < angle + SWEEP.step; a += SWEEP.step) if (touches(car.pos, yaw - side * Math.min(a, angle), half, o, room)) return false;
      return true;
    });
  const side = Math.sign(input.steer);
  return clears(side, side > 0 ? left : 2 * Math.PI - left) ? input : { ...input, steer: 0 };
};

/** Is a unit turning on the spot where its way turns back? It gets on, though it drives nowhere. */
export const turnsBack = (car: CarState, path: LanePath, along: number): boolean => Math.abs(car.ang.y) >= HELD.turning && foldNear(path, along, STEP) !== null;

/**
 * Has a unit on a call, its last step of `dt` s the one, stood another `HELD.after` s of its `stuck` where it turns back, with no way on (G-2290)? Come round
 * by somebody standing there it had one of the traffic before it, come up behind it as it turned: that one waited for it, it for that one, for as long as
 * she stood there. Once in all that time: whether its crew walks on from there is a search of the way on foot, the same each step it stands.
 */
export const heldAtTurn = (path: LanePath, along: number, stuck: number, dt: number): boolean =>
  Math.floor(stuck / HELD.after) > Math.floor(Math.max(0, stuck - dt) / HELD.after) && foldNear(path, along, STEP) !== null;
