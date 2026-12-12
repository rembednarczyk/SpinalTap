import type { MapTileId, MapTileIndex } from "@seki/core";
import type { TrafficRoute, TrafficRow } from "../traffic-lane";
import type { LaneGraph } from "../lane-graph";
import type { Pt } from "./road-chains";

/**
 * The traffic's net once its map tiles are in (ADR-0115 B3c5c2), the slot beside the city's tables (`tile-slot.ts`):
 * installed before the city's modules load (the game's `boot.ts` from the server, the tests' setup and the tools from
 * the disk), read by `traffic-source.ts` when the traffic's modules load and by the readers of the lanes near a point
 * (the parked cars, the crowd, the barriers). Held on `globalThis`, so every module graph of a process sees the one
 * copy. No runtime import: the tools' native node processes set it as well.
 */

/** A tile's pieces of the routes, as the readers of the lanes near a point take them: each piece's route (its index in the city's order) and points. */
export interface TilePieces {
  readonly id: MapTileId;
  readonly pieces: readonly { readonly route: number; readonly points: readonly Pt[] }[];
}

/** The traffic's net as the game reads it: the routes in the city's order (ghosts for those short of a tile), what a patrol's beat takes of them, and the pieces near a point. */
export interface TrafficNet {
  readonly routes: readonly TrafficRoute[];
  /**
   * The routes' rows of the table (ADR-0115 B3c6b2), in the same order: plain data held whole from the start, every
   * field of a route but its geometry, and its points' box. What a timetable, a patrol's beat and the traffic's look
   * round the player take of a route, so none of them reads a ghost.
   */
  readonly rows: readonly TrafficRow[];
  /** Whether the route is whole (every tile of it in): its geometry readable. */
  whole(route: number): boolean;
  /** Each route's district, a patrol's beat (ADR-0115 B3c5c4): the table's, never the streets of the chunks in. */
  readonly districts: readonly (string | null)[];
  /** Whether each route comes back to where it starts (a ring, a turn round at a dead end): the table's, never its points. */
  readonly loops: readonly boolean[];
  /**
   * The patrol cars' graph of the lanes (ADR-0116 §4, ADR-0115 B3c6b): the tiles' nodes and edges, each read the whole
   * city's or an error naming what is not loaded.
   */
  readonly graph: LaneGraph;
  /**
   * The tiles whose pieces may come within `r` of (x, z), every one of them in: a route's segment that near lies in one
   * of them. A tile that near and not in is an error naming it, never fewer pieces.
   */
  tilesNear(x: number, z: number, r: number): readonly TilePieces[];
  /**
   * How many times routes went back to ghosts, their tiles let go (ADR-0115 B3c8b3b): a memory of the routes' geometry
   * lets go of the routes not `keptSince` when it grows (`routesLeftCheck`). None for the whole city: nothing leaves.
   */
  left?(): number;
  /** Whether what was made of the route's geometry when `left` was `since` is still its geometry: whole, and no ghost since. */
  keptSince?(route: number, since: number): boolean;
}

/**
 * Where the net comes from: the reader the game opened over the tiles round the player (`net`), the files of every
 * tile as the disk gives them (`tiles`: tests and tools, the reader made over them on first use), or the net a tool
 * makes itself from the city's tables in its own module graph (`own`: the import's `osm:props`, which bakes the tiles
 * the rest read and so cannot read them).
 */
export type TrafficSource =
  | { readonly net: TrafficNet }
  | { readonly tiles: { readonly index: MapTileIndex; readonly table: unknown; readonly layers: ReadonlyMap<MapTileId, unknown> } }
  | { readonly own: true };

const SLOT = Symbol.for("seki.lublin-traffic");
type Holder = { [SLOT]?: TrafficSource };

/** Whether the net is in. */
export const hasTrafficSource = (): boolean => (globalThis as Holder)[SLOT] !== undefined;

/** Puts the net in; a second call replaces it (a test's own, a tool's). */
export const setTrafficSource = (source: TrafficSource): void => {
  (globalThis as Holder)[SLOT] = source;
};

/** The net's source; an error naming the fix when nothing installed it. */
export const trafficSource = (): TrafficSource => {
  const s = (globalThis as Holder)[SLOT];
  if (!s) throw new Error("Lublin's traffic net is not installed (ADR-0115 B3c5c2): the game installs it in boot.ts with the map tiles, tests and tools import tools/osm-import/src/tiles-install.ts first");
  return s;
};
