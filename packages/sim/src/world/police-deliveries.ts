import { TRAFFIC_ROUTES, projectOn } from "../content/traffic";
import { slice } from "../content/traffic-lane";
import type { LanePoint } from "../content/lane-graph";
import { type LanePath, lanePath } from "./police-lanes";

/*
 * Tessen's car on the delivery vans' streets (ADR-0116 stage 6b2, the user's request of 16.12: "the delivery vans drive
 * in there, so may the police"). The pedestrian streets of the Old Town and the deptak have a route of the vans each
 * (`use: "deliveries"`, ADR-0050), out of the patrol cars' graph: a van comes onto one out of her sight and drives down
 * it. So does a car of the hunt: it comes in on the route `DELIVERY_IN` short of its goal, from the side she does not
 * see, and drives along it at the vans' pace. Pure: the system says which points she sees.
 */

/** How far short of its goal along a delivery route a car comes onto it (m): out of her sight, some 10 s at the route's pace with the siren. */
export const DELIVERY_IN = 60;
/** It never comes in nearer its goal than this (m): a route's end by her is no way in. */
const DELIVERY_LEAST = 15;

type Flat = { readonly x: number; readonly z: number };

/** Is the route one of the delivery vans' (a pedestrian street's)? */
export const isDeliveryRoute = (route: number): boolean => TRAFFIC_ROUTES[route]?.use === "deliveries";

/** The points of the delivery routes within `within` m of (x, z), one a route, the nearest first (the lower route on a tie). */
export const deliveryPointsNear = (x: number, z: number, within: number): (LanePoint & { readonly d: number })[] => {
  const out: (LanePoint & { d: number })[] = [];
  TRAFFIC_ROUTES.forEach((r, route) => {
    if (r.use !== "deliveries") return;
    const q = projectOn(r.points, x, z);
    if (q.d <= within) out.push({ route, s: q.s, d: q.d });
  });
  return out.sort((a, b) => a.d - b.d || a.route - b.route);
};

/**
 * The way in to `goal` on a delivery route: from `DELIVERY_IN` short of it along the route (its end, if nearer, at least
 * `DELIVERY_LEAST` off), down the route or up it, the longer way first, from a point `free` (out of her sight, off the
 * other units); null with none.
 */
export const deliveryWayIn = (goal: LanePoint, free: (p: Flat) => boolean): LanePath | null => {
  const r = TRAFFIC_ROUTES[goal.route]!;
  const ways = [Math.max(0, goal.s - DELIVERY_IN), Math.min(r.length, goal.s + DELIVERY_IN)]
    .filter((s) => Math.abs(s - goal.s) >= DELIVERY_LEAST)
    .sort((a, b) => Math.abs(b - goal.s) - Math.abs(a - goal.s) || a - b);
  for (const from of ways) {
    const points = from < goal.s ? slice(r.points, from, goal.s) : slice(r.points, goal.s, from).reverse();
    const [x, z] = points[0]!;
    if (free({ x, z })) return lanePath(points, points.map(() => r.speed));
  }
  return null;
};
