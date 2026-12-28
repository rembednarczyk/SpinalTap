import { TrafficLayers } from "./lublin/traffic-layers";
import { type TilePieces, type TrafficNet, type TrafficSource, trafficSource } from "./lublin/traffic-slot";
import { lazy } from "./lazy";
import { LaneGraph } from "./lane-graph";
import { boxOf } from "./lane-graph-make";
import type { TrafficRoute, TrafficRow } from "./traffic-lane";
import { trafficRoutes } from "./traffic-net";
import { routeDistrict, routeLoops } from "./traffic-rows";

/**
 * The traffic's net the game reads (ADR-0115 B3c5c2): the routes and their pieces from the map tiles, through the slot
 * the boot, the tests' setup or a tool filled (`traffic-slot.ts`). The game's import makes no net: `TRAFFIC_ROUTES` is
 * the reader's routes, and the readers of the lanes near a point (the parked cars, the crowd, the barriers) take the
 * pieces of the tiles near it. Only a tool that bakes the tiles makes the net itself (`own`), in its own module graph,
 * as the whole city made it before (`traffic-net.ts`): its routes as one piece each, every one near any point.
 */

/** The rows of the whole city's routes: their fields as they are, their points' own box. */
const rowsOf = (routes: readonly TrafficRoute[]): TrafficRow[] =>
  routes.map((r) => {
    const b = boxOf(r);
    return {
      id: r.id,
      street: r.street,
      use: r.use,
      length: r.length,
      speed: r.speed,
      vehicles: r.vehicles,
      ...(r.ring ? { ring: r.ring } : {}),
      ...(r.then ? { then: r.then } : {}),
      ...(r.ownWay ? { ownWay: r.ownWay } : {}),
      ...(r.models ? { models: r.models } : {}),
      box: [b.minX, b.minZ, b.maxX, b.maxZ] as const,
    };
  });

/** What a tool that makes the net itself has for the patrol cars' graph: the bake makes that with the parked cars, laid off this net (`makeLaneGraph` in `traffic-bake.ts`). */
const noGraph = (): never => {
  throw new Error("the patrol cars' graph read off a tool's own net: `traffic-bake.ts` makes it");
};

/** The rows' graph without its nodes: every read of one is an error. */
const bareGraph = (rows: readonly TrafficRow[]): LaneGraph =>
  new LaneGraph({
    get nodes() {
      return noGraph();
    },
    get out() {
      return noGraph();
    },
    rows,
    whole: () => true,
    missing: () => "",
    version: 0,
  });

/** The net made from the whole city, as one piece a route. */
const wholeNet = (routes: readonly TrafficRoute[]): TrafficNet => {
  const all: readonly TilePieces[] = [{ id: "", pieces: routes.map((r, route) => ({ route, points: r.points })) }];
  const rows = rowsOf(routes);
  const graph = lazy(() => bareGraph(rows));
  return {
    routes,
    rows,
    whole: () => true,
    districts: routes.map(routeDistrict),
    loops: routes.map(routeLoops),
    tilesNear: () => all,
    get graph() {
      return graph();
    },
  };
};

const own = lazy(() => wholeNet(trafficRoutes()));
const fromDisk = new WeakMap<TrafficSource, TrafficNet>();

/** The net of the slot: the reader the game opened, the one made over the disk's files on first use, or a tool's own. */
export const trafficNet = (): TrafficNet => {
  const source = trafficSource();
  if ("net" in source) return source.net;
  if ("own" in source) return own();
  let net = fromDisk.get(source);
  if (!net) {
    net = new TrafficLayers(source.tiles.index, source.tiles.table, source.tiles.layers);
    fromDisk.set(source, net);
  }
  return net;
};

/**
 * Something made of a tile's pieces (a grid of its segments), once a tile, the first time a reader near it asks: kept by
 * the tile's pieces, so a tile come in again (B3c8) is made again.
 */
export const perTilePieces = <T>(make: (t: TilePieces) => T): ((t: TilePieces) => T) => {
  const cache = new WeakMap<TilePieces, T>();
  return (t) => {
    let v = cache.get(t);
    if (v === undefined) {
      v = make(t);
      cache.set(t, v);
    }
    return v;
  };
};
