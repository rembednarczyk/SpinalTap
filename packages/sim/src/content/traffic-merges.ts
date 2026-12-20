import { type Pt, polylineLength } from "./lublin/roads";
import { MAX_SWERVE, bezier, deepInMap, onCarriageway, swerve, tightest, wayOf } from "./traffic-junctions";
import { type TrafficRoute, pointAt, projectOn } from "./traffic-lane";
import { livingLane } from "./traffic-living";

/**
 * Lanes that end on another street's lanes going their way (G-1597): Aleja Andersa runs south-east into
 * Mełgiewska's eastbound carriageway at 30 degrees, and Mełgiewska's lanes do not split there, so no lane starts by
 * Andersa's ends and the junctions join them into nothing (`traffic-junctions.ts`). In the player's view the first of
 * each lane stood on its end for good, the lane's whole timetable queued behind it and the queue reached back over
 * Mełgiewska's westbound carriageway, 45 m up Andersa, and held that up too. Each such end now merges into the lane
 * beside it along an arc and runs on along it as a guest (`TrafficRoute.then`, as the lanes into the deptak's ring,
 * G-1008). Pattern: a lane graph's successor link, a merge (SUMO's junction internal lane into a lane's middle).
 */

/** An end this near another street's lane runs on into it (m): Andersa's lie 3.9-7.4 m off Mełgiewska's two. */
const MERGE_REACH = 8;
/** Headings within this of each other (cosine) merge; wider apart they cross or turn, the junctions' business (Andersa: 0.82-0.87). */
const MERGE_COS = 0.7;
/** The lane merged into goes on at least this far past the end (m), as a dropped lane's does (`traffic-drops.ts`). */
const GOES_ON = 20;
/** A merge bends no tighter than a lane change does (m). */
const MERGE_RADIUS = 8;
/** How far along the lane merged into its arc may come in (m), tried nearest first. */
const MERGE_ALONG = Array.from({ length: 18 }, (_, k) => 6 + 2 * k);
/** A start this near an end, heading its way, is the end's way on (m), as for a dropped lane. */
const START_AT = 3;

/** The arc from `r`'s end into `o` at arc length `s` of `o` or further, or null. */
const mergeArc = (r: TrafficRoute, o: TrafficRoute, s: number): { arc: Pt[]; at: number } | null => {
  const e = pointAt(r.points, r.length);
  for (const along of MERGE_ALONG) {
    const at = s + along;
    if (o.length - at < GOES_ON) return null;
    const b = pointAt(o.points, at);
    const arc = bezier([e.x, e.z], e, [b.x, b.z], b);
    if (tightest(arc) >= MERGE_RADIUS && swerve(arc) <= MAX_SWERVE && onCarriageway(arc)) return { arc, at };
  }
  return null;
};

/**
 * The routes with each lane end inside the map that has no lane starting by it, but lies by another lane of its use
 * heading its way, merged into that lane: the arc on its end, `then` where it comes in. The nearest pair first, each
 * end and each lane once (Andersa's left lane into Mełgiewska's left one, its right lane into the right one).
 */
export const ontoLanes = (routes: readonly TrafficRoute[]): TrafficRoute[] => {
  const starts = routes.map((r) => pointAt(r.points, 0));
  const pairs: { i: number; j: number; d: number; s: number }[] = [];
  routes.forEach((r, i) => {
    // A living street's lane is a route of its own, neither merging nor merged into (G-1752).
    if (r.use === "deliveries" || livingLane(r) || r.ring || r.then || r.points.length < 2) return;
    const e = pointAt(r.points, r.length);
    if (!deepInMap(e.x, e.z)) return;
    if (starts.some((p, j) => j !== i && routes[j]!.use === r.use && Math.hypot(p.x - e.x, p.z - e.z) < START_AT && p.tx * e.tx + p.tz * e.tz > 0.5)) return;
    routes.forEach((o, j) => {
      if (j === i || o.use !== r.use || o.ring || livingLane(o)) return;
      const q = projectOn(o.points, e.x, e.z);
      const p = pointAt(o.points, q.s);
      if (q.d <= MERGE_REACH && q.s > 0 && o.length - q.s >= GOES_ON && p.tx * e.tx + p.tz * e.tz >= MERGE_COS) pairs.push({ i, j, d: q.d, s: q.s });
    });
  });
  pairs.sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j);
  const out = [...routes];
  const [ended, taken] = [new Set<number>(), new Set<number>()];
  for (const { i, j, s } of pairs) {
    if (ended.has(i) || taken.has(j)) continue;
    const r = routes[i]!;
    const merge = mergeArc(r, routes[j]!, s);
    if (!merge) continue;
    ended.add(i);
    taken.add(j);
    // Its length summed over its points as the tiles' pieces sum it, to the bit (`piecesMeet`).
    const points = [...r.points, ...merge.arc.slice(1)];
    const length = polylineLength(points);
    const arc = [r.length, length] as const;
    const turns = wayOf(pointAt(r.points, r.length), pointAt(routes[j]!.points, merge.at)) === "straight" ? r.turns : [...(r.turns ?? []), arc];
    out[i] = {
      ...r,
      points,
      length,
      arcs: [...(r.arcs ?? []), arc],
      ...(turns ? { turns } : {}),
      then: { route: j, s: merge.at },
    };
  }
  return out;
};
