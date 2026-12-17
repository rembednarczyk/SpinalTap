import type { CityDistrictId } from "@seki/core";
import { MAP_REACH } from "./lublin/map-chunks";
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

/** The district of the map's chunk holding (x, z), the first in the table's order; null off the map. */
const districtAt = (x: number, z: number): string | null => {
  const held = MAP_REACH.near({ minX: x, maxX: x, minZ: z, maxZ: z }, 0).filter((c) => x >= c.bounds.minX && x <= c.bounds.maxX && z >= c.bounds.minZ && z <= c.bounds.maxZ);
  held.sort((a, b) => MAP_REACH.order(a) - MAP_REACH.order(b));
  return held[0]?.district ?? null;
};

/**
 * The district a lane keeps (G-1428): its first street's, if the point halfway along it lies there, else none. A lane
 * out and back turns round halfway, so a dead end's lane whose turn lies in the next district, or a lane that runs on
 * mostly into it, is no beat of the district its first street lies in: a district's beats stay as they were when a
 * district next to it comes in and runs its streets on (Niecała made Cicha and Niecała Krakowskie's longest loops).
 */
export const keptDistrict = <D extends string>(first: D | null, r: Pick<TrafficRoute, "points" | "length">, at: (x: number, z: number) => string | null): D | null => {
  if (first === null) return null;
  const half = pointAt(r.points, r.length / 2);
  return at(half.x, half.z) === first ? first : null;
};

/** The district of a lane: its first street's (the street of its first lane joined at a junction), as `keptDistrict` keeps it. */
export const routeDistrict = (r: TrafficRoute): CityDistrictId | null => {
  const first = chainIdsOf(r.id)[0];
  const district = first === undefined ? null : (CHAINS().get(first)?.district ?? null);
  return keptDistrict(district, r, districtAt);
};

/** Does a lane come back to where it starts: a ring, or a turn round at a dead end back to the street's mouth? */
export const routeLoops = (r: TrafficRoute): boolean => {
  const [a, b] = [pointAt(r.points, 0), pointAt(r.points, r.length)];
  return r.ring === true || Math.hypot(a.x - b.x, a.z - b.z) < LOOP_GAP;
};
