import { bodySpec } from "@seki/core";
import type { Pt } from "../content/lublin/roads";
import { LINE_ROOM } from "../content/lane-room";
import { BRAKE, BRAKE_LAG, LOOK_ON, type Obstacle, SIDE_ROOM, foldNear, meets, poseOn, speedOn } from "./police-driver";
import { type LanePath, lanePath } from "./police-lanes";
import { clearOfMap } from "./police-solids";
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
/** It looks for a place by steps of this (m), and reads the way across by as much. */
const STEP = 0.5;

/**
 * Its lane turns round where it turns by more than 120 degrees (cosine) within this much of it (m): an arc tighter than its car
 * turns at the slowest it drives. It drives straight to the arc's top from `before` it, turns there on the spot, and is in the
 * lane back `past` it (m).
 */
const ROUND = { cos: -0.5, within: 4, before: 4, past: 5 } as const;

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
  const [p, m, q] = [poseOn(path, top - ROUND.before), poseOn(path, top), poseOn(path, top + ROUND.past)];
  if (!clear(m.x, m.z, swing + SWING_CLEAR)) return path;
  const to = across(path, top - ROUND.before, [[p.x, p.z], [m.x, m.z], [q.x, q.z]], top + ROUND.past);
  // A wider arc's top turns it by less than a point it turns back at: it would read as an arc again and be cut short again, step after step.
  return foldNear(to, top - ROUND.before, ROUND.before + STEP) === null ? path : to;
};

/**
 * The way of `car`, `along` it, as it drives it past those standing where it turns back next: turned back sooner, else as it is, with none
 * of them there or no room for that, short of there or already there. `obstacles`: all on foot or wheels round it; `parked`: the cars parked there.
 */
export const turnShort = (car: CarState, lane: LanePath, along: number, obstacles: readonly Obstacle[], parked: () => readonly Obstacle[] = () => [], clear: typeof clearOfMap = clearOfMap): LanePath => {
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
  for (let s = fold - STEP; s >= along + brakes; s -= STEP) {
    const p = poseOn(path, s);
    if (!free(p, swing + SWING_ROOM) || !off(p, swing + SWING_CLEAR)) continue;
    if (!open(along, s)) continue;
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
