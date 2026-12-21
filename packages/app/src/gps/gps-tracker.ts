import type { ClockPort } from "@seki/core";
import type { MapRouteGoal, MapRouteMetroVm, MapRouteVm } from "@seki/ui";
import { type GpsLegs, METRO_STOPS, type MetroStop, gpsRouteSteps } from "./metro-route";
import { type RouteSteps, WAIT } from "./route";
import type { WalkGrid } from "./walk-grid";
import { cityWalkGrid } from "./walk-pages";

/**
 * The GPS route as the HUD shows it (ADR-0106): searched again only when the goal moves or the
 * player strays off it, as car navigation re-routes, and cut each frame to what is left from the
 * player on. Returns the previous object while nothing visible changed, so the store stays quiet.
 * A route with a metro ride (stage 2, `metro-route.ts`) is cut and watched only on its walk to the station: the walk
 * from the station got off at stays whole, and a player off the walk has it searched again, to another station maybe.
 *
 * With a clock the search runs in a slice of each frame (ADR-0115 B3: Time Slicing, the Update
 * Method of Nystrom's "Game Programming Patterns", as the engine's `LanePlanner` plans the drones'
 * ways), and the route shown before stays until the new one is found: the first route into a part
 * of the city the grid has not painted yet paints its pages over frames, not in one that stalls.
 * It stays only while the player keeps to it: one moved off it (a teleport) sees no route until the
 * new one, not a straight line across the city to the old one. `reset` (a new game, a load, no goal) forgets
 * the route and the search under way, and lets go of the tiles its pages waiting hold (ADR-0115 B3c8d3); so does a search
 * that ended (B3c8d3b, v1740): a page still waiting then is one of a search given up for another goal (or one failed
 * beside it), which no search may ask for again. Without a clock (tests, tools) a search ends in the frame it starts.
 * A step waiting for the map's tiles of a page (ADR-0115 B3c7) ends the frame's slice: the search goes on in a later
 * frame, once they came. With a clock only the frame's own call (`work`) runs the search, so the HUD synced again
 * within a frame (a wait, a menu) adds no slice (uwaga 3 of the verification of #1391).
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

/** The search's slice of a frame (ms), or this share of a slow one (a weak phone's), at most 12.5 ms. */
const SLICE_MS = 4;
const SLICE_SHARE = 0.05;
/** A gap longer than this is no frame but a pause (a tab in the background, a breakpoint): the usual slice after it (ms). */
const GAP_MS = 250;

/** The search's slice of a frame `frameMs` long; it always takes a step a frame, so a slow one still gets on. */
export const gpsSlice = (frameMs: number): number => (frameMs > GAP_MS ? SLICE_MS : Math.max(SLICE_MS, SLICE_SHARE * frameMs));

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

/** The route's metro ride as the HUD shows it (ADR-0106 stage 2), made once per route so a frame's route keeps it. */
const metroVm = (route: GpsLegs): MapRouteMetroVm | undefined => route.metro && { from: route.metro.board.name, to: route.metro.alight.name, then: route.metro.then };

/** The route from the player on: their snapped spot, then the corners after the segment they walk (to the station, with a ride). */
const remaining = (route: GpsLegs, p: Point, to: MapRouteGoal, metro: MapRouteMetroVm | undefined): MapRouteVm => {
  const { seg } = nearestSegment(route.points, p);
  const points = [snap(p.x, PLAYER_SNAP), snap(p.z, PLAYER_SNAP), ...route.points.slice(2 * (seg + 1))];
  let length = 0;
  for (let k = 2; k + 1 < points.length; k += 2) length += Math.hypot((points[k] as number) - (points[k - 2] as number), (points[k + 1] as number) - (points[k - 1] as number));
  if (!metro) return { points, length: snap(length, 10), to };
  return { points, length: snap(length + (route.metro?.thenLength ?? 0), 10), to, metro };
};

const sameRoute = (a: MapRouteVm | null, b: MapRouteVm): boolean => a !== null && a.to === b.to && a.metro === b.metro && a.length === b.length && a.points.length === b.points.length && a.points.every((v, i) => v === b.points[i]);

/** A search under way: its steps, where it starts and the goal it leads to. */
interface Job {
  readonly steps: RouteSteps<GpsLegs | null>;
  readonly from: Point;
  readonly to: MapRouteGoal;
  /** The grid it searches: the one whose pages' holds it lets go of once it ends. */
  readonly grid: WalkGrid;
}

/** The route for the player and goal of a frame (`work`: the frame's own call, which runs the search); `reset` forgets the route and the search under way. */
export type GpsTracker = ((player: Point | null, goal: GpsGoal | null, work?: boolean) => MapRouteVm | null) & { readonly reset: () => void };

/**
 * A tracker over `grid` (Lublin's, built on the first route, by default), its searches in slices of `clock`'s frames when given one,
 * its routes across the map's islands through the metro's `stops` (none: on foot only, as stage 1).
 */
export const createGpsTracker = (grid: () => WalkGrid = cityWalkGrid, clock: ClockPort | null = null, stops: readonly MetroStop[] = METRO_STOPS): GpsTracker => {
  let route: GpsLegs | null = null;
  /** The shown route's metro ride, the same object while the route is. */
  let routeMetro: MapRouteMetroVm | undefined;
  let routeTo: MapRouteGoal | null = null;
  /** Where the shown route was searched from: inside a building it starts at the nearest open cell, metres off. */
  let routeFrom: Point | null = null;
  let goalKey: string | null = null;
  let searchedFrom: Point | null = null;
  let shown: MapRouteVm | null = null;
  let job: Job | null = null;
  let lastFrame: number | null = null;
  /** A search ran on the grid: a reset lets go of what its pages waiting hold (B3c8d3), without building the grid before. */
  let searched = false;
  const drop = () => {
    job?.steps.return(null);
    job = null;
  };
  const reset = () => {
    drop();
    if (searched) grid().release?.();
    route = null;
    routeMetro = undefined;
    routeTo = null;
    routeFrom = null;
    goalKey = null;
    searchedFrom = null;
    shown = null;
    lastFrame = null;
  };
  const search = (from: Point, goal: GpsGoal) => {
    drop();
    searched = true;
    searchedFrom = { x: from.x, z: from.z };
    const g = grid();
    job = { steps: gpsRouteSteps(g, from, goal, stops), from: searchedFrom, to: goal.to, grid: g };
  };
  /** The player keeps to the route: on it, or still where it was searched from. */
  const keepsTo = (r: GpsLegs, from: Point, p: Point) => nearestSegment(r.points, p).dist <= OFF_ROUTE || Math.hypot(p.x - from.x, p.z - from.z) <= OFF_ROUTE;
  /** Runs the search under way for this frame's slice (to its end without a clock); the route once it ends. */
  const advance = (work: boolean) => {
    if (clock && !work) return;
    const now = clock?.now() ?? 0;
    const frame = lastFrame === null ? 0 : now - lastFrame;
    lastFrame = now;
    if (!job) return;
    const until = clock ? now + gpsSlice(frame) : Infinity;
    for (;;) {
      const s = job.steps.next();
      if (s.done) {
        route = s.value;
        routeMetro = route ? metroVm(route) : undefined;
        routeTo = job.to;
        routeFrom = job.from;
        // The search ended: what the pages still waiting hold is no search's under way (its own pages are painted or failed).
        job.grid.release?.();
        job = null;
        return;
      }
      if (s.value === WAIT || (clock && clock.now() >= until)) return;
    }
  };
  const track = (player: Point | null, goal: GpsGoal | null, work = true): MapRouteVm | null => {
    if (!player || !goal || Math.hypot(goal.x - player.x, goal.z - player.z) < ARRIVED) {
      reset();
      return null;
    }
    const key = `${goal.to}:${snap(goal.x, GOAL_SNAP)}:${snap(goal.z, GOAL_SNAP)}`;
    const walked = searchedFrom ? Math.hypot(player.x - searchedFrom.x, player.z - searchedFrom.z) : Infinity;
    if (key !== goalKey) {
      goalKey = key;
      search(player, goal);
    } else if (!job && walked >= RESEARCH_AFTER && (!route || nearestSegment(route.points, player).dist > OFF_ROUTE)) {
      search(player, goal);
    }
    advance(work);
    // Until a new search ends the route found before stays, to the goal it was found for, while the player keeps to it.
    if (!route || !routeTo || !routeFrom || (job && !keepsTo(route, routeFrom, player))) {
      shown = null;
      return null;
    }
    const next = remaining(route, player, routeTo, routeMetro);
    if (!sameRoute(shown, next)) shown = next;
    return shown;
  };
  return Object.assign(track, { reset });
};
