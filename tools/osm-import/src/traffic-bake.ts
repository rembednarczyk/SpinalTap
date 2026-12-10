/**
 * The street's traffic net as the game makes it (ADR-0115 B3c5b): the routes (`TRAFFIC_ROUTES`), the lanes they are
 * joined from (`TRAFFIC_LANES`), each route's district (a patrol's beat, `routeDistrict`) and the patrol cars' graph of
 * the lanes (`laneGraph`). It reads the simulation's modules: Node loads it through Vite's module runner over the
 * furniture of the same run (`props-build.ts`, `bakeTraffic`; G-745), the tests directly. `traffic-layer.ts` cuts
 * what it gives into the tiles' `traffic` layer and the table of routes.
 */
import { TRAFFIC_LANES, TRAFFIC_ROUTES, pointAt } from "../../../packages/sim/src/content/traffic";
import { laneGraph } from "../../../packages/sim/src/world/police-lanes";
import { routeDistrict } from "../../../packages/sim/src/world/police-patrol";
import type { TrafficNet } from "./traffic-layer.ts";

/** The whole city's net, made by the game's own code. */
export const trafficNet = (): TrafficNet => {
  const g = laneGraph();
  return {
    routes: TRAFFIC_ROUTES,
    lanes: TRAFFIC_LANES,
    districts: TRAFFIC_ROUTES.map(routeDistrict),
    graph: {
      nodes: g.nodes.map((n) => {
        const p = pointAt(TRAFFIC_ROUTES[n.route]!.points, n.s);
        return { route: n.route, s: n.s, x: p.x, z: p.z };
      }),
      out: g.out.map((es) => es.map((e) => ({ to: e.to, cost: e.cost, length: e.length, arc: e.arc }))),
    },
  };
};
