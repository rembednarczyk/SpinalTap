import type { TrafficRoute } from "./traffic-net";
import { trafficNet } from "./traffic-source";
import type { LaneGraph } from "./lane-graph";

export * from "./traffic-net";

/**
 * The routes the vehicles drive (T-324, G-989): the city's, the two of Alchemia's P-1 (G-491), linked into the deptak's
 * ring (G-1008), in the city's order, as the map tiles hold them (ADR-0115 B3c5c2): the table of routes and the
 * tiles' `traffic` layers through the slot (`traffic-source.ts`), so importing `@seki/sim` makes no net. A route whose
 * tiles are all in is a plain object, the one the import baked from the net made over the whole city
 * (`traffic-net.ts`, `pnpm osm:props`); one short of a tile is a ghost until they come. The simulation's systems walk
 * them in their hot loops as a plain array.
 */
export const TRAFFIC_ROUTES: readonly TrafficRoute[] = trafficNet().routes;

/**
 * What a patrol's beat takes of each route besides its own fields (ADR-0115 B3c5c4, W1): its district and whether it
 * comes back to where it starts, from the table of routes, so the beats are the city's over any of its tiles in.
 */
export const TRAFFIC_DISTRICTS: readonly (string | null)[] = trafficNet().districts;
/** The patrol cars' graph of the lanes (ADR-0116 §4) as the tiles hold it (ADR-0115 B3c6b): every read the city's or an error naming what is not loaded. */
export const LANE_GRAPH: LaneGraph = trafficNet().graph;
export const TRAFFIC_LOOPS: readonly boolean[] = trafficNet().loops;
