import type { Pt } from "./lublin/road-chains";
import type { RouteUse } from "./traffic-lane";

/*
 * The patrol cars' graph of the lanes (ADR-0116 §4) as the game reads it (ADR-0115 B3c6b): the nodes and edges the map
 * tiles hold (`TrafficTiles.nodes`, `out`, baked by `pnpm osm:props` from the graph the whole city makes,
 * `lane-graph-make.ts`), the routes' fields from the table of routes held whole from the start. Every read gives the
 * whole city's graph or throws naming what is not loaded, never less of it: a node whose tile is out, the nodes of a
 * route short of a tile, the edges into a node from a route short of one. A search over it that ends without an error
 * has read what the same search over the whole graph reads, so it gives the same answer (`police-lanes.ts`).
 *
 * Patterns: World Partition's data held always (the table: the routes, their boxes and the routes each turns into) and
 * per tile (the graph's nodes and edges), the PoEAA ghost for what is not loaded (an error naming it, as a route ghost).
 */

/** A point of a route: its index in `TRAFFIC_ROUTES` and the arc length along it. */
export interface LanePoint {
  readonly route: number;
  readonly s: number;
}

/** An edge of the graph: to a node, its seconds and metres, a link's arc (null along a route, round a ring, on into its `then`). */
export interface LaneEdge {
  readonly to: number;
  /** Seconds to drive it at its route's speed (a link at a turn's). */
  readonly cost: number;
  /** Its length (m). */
  readonly length: number;
  readonly arc: readonly Pt[] | null;
}

/** What the graph takes of a route from the table: none of its geometry, so a ghost gives it. */
export interface LaneRow {
  readonly id: string;
  readonly use: RouteUse;
  readonly ownWay?: unknown;
  readonly speed: number;
  /** Its points' box, `[minX, minZ, maxX, maxZ]`, out to the centimetre in the table. */
  readonly box: readonly [number, number, number, number];
  /** The routes an edge out of one of its nodes goes into, other than itself (`RouteRow.links`). */
  readonly links?: readonly number[];
}

/** The graph's data as a net holds it: nodes and edges out of each by id, a hole for a node not in. */
export interface LaneGraphSource {
  readonly nodes: readonly (LanePoint | undefined)[];
  readonly out: readonly (readonly LaneEdge[] | undefined)[];
  readonly rows: readonly LaneRow[];
  /** Whether every tile of the route is in: then so are its nodes and the edges out of them. */
  whole(route: number): boolean;
  /** What a route short of a tile waits for, for the error naming it. */
  missing(route: number): string;
  /**
   * Changes whenever a tile comes in (or, once tiles are let go, B3c8, goes): what is made of the nodes in is made again.
   * A count of the changes, not of the tiles in, which one tile in and another out would leave as it was (v1581).
   */
  readonly version: number;
}

/** A turn's speed on a link (m/s): a link's cost is its length at it. */
export const LINK_SPEED = 4;

/** A route a call may take: cars', on the map's paving (not Alchemia's ramp to P-1). */
export const drivable = (r: { readonly use: RouteUse; readonly ownWay?: unknown }): boolean => r.use === "cars" && !r.ownWay;

/**
 * Past a route's box by more than this no point of it lies nearer (m): its points lie in the box and a point on one of
 * its segments (a projection, `pointAt`) lies off the segment by the last bits of a double at most.
 */
export const BOX_SLACK = 1e-6;

/** How far (x, z) lies from a box `[minX, minZ, maxX, maxZ]`. */
export const offBox = (b: readonly [number, number, number, number], x: number, z: number): number => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));

/** The patrol cars' graph over a net's data: each read the whole city's or an error naming what is not loaded. */
export class LaneGraph {
  /** The routes a call may take, ascending. */
  readonly routes: readonly number[];
  /** The fastest route's speed and a turn's (m/s): A*'s heuristic's, so it never overestimates. */
  readonly top: number;
  /** The slowest route's speed and a turn's (m/s): a way `NEAR_UNIT` long costs no more than at it (the A*'s cut, `nearCost`). */
  readonly least: number;
  /** For each route, the routes with an edge into it: itself and those whose links name it. */
  private readonly from: readonly (readonly number[])[];
  private made: { version: number; along: Map<number, number[]>; into: Map<number, LaneEdge[]> } | null = null;

  constructor(private readonly source: LaneGraphSource) {
    const rows = source.rows;
    this.routes = rows.flatMap((r, i) => (drivable(r) ? [i] : []));
    this.top = Math.max(LINK_SPEED, ...this.routes.map((i) => rows[i]!.speed));
    this.least = Math.min(LINK_SPEED, ...this.routes.map((i) => rows[i]!.speed));
    const from: number[][] = rows.map((_, i) => [i]);
    rows.forEach((r, i) => r.links?.forEach((j) => from[j]!.push(i)));
    this.from = from;
  }

  /** The route's box from the table: its points lie in it. */
  box(route: number): readonly [number, number, number, number] {
    return this.source.rows[route]!.box;
  }

  /** The node `n`; an error when its tile is not in. */
  node(n: number): LanePoint {
    const p = this.source.nodes[n];
    if (!p) throw new Error(`node ${n} of the patrol cars' graph: its tile is not loaded`);
    return p;
  }

  /** The edges out of node `n`, in the graph's order: all in its tile. */
  out(n: number): readonly LaneEdge[] {
    this.node(n);
    return this.source.out[n] ?? [];
  }

  /** The nodes of a route by arc length; an error when it is short of a tile. */
  along(route: number): readonly number[] {
    this.mustBeWhole(route, "its nodes");
    return this.index().along.get(route) ?? [];
  }

  /** The edges into node `n`, `to` naming where they come from, in the graph's order; an error when a route with an edge into it is short of a tile. */
  into(n: number): readonly LaneEdge[] {
    const route = this.node(n).route;
    for (const j of this.from[route]!) this.mustBeWhole(j, `the edges into node ${n}`);
    return this.index().into.get(n) ?? [];
  }

  private mustBeWhole(route: number, what: string): void {
    if (!this.source.whole(route)) throw new Error(`route ${this.source.rows[route]!.id}: ${this.source.missing(route)} not loaded, ${what} read`);
  }

  /** The nodes in by route and the edges into each, made again when a tile has come in: in the order of the ids, as the whole graph's. */
  private index(): { along: Map<number, number[]>; into: Map<number, LaneEdge[]> } {
    const { nodes, out, version } = this.source;
    if (this.made?.version === version) return this.made;
    const along = new Map<number, number[]>();
    const into = new Map<number, LaneEdge[]>();
    const listOf = <K, V>(m: Map<K, V[]>, k: K): V[] => m.get(k) ?? (m.set(k, []), m.get(k)!);
    nodes.forEach((p, n) => {
      if (!p) return;
      listOf(along, p.route).push(n);
      for (const e of out[n] ?? []) listOf(into, e.to).push({ ...e, to: n });
    });
    this.made = { version, along, into };
    return this.made;
  }
}
