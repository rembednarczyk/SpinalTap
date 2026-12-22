import type { MapRouteVm } from "../store/ui-store";
import { svgPoints } from "../store/map-vm";
import { useT } from "../i18n/use-t";

/*
 * The GPS on the maps (ADR-0106): the route as a line along the walks, like the GPS line of an
 * open-world minimap, and the player's own waypoint as a pin. Drawn in world metres; `width` is
 * the line's width in metres at the map's scale, so it keeps its size on screen.
 */

/** The route in world space (y = −z), from the player to the goal. */
export const RouteLine = ({ route, width, prefix }: { route: MapRouteVm; width: number; prefix: string }) => (
  <polyline className={`${prefix}__route ${prefix}__route--${route.to}`} points={svgPoints(route.points)} strokeWidth={width.toFixed(2)} data-testid={`${prefix}-route`} />
);

/** A change to the metro: a ring with an M, `r` metres across its half. */
const Transfer = ({ x, z, r }: { x: number; z: number; r: number }) => (
  <g className="gps-transfer" transform={`translate(${x.toFixed(1)} ${(-z).toFixed(1)}) scale(${r.toFixed(2)})`}>
    <circle r={1} />
    <text fontSize={1.3}>M</text>
  </g>
);

/**
 * The route's metro ride (ADR-0106 stage 2): the walk on from the station got off at, dashed, and an M ring where the
 * walk to the station ends and where the one from the other starts, named in their title. `width` as `RouteLine`'s.
 */
export const RouteMetro = ({ route, width, prefix }: { route: MapRouteVm; width: number; prefix: string }) => {
  const t = useT();
  const metro = route.metro;
  if (!metro) return null;
  const end = route.points.length - 2;
  return (
    <g className={`${prefix}__metro`} data-testid={`${prefix}-route-metro`}>
      <title>{t("map.route.metro", { from: metro.from, to: metro.to })}</title>
      <polyline
        className={`${prefix}__route ${prefix}__route--${route.to} ${prefix}__route--then`}
        points={svgPoints(metro.then)}
        strokeWidth={width.toFixed(2)}
        strokeDasharray={`${(2 * width).toFixed(2)} ${(1.5 * width).toFixed(2)}`}
        data-testid={`${prefix}-route-then`}
      />
      <Transfer x={route.points[end] as number} z={route.points[end + 1] as number} r={2.5 * width} />
      <Transfer x={metro.then[0] as number} z={metro.then[1] as number} r={2.5 * width} />
    </g>
  );
};

/** A pin standing on its point, about 6 units high. */
export const PIN_PATH = "M0 0 C-1.2 -1.6 -2.6 -2.9 -2.6 -4.4 A2.6 2.6 0 0 1 2.6 -4.4 C2.6 -2.9 1.2 -1.6 0 0 Z";

export const WaypointPin = () => (
  <>
    <path className="gps-pin__body" d={PIN_PATH} />
    <circle className="gps-pin__eye" cy={-4.4} r={1} />
  </>
);
