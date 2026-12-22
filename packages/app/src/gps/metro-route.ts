import type { MetroStationId } from "@seki/core";
import { METRO_ENTRANCE_SITES, metroStationSite } from "@seki/sim";
import { type GpsRoute, type RouteSteps, areaOf, nearestOpenSteps, routeSteps } from "./route";
import type { WalkGrid } from "./walk-grid";

/**
 * The GPS route across the map's islands (ADR-0106 stage 2): the docks (Nabrzeże and W-3) have no way on foot from the
 * rest of the city, so a route there walks to the metro, rides it and walks on from the station got off at, the way
 * a city's navigation hands over from the walk to public transport at a stop (Google Maps' transit directions). Both
 * ends in one area of the walking grid, or either without one, take the walk of stage 1 as it is (`routeSteps`). Ends
 * in two areas take the entrance of the player's area nearest to her in a straight line and the entrance of another
 * station in the goal's area nearest to the goal; each entrance's area is read nearest first, so mostly one page more
 * is painted. No station on either island: no route, as before.
 */

/** An entrance of a station the route may walk to (`METRO_ENTRANCE_SITES`), by its pavilion's middle. */
export interface MetroStop {
  readonly station: MetroStationId;
  /** The station's name, Lublin's own in every language. */
  readonly name: string;
  readonly x: number;
  readonly z: number;
}

/** The metro ride of a route: where it is taken and left, and the walk from there to the goal. */
export interface GpsTransfer {
  readonly board: MetroStop;
  readonly alight: MetroStop;
  /** The walk from `alight` to the goal, flat `[x0, z0, …]`. */
  readonly then: readonly number[];
  /** Its length (m). */
  readonly thenLength: number;
}

/** A GPS route: the walk from the player (to the station, with a ride), and the ride, if any. */
export interface GpsLegs extends GpsRoute {
  readonly metro?: GpsTransfer;
}

/** Every station entrance on the map, from the simulation's plan (no entrance built). */
export const METRO_STOPS: readonly MetroStop[] = METRO_ENTRANCE_SITES.map((e) => ({ station: e.station, name: metroStationSite(e.station).name, x: e.spot.x, z: e.spot.z }));

/** The stop of `area` nearest to `near` (its entrance's open cell in that area), skipping the station `not`; null if none. */
function* stopIn(grid: WalkGrid, stops: readonly MetroStop[], area: number, near: { x: number; z: number }, not: MetroStationId | null): RouteSteps<MetroStop | null> {
  const order = stops.filter((s) => s.station !== not).sort((a, b) => Math.hypot(a.x - near.x, a.z - near.z) - Math.hypot(b.x - near.x, b.z - near.z));
  for (const s of order) {
    const cell = yield* nearestOpenSteps(grid, s.x, s.z);
    if (cell >= 0 && areaOf(grid, cell) === area) return s;
  }
  return null;
}

/** The area of the open cell nearest to a point: 0 when unknown, -1 with no open cell near it. */
function* areaNear(grid: WalkGrid, p: { x: number; z: number }): RouteSteps<number> {
  const cell = yield* nearestOpenSteps(grid, p.x, p.z);
  return cell < 0 ? -1 : areaOf(grid, cell);
}

/** The GPS route from `from` to `to` on `grid` as steps: on foot in one area, else on foot to the metro and from it; null without a way. */
export function* gpsRouteSteps(grid: WalkGrid, from: { x: number; z: number }, to: { x: number; z: number }, stops: readonly MetroStop[] = METRO_STOPS): RouteSteps<GpsLegs | null> {
  const a = yield* areaNear(grid, from);
  const b = yield* areaNear(grid, to);
  if (a <= 0 || b <= 0 || a === b) return yield* routeSteps(grid, from, to);
  const board = yield* stopIn(grid, stops, a, from, null);
  if (!board) return null;
  const alight = yield* stopIn(grid, stops, b, to, board.station);
  if (!alight) return null;
  const walk = yield* routeSteps(grid, from, board);
  if (!walk) return null;
  const then = yield* routeSteps(grid, alight, to);
  if (!then) return null;
  return { points: walk.points, length: walk.length + then.length, metro: { board, alight, then: then.points, thenLength: then.length } };
}
