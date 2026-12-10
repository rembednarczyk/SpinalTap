import type { CityDistrictId } from "@seki/core";
import { ROAD_CHAINS } from "./lublin/roads";
import { type TrafficRoute, pointAt } from "./traffic-lane";
import { chainIdsOf } from "./traffic-net";
import { lazy } from "./lazy";

/*
 * What the import writes in a route's row of the table of routes from the whole city (ADR-0115 B3c5b, B3c5c4): its
 * district and whether it comes back to where it starts, the two things a patrol's beat takes from it besides the row's
 * own fields. The game reads them from the table (`TRAFFIC_DISTRICTS`, `TRAFFIC_LOOPS`), never from the streets or the
 * points of the tiles in: a beat's lane may lie on tiles far off. Only the bake and a tool's own net (`own`) call these.
 */

/** A lane whose end lies this close to its start is driven round and round (a turn round at a dead end, a ring) (m). */
export const LOOP_GAP = 15;

/** The chains by their ids (ADR-0115 B3c5a), made once. */
const CHAINS = lazy(() => new Map(ROAD_CHAINS.map((c) => [c.id, c] as const)));

/** The district of a lane: its first street's (the street of its first lane joined at a junction). */
export const routeDistrict = (r: TrafficRoute): CityDistrictId | null => {
  const first = chainIdsOf(r.id)[0];
  return first === undefined ? null : (CHAINS().get(first)?.district ?? null);
};

/** Does a lane come back to where it starts: a ring, or a turn round at a dead end back to the street's mouth? */
export const routeLoops = (r: TrafficRoute): boolean => {
  const [a, b] = [pointAt(r.points, 0), pointAt(r.points, r.length)];
  return r.ring === true || Math.hypot(a.x - b.x, a.z - b.z) < LOOP_GAP;
};
