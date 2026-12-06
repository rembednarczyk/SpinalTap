import { cityRoutes, junctionRoutes, trafficLanes, trafficRoutes } from "./traffic-net";
import type { TrafficRoute } from "./traffic-net";

export * from "./traffic-net";

/**
 * The street's traffic net made (ADR-0115 B3b3b2b): `traffic-net.ts` makes it on first use, and this module makes it
 * on import, as plain arrays, for the simulation's systems, which walk the routes in their hot loops every step
 * (a lazy proxy there costs a few per cent of the step). Importing `@seki/sim` makes the net here (ADR-0115 B3b2a);
 * a module meant to load over the tiles not yet in memory (the crowd's) takes the net from `traffic-net.ts`.
 */
export const TRAFFIC_LANES: readonly TrafficRoute[] = trafficLanes();

/** The lanes joined at the junctions (ADR-0055): each lane on one route. */
export const JUNCTION_ROUTES: readonly TrafficRoute[] = junctionRoutes();

/** The city's routes (T-324, G-989). */
export const CITY_ROUTES: readonly TrafficRoute[] = cityRoutes();

/** The routes the vehicles drive: the city's, the two of Alchemia's P-1 (G-491), linked into the deptak's ring (G-1008). */
export const TRAFFIC_ROUTES: readonly TrafficRoute[] = trafficRoutes();
