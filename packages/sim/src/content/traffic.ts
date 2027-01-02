import type { TrafficRoute, TrafficRow } from "./traffic-net";
import { trafficNet } from "./traffic-source";
import type { LaneGraph } from "./lane-graph";

export * from "./traffic-net";

const net = trafficNet();

/**
 * The routes the vehicles drive (T-324, G-989): the city's, the two of Alchemia's P-1 (G-491), linked into the deptak's
 * ring (G-1008), in the city's order, as the map tiles hold them (ADR-0115 B3c5c2): the table of routes and the
 * tiles' `traffic` layers through the slot (`traffic-source.ts`), so importing `@seki/sim` makes no net. A route whose
 * tiles are all in is a plain object, the one the import baked from the net made over the whole city
 * (`traffic-net.ts`, `pnpm osm:props`); one short of a tile is a ghost until they come. The simulation's systems walk
 * them in their hot loops as a plain array.
 */
export const TRAFFIC_ROUTES: readonly TrafficRoute[] = net.routes;

/**
 * The routes' rows of the table of routes, in the same order (ADR-0115 B3c6b2): plain data, every field of a route but
 * its geometry, and its points' box. The timetables, the patrols' beats and the traffic's look round the player read a
 * route's fields here, so over part of the tiles none of them reads a ghost; its points only on a whole route
 * (the ring holds them whole ahead of the player, ADR-0115 B3c6d2).
 */
export const TRAFFIC_ROWS: readonly TrafficRow[] = net.rows;

/** Whether a route is whole, its geometry readable: over part of the tiles one far off is a ghost (`TrafficNet.whole`). */
export const routeWhole = (route: number): boolean => net.whole(route);

/**
 * What a patrol's beat takes of each route besides its own fields (ADR-0115 B3c5c4, W1): its district and whether it
 * comes back to where it starts, from the table of routes, so the beats are the city's over any of its tiles in.
 */
export const TRAFFIC_DISTRICTS: readonly (string | null)[] = net.districts;
/** The patrol cars' graph of the lanes (ADR-0116 §4) as the tiles hold it (ADR-0115 B3c6b): every read the city's or an error naming what is not loaded. */
export const LANE_GRAPH: LaneGraph = net.graph;
export const TRAFFIC_LOOPS: readonly boolean[] = net.loops;

/**
 * The check a memory of the routes' geometry runs before each use (ADR-0115 B3c8b3b, as `tilesLeftCheck` for the
 * content's): when routes went back to ghosts since its last check (`TrafficNet.left` grew), `drop` is told which
 * routes' geometry it may keep what it made of (`keptSince` that check: whole, and no ghost in between, even if whole
 * again) and lets go of the rest, so a route that left and came back with other pieces is read afresh. Over the whole
 * city nothing leaves and it costs a call.
 */
export const routesLeftCheck = (drop: (kept: (route: number) => boolean) => void): (() => void) => {
  let seen = 0;
  return () => {
    const n = net.left?.() ?? 0;
    if (n === seen) return;
    const since = seen;
    seen = n;
    drop((route) => net.keptSince!(route, since));
  };
};
