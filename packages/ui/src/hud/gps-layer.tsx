import type { MapRouteVm } from "../store/ui-store";
import { svgPoints } from "../store/map-vm";

/*
 * The GPS on the maps (ADR-0106): the route as a line along the walks, like the GPS line of an
 * open-world minimap, and the player's own waypoint as a pin. Drawn in world metres; `width` is
 * the line's width in metres at the map's scale, so it keeps its size on screen.
 */

/** The route in world space (y = −z), from the player to the goal. */
export const RouteLine = ({ route, width, prefix }: { route: MapRouteVm; width: number; prefix: string }) => (
  <polyline className={`${prefix}__route ${prefix}__route--${route.to}`} points={svgPoints(route.points)} strokeWidth={width.toFixed(2)} data-testid={`${prefix}-route`} />
);

/** A pin standing on its point, about 6 units high. */
export const PIN_PATH = "M0 0 C-1.2 -1.6 -2.6 -2.9 -2.6 -4.4 A2.6 2.6 0 0 1 2.6 -4.4 C2.6 -2.9 1.2 -1.6 0 0 Z";

export const WaypointPin = () => (
  <>
    <path className="gps-pin__body" d={PIN_PATH} />
    <circle className="gps-pin__eye" cy={-4.4} r={1} />
  </>
);
