import { type TrafficRoute, pointAt } from "../../../packages/sim/src/content/traffic-lane";

/**
 * A car lane (trolleybuses too) that ends inside the map with no way on (`lane-dead-end`): its vehicles stop there and
 * wait while the player watches. A way on is a lane of its use starting within `MEET` of its end, its way, or the lane
 * its end runs on into (`then`: a link into a ring, G-1008, or a merge into another lane's middle, G-1597) going on
 * right there, its way: Aleja Andersa's lanes end on Mełgiewska's, where none starts. Pattern: a lane graph's dead-end
 * query (SUMO's netcheck of edges without successors).
 */

/** A way on starts this near the end (m). */
const MEET = 3;
/** And heads within 60 degrees of its way. */
const SAME_WAY = 0.5;

type End = { readonly x: number; readonly z: number; readonly tx: number; readonly tz: number };

const goesOn = (e: End, p: End): boolean => Math.hypot(p.x - e.x, p.z - e.z) < MEET && p.tx * e.tx + p.tz * e.tz > SAME_WAY;

/**
 * The ends of `lanes` (no deliveries) with no way on, where `inside` holds (more than 6 m inside the map): `all` the
 * routes the lanes' `then` count in.
 */
export const laneDeadEnds = (lanes: readonly TrafficRoute[], all: readonly TrafficRoute[], inside: (x: number, z: number) => boolean): { readonly route: TrafficRoute; readonly x: number; readonly z: number }[] => {
  const starts = lanes.map((r) => ({ r, p: pointAt(r.points, 0) }));
  return lanes.flatMap((r) => {
    if (r.ownWay) return [];
    const e0 = pointAt(r.points, 0);
    // A ring (south of the deptak, T-324) goes on from its end at its own start.
    const last = r.points[r.points.length - 1]!;
    if (r.ring && Math.hypot(e0.x - last[0], e0.z - last[1]) < 1e-6) return [];
    const e = pointAt(r.points, r.length);
    if (!inside(e.x, e.z)) return [];
    if (starts.some(({ r: o, p }) => o !== r && o.use === r.use && goesOn(e, p))) return [];
    const into = r.then && all[r.then.route];
    if (into && into !== r && into.use === r.use && goesOn(e, pointAt(into.points, r.then!.s))) return [];
    return [{ route: r, x: e.x, z: e.z }];
  });
};
