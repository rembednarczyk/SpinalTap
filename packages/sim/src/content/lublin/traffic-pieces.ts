import type { RouteUse, TrafficRoute } from "../traffic-lane";
import type { Pt } from "./road-chains";

/**
 * The street's traffic net as the map tiles hold it (ADR-0115 B3c5b): the shape of the tiles' `traffic` layer and of
 * the table of routes, and the one way a route is joined back from its pieces, which the import's check of the bake
 * (`tools/osm-import/src/traffic-layer.ts`) and the game's reader (`traffic-tiles.ts`, B3c5c) both take, so the route
 * the game drives is the route the import checked against the net made from the whole city. Type imports only: the
 * import's native node loads it.
 *
 * Pattern: linear referencing (ISO 19148): a piece is known by its route's id and its measures along the route.
 */

type Range = readonly [number, number];

/** A route in the table of routes: all of it but its geometry, which the tiles hold. */
export interface RouteRow {
  readonly id: string;
  readonly use: RouteUse;
  readonly street: string;
  readonly length: number;
  readonly speed: number;
  readonly vehicles: number;
  readonly district: string | null;
  /** Its points' box, `[minX, minZ, maxX, maxZ]`, out to the centimetre. */
  readonly box: readonly [number, number, number, number];
  /** The tiles of its pieces, in their order along it. */
  readonly tiles: readonly string[];
  /**
   * The routes the patrol cars' graph turns off this one into (an edge out of one of its nodes to another route's: a
   * link at a junction, its `then`), by their indices, ascending; no field with none (ADR-0115 B3c5c4, W3). The ring
   * of the `traffic` layer brings them in whole with it, so a car on a call never turns into a ghost.
   */
  readonly links?: readonly number[];
  /** It comes back to where it starts (a ring, a turn round at a dead end: `routeLoops`), a patrol's beat first; no field when not. */
  readonly loop?: true;
  readonly ring?: true;
  readonly then?: { readonly route: number; readonly s: number };
  readonly ownWay?: readonly Range[];
  readonly models?: TrafficRoute["models"];
}

/** A piece of a route in a tile: from its point `at` to the next piece's first, `from` and `to` metres along the route. */
export interface RoutePiece {
  readonly route: string;
  readonly from: number;
  readonly to: number;
  readonly at: number;
  readonly points: readonly Pt[];
  readonly stops: readonly number[];
  readonly turns?: readonly Range[];
  readonly arcs?: readonly Range[];
}

/** A node of the patrol cars' graph in a tile: `[id, route, s, x, z]` (id and route are the city's indices, x and z to the centimetre). */
export type TileNode = readonly [number, number, number, number, number];
/** An edge of the graph, in the tile of the node it leaves: `[from, to, cost, length, arc]` (the arc null along a route). */
export type TileEdge = readonly [number, number, number, number, readonly Pt[] | null];

/** A tile's `traffic` layer: its pieces of routes, the graph's nodes on them and the edges out of those. */
export interface TrafficTile {
  readonly pieces: readonly RoutePiece[];
  readonly nodes: readonly TileNode[];
  readonly edges: readonly TileEdge[];
}

/** The table of routes, with the net's fingerprints (`netFingerprint` of the import). */
export interface RouteTable {
  readonly fingerprint: { readonly routes: string; readonly lanes: string };
  readonly routes: readonly RouteRow[];
}

/** The ranges of the pieces met once each: a turn or an arc touching a cut is in both pieces. */
const once = (lists: readonly (readonly Range[] | undefined)[]): Range[] | undefined => {
  if (lists.every((l) => l === undefined)) return undefined;
  const out: Range[] = [];
  for (const l of lists) for (const r of l ?? []) if (!out.some((o) => o[0] === r[0] && o[1] === r[1])) out.push(r);
  return out;
};

/**
 * The route of `row` joined back from its pieces (any order): the pieces in their order along it, their points laid at
 * their indices (a cut's point is both pieces', the same point), the stops in order, a turn or an arc met by two pieces
 * once. With every piece of the route this is, to the bit, the route the import cut (the test of equality); whether it has
 * every piece is `piecesMeet`.
 */
export const routeOfPieces = (row: RouteRow, pieces: readonly RoutePiece[]): TrafficRoute => {
  const own = [...pieces].sort((a, b) => a.from - b.from);
  const points: Pt[] = [];
  for (const p of own) p.points.forEach((pt, k) => (points[p.at + k] = pt));
  const turns = once(own.map((p) => p.turns));
  const arcs = once(own.map((p) => p.arcs));
  return {
    id: row.id,
    street: row.street,
    use: row.use,
    points,
    length: row.length,
    speed: row.speed,
    vehicles: row.vehicles,
    stops: own.flatMap((p) => p.stops),
    ...(turns ? { turns } : {}),
    ...(arcs ? { arcs } : {}),
    ...(row.ownWay ? { ownWay: row.ownWay } : {}),
    ...(row.ring ? { ring: row.ring } : {}),
    ...(row.then ? { then: row.then } : {}),
    ...(row.models ? { models: row.models } : {}),
  };
};

/**
 * Whether the pieces make their route whole: in their order along it the first starts at its first point and each
 * next one at the point the one before ends on, and the last ends at its length (a route cut short past its last
 * tile's piece is not whole either). A route whose pieces are not all given is not whole.
 */
export const piecesMeet = (pieces: readonly RoutePiece[], length: number): boolean => {
  const own = [...pieces].sort((a, b) => a.from - b.from);
  let next = 0;
  for (const p of own) {
    if (p.at !== next || p.points.length < 2) return false;
    next = p.at + p.points.length - 1;
  }
  return own.length > 0 && own[own.length - 1]!.to === length;
};
