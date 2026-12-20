import { ROAD_CHAINS } from "./lublin/roads";
import type { TrafficRoute } from "./traffic-lane";
import { lazy } from "./lazy";

/**
 * The living streets' lanes (strefa zamieszkania, art. 2 pkt 16 PoRD; the user's decision of 20.12, G-1752). Cars and
 * patrols drive them at walking pace, the walkers on the whole width going first (art. 11 ust. 4): a vehicle stops short
 * of a body in its way on every lane (`lookAhead`), and here the crowd's lanes run down the street (`crowd.ts`).
 */

/**
 * A living street's cruising speed (m/s): 15 km/h, so a car hurrying after its timetable (`HURRY`, 1.3 times) stays
 * under the zone's 20 km/h (5.56 m/s, art. 20 ust. 2 PoRD); not under a turn's `LINK_SPEED` (4 m/s), the slowest
 * speed of the patrols' ways, whose cuts every police budget reads (`speedsOf`).
 */
export const LIVING_SPEED = 4.2;

/** The chains of the living streets, by id. */
const LIVING_CHAINS = lazy((): ReadonlySet<string> => new Set(ROAD_CHAINS.flatMap((c) => (c.kind === "living_street" && c.use === "cars" ? [c.id] : []))));

/**
 * Does a lane drive a living street? Such a lane is a route of its own, never joined to another street's at a junction,
 * dropped onto one or merged into it: a route has one timetable's speed, and a living street's in it would slow the
 * whole route (Świętoduska's 937 m from 7.95 to 5.6 m/s, the patrols' ways back past their cut), or the street's limit
 * would go by at the route's (G-1752). The patrols' graph links it at the junctions all the same (`lane-graph-make.ts`).
 */
export const livingLane = (r: Pick<TrafficRoute, "id">): boolean => [...r.id.matchAll(/#([^#:]+):/g)].some((m) => LIVING_CHAINS().has(m[1]!));
