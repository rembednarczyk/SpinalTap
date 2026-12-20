import { TRAFFIC_ROUTES, pointAt } from "../content/traffic";
import { MAX_UNITS } from "../content/police-reach";
import { type LanePath, lanePointsNear } from "./police-lanes";
import { poseOn, progressOn } from "./police-driver";
import { CHASE_SECONDS, PARK_GAP } from "./police-chase";
import type { PoliceCall } from "./components/police";

/*
 * Where a car of a hunt's row parks (ADR-0116 stage 6b, v1742c): off the crossings and the corners. A place a row
 * gives it (`PARK_GAP` behind the last parked) may lie on a crossing, where the traffic stops before a car with physics
 * for good, or on a corner, where its body stands out across the way; it parks then the nearest metre back that is
 * clear. Pattern: the rule of the road a driver keeps (no parking within a junction or on a bend), as the street's
 * parking spots of a city game lie off its junctions. Pure rules on the lanes' table; a place looked at once per way.
 */

/** No lane across its way runs this near the middle of a car parked on it (m): its half length 2.3 m, a car of the traffic's half width 1 m, and 1.2 m for where it stops off its place. */
export const CROSS_ROOM = 4.5;
/** A lane within this angle of the way (30°, as a cosine) runs along it, its own, one beside it or the other way's: any other crosses it. */
const ALONG = Math.cos(Math.PI / 6);
/** A car parks where its way turns this much at most from its back to its front, a metre past each (rad, 20°): not on a corner. */
export const PARK_BEND = Math.PI / 9;
/** From its middle to a metre past its back and its front (m): `tessen-hover`'s half length 2.3 m and a metre. */
const SPAN = 3.3;

/** Does a car parked `s` m along `path` stand clear: its way turning `PARK_BEND` at most under it, no lane across it within `CROSS_ROOM`? */
export const clearSpot = (path: LanePath, s: number): boolean => {
  const [b, f] = [poseOn(path, s - SPAN), poseOn(path, s + SPAN)];
  if (Math.abs(Math.atan2(b.tx * f.tz - b.tz * f.tx, b.tx * f.tx + b.tz * f.tz)) > PARK_BEND) return false;
  const p = poseOn(path, s);
  return lanePointsNear(p.x, p.z, CROSS_ROOM).every((q) => {
    const r = TRAFFIC_ROUTES[q.route]!;
    const [a, c] = [pointAt(r.points, Math.max(0, q.s - 0.5)), pointAt(r.points, Math.min(r.length, q.s + 0.5))];
    const len = Math.hypot(c.x - a.x, c.z - a.z);
    return len < 1e-6 || Math.abs((c.x - a.x) * p.tx + (c.z - a.z) * p.tz) / len >= ALONG;
  });
};

const SPOTS = new WeakMap<LanePath, Map<number, number>>();

/** The place along `path` a car of a row parks at, given `at` (m): the nearest whole metre at it or back that is clear (`clearSpot`); `at` with none. */
export const rowSpot = (path: LanePath, at: number): number => {
  const key = Math.floor(at);
  let memo = SPOTS.get(path);
  if (!memo) SPOTS.set(path, (memo = new Map()));
  const known = memo.get(key);
  if (known !== undefined) return known;
  let s = key;
  while (s > 0 && !clearSpot(path, s)) s -= 1;
  const spot = s > 0 ? s : at;
  memo.set(key, spot);
  return spot;
};

/**
 * Do the units on calls `a` and `b` line up in one row (G-1778): calls to one place, or both after her (`CHASE_SECONDS`:
 * the hunt's, a pursuit's, a stop's), whose places follow her and part by centimetres to tens of metres among its cars.
 */
export const oneCall = (a: PoliceCall, b: PoliceCall): boolean =>
  (a.seconds === CHASE_SECONDS && b.seconds === CHASE_SECONDS) || (a.at.x === b.at.x && a.at.z === b.at.z);

/** A car parked this near its way's line (m) is on its way: the kerb's 2.4 m (`pullOver`) and the 2.8 m round a body (`goRound`: the crew at its doors). */
export const LINE_SIDE = 5.5;
/** A car of the traffic, or a unit on another call, heading within this of its way (the cosine between them at least) stands in its row: not across it, nor the other way in the lane beside. */
export const ROW_ALONG = 0.7;
/** The row's places: the last `PARK_GAP · MAX_UNITS` of its way, where a car of the traffic standing heads the row (G-1776). */
export const ROW_REACH = PARK_GAP * MAX_UNITS;
/**
 * The places of the row's cars headed by a car of the traffic: from it as far back again (G-1776). The first parked
 * `PARK_GAP` behind a car standing `ROW_REACH` short of the end stands further back than the end's `ROW_REACH`, and the next,
 * not seeing it there, made for the same place, stood 6 m behind it short of its own and was stuck. With none heading it,
 * the end's `ROW_REACH`: a unit parked further back stands at a place of its own.
 */
const LED_REACH = 2 * ROW_REACH;

/**
 * A unit in the row's places: where it stands and, on another call than the car lining up (`oneCall`), which way it
 * heads. One on its own call stands in the row whichever way (from a street across, behind the first ones); one on
 * another only heading its way, as a car of the traffic (G-1778): across it, or the other way, it moved the place up to
 * `ROW_REACH + PARK_GAP` back from the call; one heading its way the cars do not get by (stuck behind it in her sight).
 */
export interface RowUnit {
  readonly x: number;
  readonly z: number;
  readonly yaw?: number;
}

/** A car of the traffic where it stands, which way it heads and how fast it drives (m/s). */
export interface RowCar {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly v: number;
}

/**
 * Where along `path` a car `along` it lines up (stage 6b, v1742 round 2; G-1776): `PARK_GAP` short of the nearest of
 * `units` (the row's cars parked or ahead of it, those on another call heading its way) and of `cars` of the traffic
 * standing in the row's places heading its way, each across its way by `LINE_SIDE` at most and ahead of it, then back
 * off the crossings and the corners (`rowSpot`);
 * Infinity with none. A car of the traffic standing there, pulled over for it or held by the junction ahead, heads the
 * row as one parked: the units park behind it, as a crew parks behind a car stopped by the kerb.
 */
export const rowPlace = (path: LanePath, along: number, units: readonly RowUnit[], cars: readonly RowCar[]): number => {
  let at = Infinity;
  const end = poseOn(path, path.length);
  // Where along the way (x, z) stands, if within `reach` of its end, ahead of the car and by its line; heading its way with `yaw`.
  const inRow = (x: number, z: number, reach: number, yaw?: number): number | null => {
    if (Math.abs(x - end.x) > reach + LINE_SIDE || Math.abs(z - end.z) > reach + LINE_SIDE) return null;
    const a = progressOn(path, x, z, along, 0, path.length - along + 1);
    const on = poseOn(path, a);
    if (yaw !== undefined && Math.sin(yaw) * on.tx + Math.cos(yaw) * on.tz < ROW_ALONG) return null;
    return a > along && path.length - a <= reach && Math.hypot(on.x - x, on.z - z) <= LINE_SIDE ? a : null;
  };
  for (const c of cars) {
    const a = c.v > 0 ? null : inRow(c.x, c.z, ROW_REACH, c.yaw);
    if (a !== null) at = Math.min(at, a - PARK_GAP);
  }
  const reach = at === Infinity ? ROW_REACH : LED_REACH;
  for (const p of units) {
    const a = inRow(p.x, p.z, reach, p.yaw);
    if (a !== null) at = Math.min(at, a - PARK_GAP);
  }
  // Off the crossings and the corners: there the traffic stood before it for good (v1742c).
  return at === Infinity ? at : rowSpot(path, at);
};
