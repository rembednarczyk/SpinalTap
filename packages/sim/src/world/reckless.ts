import type { GroundSurface } from "@seki/core";
import { TRAFFIC_ROUTES, pointAt } from "../content/traffic";
import { onRoad, surfacesAt } from "../content/lublin/roads";
import { nearestLanePoint } from "./police-lanes";
import type { CarState } from "./vehicle/state";

/*
 * Reckless driving (ADR-0116 stage 8c2): her car on the pavement (off the carriageway, on a pavement, a footway, a square
 * or steps of the map's surfaces) or against its lane's way (on a lane of the graph, heading against it), faster than
 * `RECKLESS_SPEED`. "A continuous moment" is a stretch of her way: so here and `RECKLESS_STRETCH` m back along her
 * velocity, so a wheel over a kerb or a lane crossed is none. No state, so a save keeps nothing of it. Red lights: the
 * city has no traffic lights (the traffic yields at the junctions, ADR-0050), so none.
 */

export type Reckless = "pavement" | "wrongWay";

/** Slower than this (m/s, some 15 km/h) nothing is reckless: parking, edging past. */
export const RECKLESS_SPEED = 4;
/** The stretch of her way it lasts at least (m). */
export const RECKLESS_STRETCH = 5;
/** On a lane: within this of its line (m), half a lane. */
const ON_LANE = 1.75;
/** Against its way: the cosine between her way and the lane's at most this. */
const AGAINST = -0.7;

const PAVEMENT: ReadonlySet<GroundSurface> = new Set<GroundSurface>(["sidewalk", "footway", "square", "steps"]);

const onPavement = (x: number, z: number): boolean => !onRoad(x, z) && surfacesAt(x, z).some((s) => PAVEMENT.has(s));

/** Is (x, z) on a lane of the graph, `(ux, uz)` against its way? */
const againstLane = (x: number, z: number, ux: number, uz: number): boolean => {
  const near = nearestLanePoint(x, z);
  if (!near || near.d > ON_LANE) return false;
  const r = TRAFFIC_ROUTES[near.route]!;
  const [a, b] = [pointAt(r.points, Math.max(0, near.s - 0.5)), pointAt(r.points, Math.min(r.length, near.s + 0.5))];
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  return len > 1e-6 && ((b.x - a.x) * ux + (b.z - a.z) * uz) / len <= AGAINST;
};

/** How her car drives recklessly now, if it does. */
export const recklessOf = (car: Pick<CarState, "pos" | "vel">): Reckless | null => {
  const speed = Math.hypot(car.vel.x, car.vel.z);
  if (speed < RECKLESS_SPEED) return null;
  const [ux, uz] = [car.vel.x / speed, car.vel.z / speed];
  const [bx, bz] = [car.pos.x - ux * RECKLESS_STRETCH, car.pos.z - uz * RECKLESS_STRETCH];
  if (onPavement(car.pos.x, car.pos.z) && onPavement(bx, bz)) return "pavement";
  if (againstLane(car.pos.x, car.pos.z, ux, uz) && againstLane(bx, bz, ux, uz)) return "wrongWay";
  return null;
};
