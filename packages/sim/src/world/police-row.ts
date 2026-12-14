import { TRAFFIC_ROUTES, pointAt } from "../content/traffic";
import { type LanePath, lanePointsNear } from "./police-lanes";
import { poseOn } from "./police-driver";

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
