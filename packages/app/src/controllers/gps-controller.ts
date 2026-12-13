import type { ClockPort } from "@seki/core";
import { type MapIntents, type MapMarkerVm, type MapRouteVm, type MapWaypointVm, type UiStore, patchUi } from "@seki/ui";
import { ARRIVED, type GpsGoal, type GpsTracker, createGpsTracker } from "../gps/gps-tracker";
import { type WalkTiles, heldWalkGrid } from "../gps/walk-pages";
import type { SessionTiles } from "../session-deps";

/**
 * The GPS (ADR-0106): the player's own waypoint from the map tab, and the route to it or, without
 * one, to the shown job's mark, the way open-world games lead to a custom waypoint first and to the
 * tracked objective otherwise. The waypoint is gone once reached, on a new game and on a load.
 */

interface Point {
  readonly x: number;
  readonly z: number;
}

export interface GpsFrame {
  readonly mapWaypoint: MapWaypointVm | null;
  readonly mapRoute: MapRouteVm | null;
}

const tenth = (v: number) => Math.round(v * 10) / 10;

/**
 * The goal of the route, one selector with a fixed priority (the "objective marker" of open-world
 * GPS: a custom waypoint over the tracked objective): the waypoint, else the character the shown
 * step sends the player to (the `quest` mark, a quest's or a cleared contract's giver, G-1072),
 * else the nearest target area. Fixers, traders and the rest are places, not goals.
 */
export const gpsGoal = (waypoint: Point | null, markers: readonly MapMarkerVm[], player: Point, marked: boolean): GpsGoal | null => {
  if (waypoint) return { x: waypoint.x, z: waypoint.z, to: "waypoint" };
  if (!marked) return null;
  const quest = markers.find((m) => m.kind === "quest");
  if (quest) return { x: quest.x, z: quest.z, to: "quest" };
  let best: MapMarkerVm | null = null;
  for (const m of markers) {
    if (m.kind !== "target") continue;
    if (!best || Math.hypot(m.x - player.x, m.z - player.z) < Math.hypot(best.x - player.x, best.z - player.z)) best = m;
  }
  return best ? { x: best.x, z: best.z, to: "target" } : null;
};

export class GpsController implements MapIntents {
  private waypoint: MapWaypointVm | null = null;
  private readonly track: GpsTracker;
  /** Where the player was in the last frame there was one. */
  private at: Point | null = null;

  /**
   * `clock` spreads the route's search over frames (ADR-0115 B3); without it a search ends in its frame. `tiles`: the
   * map's tiles round the player (B3c6d3), whose pages alone the route is painted over; the whole city's without.
   */
  constructor(
    private readonly ui: UiStore,
    clock: ClockPort | null = null,
    tiles?: SessionTiles,
  ) {
    this.track = createGpsTracker(tiles ? heldWalkGrid(this.walkTiles(tiles)) : undefined, clock);
  }

  /**
   * The map's tiles the route's pages are painted over (ADR-0115 B3c7): a page asks for those of its chunks, with the
   * tiles round the player, where she was when the route was asked for (`bring`), and holds those of its chunks till it
   * is painted (B3c8d).
   */
  private walkTiles(tiles: SessionTiles): WalkTiles {
    return {
      holds: (at) => tiles.holds(at),
      bring: (chunks) => tiles.bring({ x: this.at?.x ?? 0, z: this.at?.z ?? 0, chunks }),
      hold: (chunks) => tiles.holdAt({ chunks }),
    };
  }

  setWaypoint(x: number, z: number): void {
    this.waypoint = { x: tenth(x), z: tenth(z) };
    patchUi(this.ui, { mapWaypoint: this.waypoint });
  }

  clearWaypoint(): void {
    this.waypoint = null;
    patchUi(this.ui, { mapWaypoint: null });
  }

  /** A new game or a load: no waypoint, route or search under way carries over. */
  reset(): void {
    this.clearWaypoint();
    this.track.reset();
  }

  /**
   * The frame's waypoint and route. `player` is null while there is no one to lead (on the
   * metro); `marked` is the markers setting: off, only the player's own waypoint is led to.
   * `work`: the frame's own call, which runs the route's search (`GpsTracker`); a sync within it shows what is found.
   */
  frame(player: Point | null, markers: readonly MapMarkerVm[], marked: boolean, work = true): GpsFrame {
    if (player) this.at = { x: player.x, z: player.z };
    if (player && this.waypoint && Math.hypot(this.waypoint.x - player.x, this.waypoint.z - player.z) < ARRIVED) this.waypoint = null;
    const goal = player ? gpsGoal(this.waypoint, markers, player, marked) : null;
    return { mapWaypoint: this.waypoint, mapRoute: this.track(player, goal, work) };
  }
}
