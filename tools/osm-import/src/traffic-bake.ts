/**
 * The street's traffic net as the game makes it (ADR-0115 B3c5b): the routes (`trafficRoutes`), the lanes they are
 * joined from (`trafficLanes`), each route's district and whether it loops (a patrol's beat, `routeDistrict`, `routeLoops`) and the patrol cars' graph of
 * the lanes (`makeLaneGraph`). It reads the simulation's modules: Node loads it through Vite's module runner over the
 * furniture of the same run (`props-build.ts`, `bakeTraffic`; G-745), the tests directly. `traffic-layer.ts` cuts
 * what it gives into the tiles' `traffic` layer and the table of routes.
 *
 * The routes and lanes are made here from the whole city, never read from the tiles the game reads (ADR-0115 B3c5c2,
 * `TRAFFIC_ROUTES`). The graph is made over `TRAFFIC_ROUTES` (`makeLaneGraph`), never read from the tiles' graph the
 * game reads (ADR-0115 B3c6b): in `pnpm osm:props` the routes of the net the runner makes itself (`own`), in a test the
 * tiles', which the test of the bake holds equal to the routes made here.
 */
import { TRAFFIC_ROUTES } from "../../../packages/sim/src/content/traffic";
import { madeVanTable, pointAt, trafficLanes, trafficRoutes } from "../../../packages/sim/src/content/traffic-net";
import { makeLaneGraph } from "../../../packages/sim/src/content/lane-graph-make";
import { clearOfParked } from "../../../packages/sim/src/content/parked-cars";
import { routeDistrict, routeLoops } from "../../../packages/sim/src/content/traffic-rows";
import type { TrafficNet } from "./traffic-layer.ts";

/** The whole city's net, made by the game's own code. */
export const trafficNet = (): TrafficNet => {
  const g = makeLaneGraph(TRAFFIC_ROUTES, clearOfParked);
  const routes = trafficRoutes();
  return {
    routes,
    lanes: trafficLanes(),
    districts: routes.map(routeDistrict),
    loops: routes.map(routeLoops),
    graph: {
      nodes: g.nodes.map((n) => {
        const p = pointAt(routes[n.route]!.points, n.s);
        return { route: n.route, s: n.s, x: p.x, z: p.z };
      }),
      out: g.out.map((es) => es.map((e) => ({ to: e.to, cost: e.cost, length: e.length, arc: e.arc }))),
    },
  };
};

/** The delivery vans' lines the net's lanes are laid along, made with it (G-2224). */
export const vans = madeVanTable;
