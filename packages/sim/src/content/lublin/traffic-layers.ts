import { type MapTileBounds, type MapTileId, type MapTileIndex, MAP_TILE_SIZE, SpatialHash, mapTileReach } from "@seki/core";
import { TRAFFIC_RANGE, type TrafficRoute } from "../traffic-lane";
import { RingMemory } from "./ring-memory";
import type { RouteRow, RouteTable, TrafficTile } from "./traffic-pieces";
import type { TilePieces, TrafficNet } from "./traffic-slot";
import { TrafficTiles } from "./traffic-tiles";
import { BOX_SLACK, LaneGraph } from "../lane-graph";
import { type PatrolBeat, beatsOf, searchRoutes, unitRoutes } from "../police-reach";

/**
 * The traffic's layers held round the player (ADR-0115 B3c5c2): the reader of the table and the tiles' `traffic`
 * layers (`TrafficTiles`, c1), each layer once, with the pieces of the tiles in for the readers of the lanes near a
 * point, and the ring of tiles to hold.
 *
 * The ring is wider than the content's (`MAP_TILE_DRAW_RADIUS`), as the layer is small: every tile whose pieces come
 * within `LANE_READ_REACH` and `ASK_OVERHANG` of a chunk of a content tile, so the parked cars, the crowd and the
 * barriers of a chunk in read the lanes of the tile next door; and every tile of each route whose box lies within the
 * traffic's farthest range (`TRAFFIC_RANGE.high`) and of the routes it runs on into, so the routes the vehicles drive
 * round the player, and on from their ends, are whole (the closure, k1528, kb3c5c2 W4), as is every route the patrol
 * cars' graph turns off one of those into (kb3c5c3 W3); and every route Tessen's searches on a call near the player may
 * read (`TrafficRing.calls`, k1581 D1–D5). Both reach `LOAD_AHEAD` further than the player stands, so a tile asked for as
 * she moves is in before she is near enough to need it (k1583 D6).
 *
 * Patterns: World Partition's streaming round a source with a data layer of its own loaded farther than the content
 * (Unreal Engine 5's runtime data layers), the PoEAA ghost for a route short of a tile, and Spatial Partition (Nystrom,
 * "Game Programming Patterns") over the tiles' boxes for the readers near a point.
 */

/**
 * How far a piece's points lie past the box of its tile's chunks, at most (m): the cut gives a segment to the tile of its
 * middle, so a piece's ends reach over the edge (2.03 m on Lubartowska, k1528). A test holds every piece of the map to
 * it. The box is convex, so a piece's segments lie in it too.
 */
export const PIECE_OVERHANG = 2.5;

/**
 * The farthest a reader of the lanes near a point reads (m): a parked car keeps 1.4 m and half the delivery van's width
 * (2.43), the crowd's carriageway is 2.6 m, a barrier keeps 1.2 m and half its thickness. A reader asking farther is an
 * error: the ring holds the tiles this near the content, no farther.
 */
export const LANE_READ_REACH = 3;

/**
 * How far past its tile's chunks the game asks the lanes for a chunk's content, at most (m): a crowd's loop round a
 * street line runs over its chunk's edge (1.34 m past the tile's on Krakowskie Przedmieście, ADR-0115 B3c5c3), while a
 * barrier's line is clipped to its chunk and a parked car's body stands in its tile (`bodyInLot`). The ring holds the
 * tiles within `LANE_READ_REACH` of that, and a test holds every point the game asks at to it (W5b).
 */
export const ASK_OVERHANG = 2;

/**
 * How far ahead of the player the traffic's ring reaches (m): a car at 50 m/s for the 2.5 s a tile's fetch takes, the
 * fetch the content's tiles allow for (`MAP_TILE_LOAD_RADIUS`, ADR-0114), so a route comes in whole before it comes
 * within the traffic's range (k1583 D6, World Partition's loading range past the streaming source's).
 */
export const FETCH = { carSpeed: 50, seconds: 2.5 } as const;
export const LOAD_AHEAD = FETCH.carSpeed * FETCH.seconds;

type Box = MapTileBounds;

const between = (a: Box, b: Box): number => Math.hypot(Math.max(a.minX - b.maxX, 0, b.minX - a.maxX), Math.max(a.minZ - b.maxZ, 0, b.minZ - a.maxZ));

/** The box a tile's pieces lie in: its chunks' box grown by `PIECE_OVERHANG`. */
const reachOf = (chunks: readonly { readonly bounds: Box }[]): Box => ({
  minX: Math.min(...chunks.map((c) => c.bounds.minX)) - PIECE_OVERHANG,
  maxX: Math.max(...chunks.map((c) => c.bounds.maxX)) + PIECE_OVERHANG,
  minZ: Math.min(...chunks.map((c) => c.bounds.minZ)) - PIECE_OVERHANG,
  maxZ: Math.max(...chunks.map((c) => c.bounds.maxZ)) + PIECE_OVERHANG,
});

/** The ring of tiles whose `traffic` layer to hold round a point, over the index and the table alone (no layer). */
export class TrafficRing {
  /** The rows of the table, in the city's order. */
  readonly rows: readonly RouteRow[];
  /** The tiles some route lies on (the rest have no piece), by the box their pieces lie in. */
  readonly listed: ReadonlyMap<MapTileId, Box>;
  /** For each tile of the index, the listed tiles whose pieces come within `LANE_READ_REACH` and `ASK_OVERHANG` of its chunks. */
  private readonly near: ReadonlyMap<MapTileId, readonly MapTileId[]>;
  /** The patrols' beats, of the table's rows: the city's (`patrolBeats`). */
  readonly beats: readonly PatrolBeat[];

  constructor(readonly index: MapTileIndex, table: unknown) {
    this.rows = (table as RouteTable).routes;
    this.beats = beatsOf(this.rows, (i) => this.rows[i]!.district, (i) => this.rows[i]!.loop === true);
    const on = new Set(this.rows.flatMap((r) => r.tiles));
    this.listed = new Map(index.tiles.filter((t) => on.has(t.id)).map((t) => [t.id, reachOf(t.chunks)]));
    const reach = LANE_READ_REACH + ASK_OVERHANG;
    this.near = new Map(index.tiles.map((t) => [t.id, [...this.listed].filter(([, box]) => t.chunks.some((c) => between(c.bounds, box) <= reach)).map(([id]) => id)]));
  }

  /**
   * The tiles to hold round (x, z) in the index's order: the listed ones next to the content tiles `content`, and those
   * of each route whose box lies within the traffic's farthest range and of every route it runs on into (`then`, on to
   * the last), so a vehicle reaching its lane's end drives on along a whole route; a route `whole` already stays in
   * until a quarter tile further (hysteresis, as the content's ring). Of each of those routes, the routes the patrol
   * cars' graph turns off it into come in too (`links`, one edge on), so every edge out of a node of theirs ends on a
   * whole route. The range is `LOAD_AHEAD` wider than the traffic's (k1583 D6). And the routes a call near her may read
   * (`calls`, k1581 D1–D5).
   */
  wanted(x: number, z: number, content: Iterable<MapTileId>, whole: (route: number) => boolean = () => false): MapTileId[] {
    const out = new Set([...this.traffic(x, z, content, whole), ...this.tilesOf(this.calls(x, z, whole))]);
    return this.index.tiles.filter((t) => out.has(t.id)).map((t) => t.id);
  }

  /** The traffic's own part of the ring: the tiles next to the content's and those of the routes it drives round (x, z), `ahead` m further than its range; in the index's order. */
  traffic(x: number, z: number, content: Iterable<MapTileId>, whole: (route: number) => boolean = () => false, ahead = LOAD_AHEAD): MapTileId[] {
    const out = new Set([...this.nextTo(content), ...this.tilesOf(this.driven(x, z, whole, ahead))]);
    return this.index.tiles.filter((t) => out.has(t.id)).map((t) => t.id);
  }

  /** The routes a call near (x, z), `LOAD_AHEAD` on, may read: its searches' and the beats a unit may come from (`police-reach.ts`). */
  calls(x: number, z: number, whole: (route: number) => boolean = () => false): Set<number> {
    return new Set([...searchRoutes(this.rows, x, z, LOAD_AHEAD, whole), ...unitRoutes(this.rows, this.beats, x, z, LOAD_AHEAD, whole)]);
  }

  /** The tiles of the routes, each whole. */
  tilesOf(routes: Iterable<number>): Set<MapTileId> {
    const out = new Set<MapTileId>();
    for (const route of routes) for (const t of this.rows[route]!.tiles) out.add(t);
    return out;
  }

  /** The listed tiles next to the content tiles `content` (within `LANE_READ_REACH` and `ASK_OVERHANG` of their chunks), in the index's order. */
  nextTo(content: Iterable<MapTileId>): MapTileId[] {
    const out = new Set<MapTileId>();
    for (const id of content) for (const n of this.near.get(id) ?? []) out.add(n);
    return this.index.tiles.filter((t) => out.has(t.id)).map((t) => t.id);
  }

  /**
   * The routes the traffic drives round (x, z), to be whole: each whose box lies within the traffic's farthest range
   * and `ahead` (a whole one a quarter tile further), on along its `then` to the last, and the routes the patrol
   * cars' graph turns off each into.
   */
  driven(x: number, z: number, whole: (route: number) => boolean = () => false, ahead = LOAD_AHEAD): Set<number> {
    const radius = TRAFFIC_RANGE.high.radius + ahead;
    const driven = new Set<number>();
    this.rows.forEach((r, i) => {
      const [minX, minZ, maxX, maxZ] = r.box;
      const d = Math.hypot(Math.max(minX - x, 0, x - maxX), Math.max(minZ - z, 0, z - maxZ));
      // `BOX_SLACK` past it too: the traffic's look round the player passes a route by this box with it (ADR-0115 B3c6b2).
      if (d > (whole(i) ? radius + MAP_TILE_SIZE / 4 : radius) + BOX_SLACK) return;
      // The closure of the graph within range: the route, the one it runs on into, and so on to one running into none or a known one.
      for (let k: number | undefined = i; k !== undefined && !driven.has(k); k = this.rows[k]!.then?.route) driven.add(k);
    });
    // And every route the patrol cars' graph turns off one of those into (`links`, kb3c5c3 W3): a car on a call drives on along a whole one.
    const out = new Set<number>();
    for (const k of driven) for (const j of [k, ...(this.rows[k]!.links ?? [])]) out.add(j);
    return out;
  }
}

export class TrafficLayers implements TrafficNet {
  readonly reader: TrafficTiles;
  readonly ring: TrafficRing;
  readonly routes: readonly TrafficRoute[];
  /** The table's rows: plain, read on a ghost without its trap. */
  readonly rows: readonly RouteRow[];
  readonly districts: readonly (string | null)[];
  readonly loops: readonly boolean[];
  readonly graph: LaneGraph;
  /** The listed tiles by the box their pieces lie in, in 256 m cells. */
  private readonly boxes = new SpatialHash<MapTileId>(MAP_TILE_SIZE);
  private readonly held = new Map<MapTileId, TilePieces>();
  private readonly asked = new Set<MapTileId>();
  /** How many times the tiles in changed: the graph's index's version (v1581), never the count of tiles in. */
  private changes = 0;
  /** The last rings: to bring in (`wanted`), and to keep, with the hysteresis of whole routes (`toLeave`). */
  private readonly entering = new RingMemory();
  private readonly keeping = new RingMemory();

  /** The layers over `index` and the table of routes (`table`, the parsed JSON), with the layers of the tiles in from the start. */
  constructor(index: MapTileIndex, table: unknown, layers: ReadonlyMap<MapTileId, unknown>) {
    this.reader = new TrafficTiles(table, index.tiles.map((t) => t.id), layers);
    this.ring = new TrafficRing(index, table);
    this.routes = this.reader.routes;
    this.rows = this.ring.rows;
    this.districts = this.reader.districts;
    this.loops = this.ring.rows.map((r) => r.loop === true);
    const reader = this.reader;
    const changes = (): number => this.changes;
    // The tiles' nodes and edges, the routes' fields from the table; made again when the layers in change.
    this.graph = new LaneGraph({
      nodes: reader.nodes,
      out: reader.out,
      rows: this.ring.rows,
      whole: (i) => reader.whole(i),
      missing: (i) => `its tiles ${reader.tilesOf(i).filter((t) => !reader.has(t)).join(", ")} are`,
      get version() {
        return changes();
      },
    });
    for (const [id, b] of this.ring.listed) this.boxes.insert(id, b.minX, b.minZ, b.maxX, b.maxZ);
    for (const t of index.tiles) if (this.reader.has(t.id)) this.keep(t.id, layers.get(t.id));
  }

  /** Whether the tile's layer is in. */
  has(id: MapTileId): boolean {
    return this.held.has(id);
  }

  whole(route: number): boolean {
    return this.reader.whole(route);
  }

  /** Marks the tile's layer as on its way; false when it is in or already asked for, so it is fetched once. */
  ask(id: MapTileId): boolean {
    if (this.held.has(id) || this.asked.has(id)) return false;
    this.asked.add(id);
    return true;
  }

  /** A layer asked for that did not come: it stays out, and the next `toEnter` names it again. */
  failed(id: MapTileId): void {
    this.asked.delete(id);
  }

  /** Puts the tile's layer in (`TrafficTiles.enter`): checked first, so a layer that does not match leaves the tile out. */
  enter(id: MapTileId, layer: unknown): void {
    try {
      this.reader.enter(id, layer);
    } finally {
      this.asked.delete(id);
    }
    if (!this.held.has(id)) this.keep(id, layer);
  }

  /**
   * Lets the tile's layer go (ADR-0115 B3c8b3b): its pieces out of the readers near a point, and in the reader
   * (`TrafficTiles.leave`) its routes back to ghosts and its nodes out of the graph, which makes its index again.
   */
  leave(id: MapTileId): void {
    if (!this.held.has(id)) return;
    this.reader.leave(id);
    this.held.delete(id);
    this.changes++;
  }

  /** How many times routes went back to ghosts (`TrafficTiles.left`). */
  left(): number {
    return this.reader.left();
  }

  keptSince(route: number, since: number): boolean {
    return this.reader.keptSince(route, since);
  }

  /**
   * The tiles whose layer to hold round (x, z), given the content's (`content`), without the hysteresis of whole routes
   * (`TrafficRing.wanted`); the same list till the point or the content's tiles change (`RingMemory`).
   */
  wanted(x: number, z: number, content: Iterable<MapTileId>): readonly MapTileId[] {
    const tiles = [...content];
    return this.entering.round(x, z, tiles, () => this.ring.wanted(x, z, tiles));
  }

  /**
   * The tiles in to let go round (x, z), given the content's tiles `content` (those in and those wanted): in, and not
   * in the ring `wanted` with the hysteresis of whole routes, so a whole route stays till a quarter tile further and
   * what `toEnter` asks for never leaves (ADR-0115 B3c8b3b); in the index's order. That ring is kept till the layers
   * in change too, as they make the routes whole.
   */
  toLeave(x: number, z: number, content: Iterable<MapTileId>): MapTileId[] {
    const tiles = [...content];
    const keep = new Set(this.keeping.round(x, z, [this.changes, ...tiles], () => this.ring.wanted(x, z, tiles, (i) => this.whole(i))));
    return this.ring.index.tiles.filter((t) => this.held.has(t.id) && !keep.has(t.id)).map((t) => t.id);
  }

  /**
   * The tiles to bring in round (x, z), given the content's (`content`): wanted, neither in nor on their way; nearest
   * first, ties in the index's order. Wanted without the hysteresis of whole routes (ADR-0115 B3c6d3), the ring
   * `openMapTiles` starts with: a whole route a quarter tile further is kept, never followed on into routes not in.
   */
  toEnter(x: number, z: number, content: Iterable<MapTileId>): MapTileId[] {
    const entry = new Map(this.ring.index.tiles.map((t) => [t.id, t]));
    const near = (id: MapTileId): number => mapTileReach(entry.get(id)!, x, z);
    return this.wanted(x, z, content)
      .filter((id) => !this.held.has(id) && !this.asked.has(id))
      .sort((a, b) => near(a) - near(b));
  }

  tilesNear(x: number, z: number, r: number): readonly TilePieces[] {
    if (!(r <= LANE_READ_REACH)) throw new Error(`the lanes within ${r} m of a point read: the ring holds the tiles within ${LANE_READ_REACH} m (LANE_READ_REACH)`);
    const point = { minX: x, maxX: x, minZ: z, maxZ: z };
    const near = this.boxes.query(x - r, z - r, x + r, z + r).filter((id) => between(point, this.ring.listed.get(id)!) <= r);
    return near.map((id) => {
      const t = this.held.get(id);
      if (!t) throw new Error(`map tile ${id}: its traffic is not loaded, the lanes within ${r} m of (${x}, ${z}) read`);
      return t;
    });
  }

  /** The tile's pieces, by their routes' indices. */
  private keep(id: MapTileId, layer: unknown): void {
    const pieces = (layer as TrafficTile).pieces.map((p) => ({ route: this.reader.indexOf(p.route)!, points: p.points }));
    this.held.set(id, { id, pieces });
    this.changes++;
  }
}
