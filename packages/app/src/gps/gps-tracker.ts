import type { MapRouteGoal, MapRouteVm } from "@seki/ui";
import { type GpsRoute, findRoute } from "./route";
import type { WalkGrid } from "./walk-grid";
import { cityWalkGrid } from "./walk-pages";

/**
 * The GPS route as the HUD shows it (ADR-0106): searched again only when the goal moves or the
 * player strays off it, as car navigation re-routes, and cut each frame to what is left from the
 * player on. Returns the previous object while nothing visible changed, so the store stays quiet.
 */

export interface GpsGoal {
  readonly x: number;
  readonly z: number;
  readonly to: MapRouteGoal;
}

interface Point {
  readonly x: number;
  readonly z: number;
}

/** Closer to the goal than this the route is done (m). */
export const ARRIVED = 8;
/** The goal moves the route only past this grid (m): a character walking about its spot keeps it. */
const GOAL_SNAP = 4;
/** Farther than this from the route the player has left it (m). */
export const OFF_ROUTE = 6;
/** A new search for a strayed player, or one with no way found, only after walking this far from the last (m). */
const RESEARCH_AFTER = 4;
/** The player's end of the shown route moves in steps of this (m). */
const PLAYER_SNAP = 1;

const snap = (v: number, step: number) => Math.round(v / step) * step;

/** Where on the route the player is: the segment nearest to them, and how far off it they stand. */
const nearestSegment = (pts: readonly number[], p: Point): { seg: number; dist: number } => {
  let best = { seg: 0, dist: Infinity };
  for (let k = 0; k + 3 < pts.length; k += 2) {
    const ax = pts[k] as number;
    const az = pts[k + 1] as number;
    const dx = (pts[k + 2] as number) - ax;
    const dz = (pts[k + 3] as number) - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / l2)) : 0;
    const d = Math.hypot(ax + t * dx - p.x, az + t * dz - p.z);
    if (d < best.dist) best = { seg: k / 2, dist: d };
  }
  return best;
};

/** The route from the player on: their snapped spot, then the corners after the segment they walk. */
const remaining = (route: GpsRoute, p: Point, to: MapRouteGoal): MapRouteVm => {
  const { seg } = nearestSegment(route.points, p);
  const points = [snap(p.x, PLAYER_SNAP), snap(p.z, PLAYER_SNAP), ...route.points.slice(2 * (seg + 1))];
  let length = 0;
  for (let k = 2; k + 1 < points.length; k += 2) length += Math.hypot((points[k] as number) - (points[k - 2] as number), (points[k + 1] as number) - (points[k - 1] as number));
  return { points, length: snap(length, 10), to };
};

const sameRoute = (a: MapRouteVm | null, b: MapRouteVm): boolean => a !== null && a.to === b.to && a.length === b.length && a.points.length === b.points.length && a.points.every((v, i) => v === b.points[i]);

/** A tracker over `grid` (Lublin's, built on the first route, by default). */
export const createGpsTracker = (grid: () => WalkGrid = cityWalkGrid) => {
  let route: GpsRoute | null = null;
  let goalKey: string | null = null;
  let searchedFrom: Point | null = null;
  let shown: MapRouteVm | null = null;
  const search = (from: Point, goal: GpsGoal) => {
    route = findRoute(grid(), from, goal);
    searchedFrom = { x: from.x, z: from.z };
  };
  return (player: Point | null, goal: GpsGoal | null): MapRouteVm | null => {
    if (!player || !goal || Math.hypot(goal.x - player.x, goal.z - player.z) < ARRIVED) {
      route = null;
      goalKey = null;
      shown = null;
      return null;
    }
    const key = `${goal.to}:${snap(goal.x, GOAL_SNAP)}:${snap(goal.z, GOAL_SNAP)}`;
    const walked = searchedFrom ? Math.hypot(player.x - searchedFrom.x, player.z - searchedFrom.z) : Infinity;
    if (key !== goalKey) {
      goalKey = key;
      search(player, goal);
    } else if (walked >= RESEARCH_AFTER && (!route || nearestSegment(route.points, player).dist > OFF_ROUTE)) {
      search(player, goal);
    }
    if (!route) {
      shown = null;
      return null;
    }
    const next = remaining(route, player, goal.to);
    if (!sameRoute(shown, next)) shown = next;
    return shown;
  };
};
