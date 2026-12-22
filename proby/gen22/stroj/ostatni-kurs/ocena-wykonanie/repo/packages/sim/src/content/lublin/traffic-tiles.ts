import { type MapTileId, checkMapTileFormat } from "@seki/core";
import type { TrafficRoute } from "../traffic-lane";
import { type RoutePiece, type RouteRow, type RouteTable, type TileEdge, type TrafficTile, piecesMeet, routeOfPieces } from "./traffic-pieces";

/**
 * The reader of the traffic's net over the map tiles (ADR-0115 B3c5c, step c1): the table of routes held whole from the
 * start (World Partition's "always loaded" data), and each tile's `traffic` layer as the tile comes in. A route is
 * drivable (`whole`) once every tile its table's row lists (`tiles`) is in: its points joined back from its pieces
 * (`routeOfPieces`, the join the import's check takes), so they are, to the bit, the route the import cut from the net
 * made from the whole city. A route short of a tile is a ghost (Fowler, PoEAA, Lazy Load): what the table holds (id,
 * use, street, length, speed, vehicles, `ring`, `then`, `ownWay`, `models`) at once, its geometry an error naming it
 * and the tiles it waits for, never a piece of it; a vehicle on it is where its timetable puts it (route and measure),
 * not a point. The route's id, district and index come from the table alone, never from the chunks in.
 *
 * The patrol cars' graph comes the same way: a node with the tile of the piece it lies on, an edge with its first
 * node's. Which tiles' layers to hold round the player (the routes near it whole, the edges into its nodes) is the
 * systems' step (c2, c3); this reader holds what it is given, in any order, to the same routes.
 *
 * A tile leaves as it came (`leave`, ADR-0115 B3c8b3b): its pieces, nodes and edges go, and every route it made whole
 * goes back to a ghost (the ghost it was emptied, or a new one in the route's place for one whole from the start). The
 * routes' leaves are counted (`left`, `keptSince`), so a memory of a route's geometry lets go of the routes that left
 * after it read them (`routesLeftCheck`, as `tilesLeftCheck` for the content's).
 *
 * Patterns: linear referencing (ISO 19148), a lane net baked by the tool and read by the game (ZoneGraph, MassTraffic
 * in Unreal Engine 5), the PoEAA ghost as `MapTileRegistry`'s chunks, and a version per route for the memories
 * (Lamport's logical clock reduced to a counter, as the content's `left`).
 */

/** The parts of a route the table holds: readable on a ghost. */
const ROW_KEYS = new Set(["id", "street", "use", "length", "speed", "vehicles", "ring", "then", "ownWay", "models"]);

/** A route's row as the part of the route it holds, with no field the row has not. */
const rowPart = (row: RouteRow): Record<string, unknown> => ({
  id: row.id,
  street: row.street,
  use: row.use,
  length: row.length,
  speed: row.speed,
  vehicles: row.vehicles,
  ...(row.ownWay ? { ownWay: row.ownWay } : {}),
  ...(row.ring ? { ring: row.ring } : {}),
  ...(row.then ? { then: row.then } : {}),
  ...(row.models ? { models: row.models } : {}),
});

/** A node of the graph as a tile gives it. */
export interface TrafficNode {
  readonly route: number;
  readonly s: number;
  /** Where it lies, to the centimetre. */
  readonly x: number;
  readonly z: number;
}

/** An edge of the graph as a tile gives it, in its first node's list. */
export interface TrafficEdge {
  readonly to: number;
  readonly cost: number;
  readonly length: number;
  readonly arc: TileEdge[4];
}

const formatOf = (json: unknown): unknown => (json as { format?: unknown } | undefined)?.format;

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isPt = (v: unknown): boolean => Array.isArray(v) && v.length === 2 && isNum(v[0]) && isNum(v[1]);
const isRanges = (v: unknown): boolean => v === undefined || (Array.isArray(v) && v.every(isPt));
const isPiece = (v: unknown): boolean => {
  const p = v as { [K in keyof RoutePiece]?: unknown } | null;
  return typeof p === "object" && p !== null && typeof p.route === "string" && isNum(p.from) && isNum(p.to) && Number.isInteger(p.at) &&
    Array.isArray(p.points) && p.points.every(isPt) && Array.isArray(p.stops) && p.stops.every(isNum) && isRanges(p.turns) && isRanges(p.arcs);
};
/** An index of the city's (a node's id, a route's): a whole number, 0 or more (v1556). */
const isId = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0;
const isNode = (v: unknown): boolean => Array.isArray(v) && v.length === 5 && isId(v[0]) && isId(v[1]) && v.slice(2).every(isNum);
const isEdge = (v: unknown): boolean => Array.isArray(v) && v.length === 5 && isId(v[0]) && isId(v[1]) && v.slice(2, 4).every(isNum) && (v[4] === null || (Array.isArray(v[4]) && v[4].every(isPt)));
const SHAPES = [["pieces", isPiece], ["nodes", isNode], ["edges", isEdge]] as const;

/**
 * The tile's layer, its shape checked whole before anything of it is kept (ADR-0115 B3c5c3, vb3c5c2): its pieces, the
 * graph's nodes and edges, each a list of the layer's shape, so a layer short of one throws naming it and keeps nothing.
 */
const shapeOf = (id: MapTileId, layer: unknown): TrafficTile => {
  const t = layer as { [K in keyof TrafficTile]?: unknown };
  for (const [key, ok] of SHAPES) {
    const list = t[key];
    if (!Array.isArray(list)) throw new Error(`map/${id}.traffic.json: no list of ${key}`);
    const k = list.findIndex((v) => !ok(v));
    if (k >= 0) throw new Error(`map/${id}.traffic.json: ${key} ${k} is not of the layer's shape`);
  }
  return layer as TrafficTile;
};

/** Throws unless the pieces make the route whole (`piecesMeet`), naming its tiles. */
const mustMeet = (row: RouteRow, pieces: readonly RoutePiece[]): void => {
  if (!piecesMeet(pieces, row.length)) throw new Error(`map tiles ${row.tiles.join(", ")}: the pieces of route ${row.id} do not make it whole`);
};

/** A route short of a tile: the proxy in its place, filled once its tiles are in, emptied back to the table's part when one leaves. */
interface Ghost {
  readonly route: TrafficRoute;
  readonly fill: (r: TrafficRoute) => void;
  readonly empty: () => void;
}

/** What a tile in put in: its pieces (the layer's own objects), the ids of its nodes and of the nodes its edges leave. */
interface Taken {
  readonly pieces: ReadonlySet<RoutePiece>;
  readonly nodes: readonly number[];
  readonly froms: readonly number[];
}

/** Drops the holes at the end of a list by id, so a list whose last tile left is the one its tiles in make. */
const trim = (list: unknown[]): void => {
  while (list.length > 0 && list[list.length - 1] === undefined) list.length--;
};

export class TrafficTiles {
  /** The routes in the city's order (the table's): whole ones plain, the rest ghosts, filled as their tiles come in. */
  readonly routes: readonly TrafficRoute[];
  /** Each route's district (a patrol's beat), from the table. */
  readonly districts: readonly (string | null)[];
  /** The graph's nodes by id, of the tiles in (a hole for the rest). */
  readonly nodes: (TrafficNode | undefined)[] = [];
  /** The edges out of each node, of the tiles in (a hole for the rest). */
  readonly out: (TrafficEdge[] | undefined)[] = [];
  private readonly rows: readonly RouteRow[];
  /** The tiles in, with what each put in. */
  private readonly held = new Map<MapTileId, Taken>();
  private readonly pieces: RoutePiece[][];
  /** Each route's ghost: null for one whole from the start that never left. */
  private readonly ghosts: (Ghost | null)[];
  /** The routes in their slots (`routes`): a route that leaves gets its ghost back in its place. */
  private readonly slots: TrafficRoute[] = [];
  /** How many times a route went back to a ghost, and when each last did (`leaves` then, 0 for never). */
  private leaves = 0;
  private readonly leftAt: number[];
  private readonly byId: ReadonlyMap<string, number>;
  /** The routes listing each tile. */
  private readonly onTile = new Map<MapTileId, number[]>();
  private readonly tileIds: ReadonlySet<MapTileId>;

  /**
   * The reader over the table of routes (`traffic-routes.json`, the parsed JSON), the index's tiles (`tiles`) and the
   * layers of the tiles in from the start. With every tile given, every route is a plain object.
   */
  constructor(table: unknown, tiles: readonly MapTileId[], layers: ReadonlyMap<MapTileId, unknown>) {
    checkMapTileFormat(formatOf(table), "map/traffic-routes.json");
    this.tileIds = new Set(tiles);
    this.rows = (table as RouteTable).routes;
    this.districts = this.rows.map((r) => r.district);
    this.byId = new Map(this.rows.map((r, i) => [r.id, i]));
    this.pieces = this.rows.map(() => []);
    this.rows.forEach((row, i) =>
      row.tiles.forEach((t) => {
        if (!this.tileIds.has(t)) throw new Error(`map/traffic-routes.json: route ${row.id} lies on tile ${t}, not in the index`);
        this.onTile.set(t, [...(this.onTile.get(t) ?? []), i]);
      }),
    );
    // The tiles in their index's order, whatever order the map came in: a tile's layer only adds to its own routes.
    for (const id of tiles) {
      const layer = layers.get(id);
      if (layer !== undefined) this.take(id, layer);
    }
    this.leftAt = this.rows.map(() => 0);
    this.ghosts = this.rows.map((row, i) => {
      if (this.whole(i)) {
        this.slots.push(this.join(i));
        return null;
      }
      const ghost = this.ghostOf(row);
      this.slots.push(ghost.route);
      return ghost;
    });
    this.routes = this.slots;
  }

  /** Whether the tile's layer is in. */
  has(id: MapTileId): boolean {
    return this.held.has(id);
  }

  /** The route's index in the city's order, by its id; undefined for an id the table has not. */
  indexOf(id: string): number | undefined {
    return this.byId.get(id);
  }

  /** The tiles the route lies on, in its order, from the table. */
  tilesOf(route: number): readonly MapTileId[] {
    return this.rows[route]!.tiles;
  }

  /** Whether the route is drivable: every tile it lies on is in. */
  whole(route: number): boolean {
    return this.rows[route]!.tiles.every((t) => this.held.has(t));
  }

  /**
   * Puts the tile's layer in: its pieces, nodes and edges, and every route it makes whole filled. Checked first, so a
   * layer of another format or shape, naming a route the table has not, or whose pieces do not make whole a route it
   * completes, throws and leaves the tile out: entering it again with another layer starts afresh.
   */
  enter(id: MapTileId, layer: unknown): void {
    if (this.held.has(id)) return;
    // A route on the tile was short of it, so a ghost: filled now if the tile was its last.
    for (const i of this.take(id, layer)) if (this.whole(i)) this.ghosts[i]!.fill(this.join(i));
  }

  /**
   * Lets the tile's layer go (ADR-0115 B3c8b3b): its pieces, nodes and edges out, and each route it made whole a ghost
   * again, its leave counted (`keptSince`). A tile not in is let be. Entering it again makes the routes as they were.
   */
  leave(id: MapTileId): void {
    const taken = this.held.get(id);
    if (!taken) return;
    const routes = (this.onTile.get(id) ?? []).filter((i) => this.whole(i));
    this.held.delete(id);
    for (const i of this.onTile.get(id) ?? []) this.pieces[i] = this.pieces[i]!.filter((p) => !taken.pieces.has(p));
    for (const n of taken.nodes) this.nodes[n] = undefined;
    // An edge lies in its first node's tile (B3c5c), so the edges out of a node leave with it.
    for (const n of taken.froms) this.out[n] = undefined;
    trim(this.nodes);
    trim(this.out);
    if (routes.length > 0) this.leaves++;
    for (const i of routes) {
      const ghost = this.ghosts[i] ?? (this.ghosts[i] = this.ghostOf(this.rows[i]!));
      ghost.empty();
      this.slots[i] = ghost.route;
      this.leftAt[i] = this.leaves;
    }
  }

  /** How many times tiles' leaves sent routes back to ghosts: 0 while none did. */
  left(): number {
    return this.leaves;
  }

  /** Whether what was made of the route's geometry when `left` was `since` is still its geometry: it is whole, and has not been a ghost since. */
  keptSince(route: number, since: number): boolean {
    return this.leftAt[route]! <= since && this.whole(route);
  }

  /** The tile's layer checked and kept; the routes it holds pieces of. */
  private take(id: MapTileId, layer: unknown): number[] {
    if (!this.tileIds.has(id)) throw new Error(`map tile ${id}: not in the index`);
    checkMapTileFormat(formatOf(layer), `map/${id}.traffic.json`);
    const t = shapeOf(id, layer);
    const at = t.pieces.map((p) => {
      const i = this.byId.get(p.route);
      if (i === undefined) throw new Error(`map/${id}.traffic.json: route ${p.route} is not in the table of routes`);
      if (!this.rows[i]!.tiles.includes(id)) throw new Error(`map/${id}.traffic.json: route ${p.route} does not list this tile`);
      return i;
    });
    // All or nothing: every route the tile makes whole is checked before anything of the layer is kept, so a layer
    // that does not make one whole throws, leaves the tile out and the same tile's layer can come in again.
    const added = new Map<number, RoutePiece[]>();
    t.pieces.forEach((p, k) => added.set(at[k]!, [...(added.get(at[k]!) ?? this.pieces[at[k]!]!), p]));
    const routes = this.onTile.get(id) ?? [];
    for (const i of routes) if (this.rows[i]!.tiles.every((x) => x === id || this.held.has(x))) mustMeet(this.rows[i]!, added.get(i) ?? this.pieces[i]!);
    for (const [i, pieces] of added) this.pieces[i] = pieces;
    for (const [n, route, s, x, z] of t.nodes) this.nodes[n] = { route, s, x, z };
    for (const [from, to, cost, length, arc] of t.edges) (this.out[from] ??= []).push({ to, cost, length, arc });
    this.held.set(id, { pieces: new Set(t.pieces), nodes: t.nodes.map((n) => n[0]), froms: [...new Set(t.edges.map((e) => e[0]))] });
    return routes;
  }

  /** The route joined from its pieces, every one of which is in. */
  private join(i: number): TrafficRoute {
    mustMeet(this.rows[i]!, this.pieces[i]!);
    return routeOfPieces(this.rows[i]!, this.pieces[i]!);
  }

  /** A route of a tile not in: the table's part of it at once, the rest once `fill` gives it. */
  private ghostOf(row: RouteRow): Ghost {
    const target = rowPart(row);
    let filled = false;
    const guard = (key: string | symbol, what: string): void => {
      if (filled || typeof key !== "string" || ROW_KEYS.has(key)) return;
      const out = row.tiles.filter((t) => !this.held.has(t));
      throw new Error(`route ${row.id}: its tiles ${out.join(", ")} are not loaded, ${what} read`);
    };
    const route = new Proxy(target, {
      get: (t, key, r) => (guard(key, String(key)), Reflect.get(t, key, r)),
      has: (t, key) => (guard(key, String(key)), Reflect.has(t, key)),
      ownKeys: (t) => (guard("keys", "its keys"), Reflect.ownKeys(t)),
      getOwnPropertyDescriptor: (t, key) => (guard(key, String(key)), Reflect.getOwnPropertyDescriptor(t, key)),
    }) as unknown as TrafficRoute;
    return {
      route,
      fill: (r) => {
        Object.assign(target, r);
        filled = true;
      },
      empty: () => {
        for (const key of Object.keys(target)) Reflect.deleteProperty(target, key);
        Object.assign(target, rowPart(row));
        filled = false;
      },
    };
  }
}
