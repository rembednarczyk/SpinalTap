import { VEHICLE_SIZE } from "@seki/core";
import { type Pt, type RoadChain, polylineLength } from "./lublin/roads";
import { roadHalfWidth } from "./traffic-reach";
import { deepInMap } from "./traffic-junctions";
import { pointAt, projectOn, slice } from "./traffic-lane";

/**
 * Where the game's trolleybus network breaks off at a junction inside the map (G-1631): Krakowskie Przedmieście's line,
 * long enough for one since Chopina (ADR-0114), ran into the junction of 3 Maja and Kołłątaja, and no street of the
 * network (`TROLLEY_STREETS`) goes on from there, so neither does its lane. (The plan, §6, has the trolleybuses run on
 * there on batteries, without wires: OSM tags `trolley_wire=no` on Krakowskie and 3 Maja; the network in the game has no
 * battery stretches.) A trolleybus not in her sight drives to its lane's end and is gone there, its front half its length
 * past the end: 8 m short of 3 Maja's axis, the front stood in 3 Maja's lanes, and a
 * car on them met it. The lane now ends, and starts, that far short of the streets it meets there: half the trolleybus
 * and the widest carriageway's half, as a stop line keeps a vehicle out of the crossing street. Where another street of
 * the network, or a roundabout the lines go round, meets the end the network goes on, and the junctions join the lines (G-1614).
 */

/** Half a trolleybus (m): its front past the lane's end, its back before the lane's start. */
const HALF = VEHICLE_SIZE.trolleybus.length / 2;
/** A street within this of a line's end meets it there (m), as a dead end's reach (`traffic-net.ts`). */
const MEETS = 8;
/** Room left between the trolleybus and the crossing carriageway (m). */
const MARGIN = 0.5;
/** The step a lane's end is cut back by (m). */
const STEP = 0.25;

/** How far from a street's end `n` a trolleybus line keeps its lane's end, or 0 where the network goes on or the street meets nobody. */
const keepFrom = (c: RoadChain, all: readonly RoadChain[], n: Pt, onNetwork: (name: string) => boolean): number => {
  if (!deepInMap(n[0], n[1])) return 0;
  const met = all.filter((q) => q !== c && q.use === "cars" && q.name !== c.name && projectOn(q.points, n[0], n[1]).d < MEETS);
  if (met.length === 0 || met.some((q) => onNetwork(q.name))) return 0;
  return HALF + Math.max(...met.map((q) => Math.max(roadHalfWidth(q, 1), roadHalfWidth(q, -1)))) + MARGIN;
};

/** The street's end nearest a lane's end point. */
const nearestEnd = (c: RoadChain, p: Pt): Pt => {
  const [a, b] = [c.points[0]!, c.points[c.points.length - 1]!];
  return Math.hypot(a[0] - p[0], a[1] - p[1]) <= Math.hypot(b[0] - p[0], b[1] - p[1]) ? a : b;
};

/** A trolleybus lane of street `c` with its ends kept clear of the streets where the network breaks off. */
export const trolleyLineEnds = (pts: Pt[], c: RoadChain, all: readonly RoadChain[], onNetwork: (name: string) => boolean): Pt[] => {
  const len = polylineLength(pts);
  const away = (s: number, n: Pt) => {
    const p = pointAt(pts, s);
    return Math.hypot(p.x - n[0], p.z - n[1]);
  };
  const first = nearestEnd(c, pts[0]!);
  const last = nearestEnd(c, pts[pts.length - 1]!);
  const [kf, kl] = [keepFrom(c, all, first, onNetwork), keepFrom(c, all, last, onNetwork)];
  let a = 0;
  while (kf > 0 && a < len && away(a, first) < kf) a += STEP;
  let b = len;
  while (kl > 0 && b > a && away(b, last) < kl) b -= STEP;
  return a === 0 && b === len ? pts : slice(pts, a, b);
};
