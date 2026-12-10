import { type MapTileBounds, type MapTileId, type MapTileIndex, MAP_TILE_SIZE, SpatialHash, mapTileReach } from "@seki/core";
import { TRAFFIC_RANGE, type TrafficRoute } from "../traffic-lane";
import type { RouteRow, RouteTable, TrafficTile } from "./traffic-pieces";
import type { TilePieces, TrafficNet } from "./traffic-slot";
import { TrafficTiles } from "./traffic-tiles";

/**
 * The traffic's layers held round the player (ADR-0115 B3c5c2): the reader of the table and the tiles' `traffic`
 * layers (`TrafficTiles`, c1), each layer once, with the pieces of the tiles in for the readers of the lanes near a
 * point, and the ring of tiles to hold.
 *
 * The ring is wider than the content's (`MAP_TILE_DRAW_RADIUS`), as the layer is small: every tile whose pieces come
 * within `LANE_READ_REACH` of a chunk of a content tile, so the parked cars, the crowd and the barriers of a chunk in
 * read the lanes of the tile next door; and every tile of each route whose box lies within the traffic's farthest range
 * (`TRAFFIC_RANGE.high`), so the routes the vehicles drive round the player are whole (the closure, k1528).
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
  /** For each tile of the index, the listed tiles whose pieces come within `LANE_READ_REACH` of its chunks. */
  private readonly near: ReadonlyMap<MapTileId, readonly MapTileId[]>;

  constructor(readonly index: MapTileIndex, table: unknown) {
    this.rows = (table as RouteTable).routes;
    const on = new Set(this.rows.flatMap((r) => r.tiles));
    this.listed = new Map(index.tiles.filter((t) => on.has(t.id)).map((t) => [t.id, reachOf(t.chunks)]));
    this.near = new Map(index.tiles.map((t) => [t.id, [...this.listed].filter(([, box]) => t.chunks.some((c) => between(c.bounds, box) <= LANE_READ_REACH)).map(([id]) => id)]));
  }

  /**
   * The tiles to hold round (x, z) in the index's order: the listed ones next to the content tiles `content`, and those
   * of each route whose box lies within the traffic's farthest range; a route `whole` already stays in until a quarter
   * tile further (hysteresis, as the content's ring).
   */
  wanted(x: number, z: number, content: Iterable<MapTileId>, whole: (route: number) => boolean = () => false): MapTileId[] {
    const out = new Set<MapTileId>();
    for (const id of content) for (const n of this.near.get(id) ?? []) out.add(n);
    const radius = TRAFFIC_RANGE.high.radius;
    this.rows.forEach((r, i) => {
      const [minX, minZ, maxX, maxZ] = r.box;
      const d = Math.hypot(Math.max(minX - x, 0, x - maxX), Math.max(minZ - z, 0, z - maxZ));
      if (d <= (whole(i) ? radius + MAP_TILE_SIZE / 4 : radius)) for (const t of r.tiles) out.add(t);
    });
    return this.index.tiles.filter((t) => out.has(t.id)).map((t) => t.id);
  }
}

export class TrafficLayers implements TrafficNet {
  readonly reader: TrafficTiles;
  readonly ring: TrafficRing;
  readonly routes: readonly TrafficRoute[];
  /** The listed tiles by the box their pieces lie in, in 256 m cells. */
  private readonly boxes = new SpatialHash<MapTileId>(MAP_TILE_SIZE);
  private readonly held = new Map<MapTileId, TilePieces>();
  private readonly asked = new Set<MapTileId>();

  /** The layers over `index` and the table of routes (`table`, the parsed JSON), with the layers of the tiles in from the start. */
  constructor(index: MapTileIndex, table: unknown, layers: ReadonlyMap<MapTileId, unknown>) {
    this.reader = new TrafficTiles(table, index.tiles.map((t) => t.id), layers);
    this.ring = new TrafficRing(index, table);
    this.routes = this.reader.routes;
    for (const [id, b] of this.ring.listed) this.boxes.insert(id, b.minX, b.minZ, b.maxX, b.maxZ);
    for (const t of index.tiles) if (this.reader.has(t.id)) this.keep(t.id, layers.get(t.id));
  }

  /** Whether the tile's layer is in. */
  has(id: MapTileId): boolean {
    return this.held.has(id);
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

  /** The tiles to bring in round (x, z), given the content's (`content`): wanted, neither in nor on their way; nearest first, ties in the index's order. */
  toEnter(x: number, z: number, content: Iterable<MapTileId>): MapTileId[] {
    const entry = new Map(this.ring.index.tiles.map((t) => [t.id, t]));
    const near = (id: MapTileId): number => mapTileReach(entry.get(id)!, x, z);
    return this.ring
      .wanted(x, z, content, (i) => this.reader.whole(i))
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
  }
}
