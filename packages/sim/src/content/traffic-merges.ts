import { type Pt, polylineLength } from "./lublin/roads";
import { LINE_ROOM, lineClear } from "./lane-room";
import { MAX_SWERVE, bezier, deepInMap, onCarriageway, swerve, tightest, wayOf } from "./traffic-junctions";
import { type TrafficRoute, pointAt, projectOn, slice } from "./traffic-lane";

/**
 * Lanes that end on another street's lanes going their way (G-1597): Aleja Andersa runs south-east into
 * Mełgiewska's eastbound carriageway at 30 degrees, and Mełgiewska's lanes do not split there, so no lane starts by
 * Andersa's ends and the junctions join them into nothing (`traffic-junctions.ts`). In the player's view the first of
 * each lane stood on its end for good, the lane's whole timetable queued behind it and the queue reached back over
 * Mełgiewska's westbound carriageway, 45 m up Andersa, and held that up too. Each such end now merges into the lane
 * beside it along an arc and runs on along it as a guest (`TrafficRoute.then`, as the lanes into the deptak's ring,
 * G-1008). Pattern: a lane graph's successor link, a merge (SUMO's junction internal lane into a lane's middle).
 *
 * So does a lane whose way on is another route's start, where the junctions cut a chain too long for its vehicles' ids,
 * and a side street's lane at a T-junction, whose street meets the other's square on: it turns into the lane beside it
 * (G-2288: 41 ends in the city centre a car stood on for good in her sight, Słowikowskiego's with a patrol behind it).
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
/** An end this near another street's lane turns into it (m): across the oncoming lane of a street of two, 10.2 m at Jasna by Chopina. */
const TURN_REACH = 10.5;
/** A turn bends no tighter than this (m): a car's own circle is over 5 m at its outer wheel. */
const TURN_RADIUS = 4;
/** A trolleybus's turn bends no tighter than this (m): a 12 m bus's own circle, 10.5-12 m at its front corner. */
const TROLLEY_TURN_RADIUS = 8;
/** Most a turn may swing the other way (rad): more, and it reaches over the oncoming lane before it turns. */
const TURN_SWERVE = 0.1;
/** How far back from its end a turn may start, and how far along the lane it may come in (m). */
const TURN_CUTS = [0, 1, 2, 3, 4, 5, 6];
const TURN_ALONG = Array.from({ length: 11 }, (_, k) => 2 + k);
/** The two together, the turn that gives up the least of its own lane first, of those the one that comes in soonest. */
const TURN_TRIES = TURN_CUTS.flatMap((cut) => TURN_ALONG.map((along) => [cut, along] as const));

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

/** Is a vehicle's way along `arc` clear of the map's solids (a bollard on Niecała's corner)? The parked cars keep off the lanes themselves. */
const clearOfSolidsAlong = (arc: readonly Pt[]): boolean => lineClear((d) => pointAt(arc, d), polylineLength(arc), LINE_ROOM, () => true);

/** The turn out of `r` by its end into `o` by arc length `s` of `o`, or null. */
const turnArc = (r: TrafficRoute, o: TrafficRoute, s: number): { arc: Pt[]; cut: number; at: number } | null => {
  const radius = r.use === "trolley" ? TROLLEY_TURN_RADIUS : TURN_RADIUS;
  for (const [cut, along] of TURN_TRIES) {
    const at = s + along;
    if (o.length - at < GOES_ON || cut > r.length / 3) continue;
    const e = pointAt(r.points, r.length - cut);
    const b = pointAt(o.points, at);
    if (!wayOf(e, b)) continue;
    const arc = bezier([e.x, e.z], e, [b.x, b.z], b);
    if (tightest(arc) >= radius && swerve(arc) <= TURN_SWERVE && onCarriageway(arc) && clearOfSolidsAlong(arc)) return { arc, cut, at };
  }
  return null;
};

/** `r` up to `cut` m short of its end, then along `arc` and on along route `j` from `at`. Its length is summed over its points as the tiles' pieces sum it, to the bit (`piecesMeet`). */
const runningOn = (r: TrafficRoute, cut: number, arc: readonly Pt[], turning: boolean, j: number, at: number): TrafficRoute => {
  const own = cut > 0 ? slice(r.points, 0, r.length - cut) : r.points;
  const from = cut > 0 ? polylineLength(own) : r.length;
  const points = [...own, ...arc.slice(1)];
  const length = polylineLength(points);
  const range = [from, length] as const;
  const turns = turning ? [...(r.turns ?? []), range] : r.turns;
  return { ...r, points, length, arcs: [...(r.arcs ?? []), range], ...(turns ? { turns } : {}), then: { route: j, s: at } };
};

/** The ends of `routes` with nowhere to go on to inside the map, each with the lanes of its use within `reach` it may go on along, nearest first. */
const openEnds = (routes: readonly TrafficRoute[], reach: number, may: (cos: number) => boolean): { i: number; j: number; d: number; s: number }[] => {
  const pairs: { i: number; j: number; d: number; s: number }[] = [];
  routes.forEach((r, i) => {
    if (r.use === "deliveries" || r.ring || r.then || r.points.length < 2) return;
    const e = pointAt(r.points, r.length);
    if (!deepInMap(e.x, e.z)) return;
    routes.forEach((o, j) => {
      if (j === i || o.use !== r.use || o.ring) return;
      const q = projectOn(o.points, e.x, e.z);
      const p = pointAt(o.points, q.s);
      if (q.d <= reach && o.length - q.s >= GOES_ON && may(p.tx * e.tx + p.tz * e.tz)) pairs.push({ i, j, d: q.d, s: q.s });
    });
  });
  return pairs.sort((a, b) => a.d - b.d || a.i - b.i || a.j - b.j);
};

/**
 * The routes with each lane end inside the map that lies by another lane of its use heading its way merged into that lane:
 * the arc on its end, `then` where it comes in. The nearest pair first, each end and each lane once (Andersa's left lane
 * into Mełgiewska's left one, its right lane into the right one). Then each lane's end still left by a lane it can turn
 * into, turned into the nearest one it can (`turnArc`), two side by side into one where there is no other. A trolleybus turns
 * so only into another trolleybus line: Aleja Tysiąclecia's westbound one, on batteries (plan §6), ended on Lubartowska's
 * northbound lanes, under its wires again, and the first of it stood there in the cars' way (G-2326).
 */
export const ontoLanes = (routes: readonly TrafficRoute[]): TrafficRoute[] => {
  const out = [...routes];
  const taken = new Set<number>();
  for (const { i, j, s } of openEnds(routes, MERGE_REACH, (cos) => cos >= MERGE_COS)) {
    if (out[i]!.then || taken.has(j)) continue;
    const [r, o] = [routes[i]!, routes[j]!];
    const merge = mergeArc(r, o, s);
    if (!merge) continue;
    taken.add(j);
    const turning = wayOf(pointAt(r.points, r.length), pointAt(o.points, merge.at)) !== "straight";
    out[i] = runningOn(r, 0, merge.arc, turning, j, merge.at);
  }
  // Read off the routes as they came, so a turn leads to where its lane was, and its order changes none of them.
  for (const { i, j, s } of openEnds(routes, TURN_REACH, (cos) => cos < MERGE_COS)) {
    if (out[i]!.then) continue;
    const turn = turnArc(routes[i]!, routes[j]!, s);
    if (turn) out[i] = runningOn(routes[i]!, turn.cut, turn.arc, true, j, turn.at);
  }
  return out;
};
