import { type MapTileEntry, type MapTileId, type MapTileIndex, type MapTileLayer, MAP_TILE_DRAW_RADIUS, MAP_TILE_DRAW_UNLOAD_RADIUS, checkMapTileFormat, mapTileReach, mapTilesWithin } from "@seki/core";
import { RingMemory } from "./ring-memory";
import type { LublinTables } from "./tile-slot";
import type { LublinChunkData, LublinMapChunkData, LublinPropTable } from "./types";

/**
 * The registry of Lublin's map tiles held in memory (ADR-0115 B3c): the `map` layer of every tile, the
 * light index the game holds of the whole city, and the content (`chunks`, `props`) of the tiles
 * round the player. The tables it gives (`tables`) list every chunk of the index in the city's order;
 * a chunk whose tile is not in is a ghost (Fowler, PoEAA, Lazy Load): its id, district and bounds
 * from the `map` layer, any other read an error naming it, never another value. A tile coming in
 * fills its ghosts, so a module that took them before reads the city's chunk after.
 *
 * Which tiles to hold round a point: those within the draw radius with the tiles their content reads (`reach`, baked
 * from the data, ADR-0115 B3c6d1d), and, with hysteresis, a tile in that the unload radius would hold so; the tiles to
 * bring in come nearest first, ties in the index's order. The tiles to let go are named (`toLeave`) and a tile
 * leaves when the stream lets it (`leave`, B3c8a): reads of its chunks fail again. Patterns: Unreal World Partition's streaming round a source over a grid's
 * always-loaded data layer, level streaming with hysteresis (Nystrom, "Game Programming Patterns",
 * Spatial Partition), and the PoEAA ghost.
 */

const INDEX_KEYS = new Set(["id", "district", "bounds"]);

/** The other tiles each tile's content reads (`CONTENT_REACH`, baked by `pnpm map:bake`). */
export type MapTileReach = Readonly<Record<MapTileId, readonly MapTileId[]>>;

/** The tiles the content of each chunk off the tiles reads, by chunk id (`OFF_TILE_REACH`, baked by `pnpm map:bake`, ADR-0115 B3c8d3b). */
export type OffTileReach = Readonly<Record<string, readonly MapTileId[]>>;

/**
 * The tiles `ids` and the tiles their content reads, in the index's order: a tile is held whole with what its
 * content needs (the cell dependencies of a build, World Partition's data layers a cell's actors refer to), one step
 * deep, since a tile's row lists every tile its content read, through whatever chain.
 */
export const withContentReach = (index: MapTileIndex, ids: Iterable<MapTileId>, reach: MapTileReach): MapTileId[] => {
  const out = new Set<MapTileId>();
  for (const id of ids) for (const r of [id, ...(reach[id] ?? [])]) out.add(r);
  return index.tiles.filter((t) => out.has(t.id)).map((t) => t.id);
};

/** A tile's content layers as the port gives them, before they are checked. */
export interface MapTileContent {
  readonly chunks: unknown;
  readonly props: unknown;
}

/** A read of a chunk whose tile is not in: the chunk, what was read and the tile to bring in (ADR-0115 B3c6d3, Fail Fast). */
const notLoaded = (id: string, what: string, tile: MapTileId): Error => new Error(`chunk ${id}: its tile is not loaded, ${what} read (map tile ${tile})`);

/** A layer's JSON checked against the format and the chunks its index lists. */
const layerOf = <T>(t: MapTileEntry, layer: MapTileLayer, json: unknown): T => {
  checkMapTileFormat((json as { format?: unknown } | undefined)?.format, `map/${t.id}.${layer}.json`);
  if (layer === "props") return json as T;
  const chunks = (json as { chunks: readonly { id: string }[] }).chunks;
  if (chunks.length !== t.chunks.length) throw new Error(`map/${t.id}.${layer}.json: ${chunks.length} chunks, the index lists ${t.chunks.length}`);
  return json as T;
};

/** A chunk's place in a tile that can come and go: filled when the tile comes in, emptied back to its index's part when it leaves. */
interface ChunkSlot {
  readonly fill: (c: LublinChunkData) => void;
  readonly empty: () => void;
}

/**
 * A chunk of a tile not in from the start: the index's part of it at once, the rest while `isIn` says so; a tile
 * leaving takes its content out of the target (B3c8a), so the next read fails again.
 */
const ghostChunk = (index: LublinMapChunkData, tile: MapTileId, isIn: () => boolean): { chunk: LublinChunkData } & ChunkSlot => {
  const target: Record<string, unknown> = { id: index.id, district: index.district, bounds: index.bounds };
  const guard = (key: string | symbol, what: string): void => {
    if (typeof key === "string" && !INDEX_KEYS.has(key) && !isIn()) throw notLoaded(index.id, what, tile);
  };
  const chunk = new Proxy(target, {
    get: (t, key, r) => (guard(key, String(key)), Reflect.get(t, key, r)),
    has: (t, key) => (guard(key, String(key)), Reflect.has(t, key)),
    ownKeys: (t) => (guard("keys", "its keys"), Reflect.ownKeys(t)),
  }) as unknown as LublinChunkData;
  const empty = (): void => {
    for (const key of Object.keys(target)) if (!INDEX_KEYS.has(key)) delete target[key];
  };
  return { chunk, fill: (c) => void Object.assign(target, c), empty };
};

/**
 * A chunk in from the start (ADR-0115 B3c8a): the plain object the tile gave, as fast to read as the whole city's.
 * Leaving makes each content key the city's chunks have (`keys`) a getter that fails naming the tile, so a read, a
 * spread or a `JSON.stringify` of it fails as a ghost's does (`in` and `Object.keys` answer, unlike a ghost's); coming
 * in again puts the new content's keys back as plain data.
 */
const keptChunk = (c: LublinChunkData, tile: MapTileId, keys: ReadonlySet<string>): ChunkSlot => {
  const target = c as unknown as Record<string, unknown>;
  const gone = (key: string): PropertyDescriptor => ({
    enumerable: true,
    configurable: true,
    get: () => {
      throw notLoaded(c.id, key, tile);
    },
  });
  return {
    fill: (raw) => {
      for (const key of Object.keys(target)) if (!INDEX_KEYS.has(key)) delete target[key];
      Object.assign(target, raw);
    },
    empty: () => {
      for (const key of keys) if (!INDEX_KEYS.has(key)) Object.defineProperty(target, key, gone(key));
    },
  };
};

export class MapTileRegistry {
  /** The city's tables over the tiles: ghosts for the chunks of tiles not in. */
  readonly tables: LublinTables;
  private readonly entries: ReadonlyMap<MapTileId, MapTileEntry>;
  private readonly held = new Set<MapTileId>();
  private readonly asked = new Set<MapTileId>();
  /** Each chunk's slot, for a registry not holding the whole city from the start: its chunks fill and empty with their tile. */
  private readonly ghosts = new Map<string, ChunkSlot>();
  /** Every key the content of a chunk in so far had: what a chunk leaving fails a read of. */
  private readonly contentKeys = new Set<string>();
  private readonly furniture: Record<string, LublinPropTable[string]> = {};
  /** Chunk ids in the city's order, and each one's tile. */
  private readonly order: readonly { readonly id: string; readonly tile: MapTileId }[];
  /** Each chunk's tile. */
  private readonly tileOfChunk: ReadonlyMap<string, MapTileId>;
  /** How many tiles came in after the start (`LublinTables.entered`). */
  private came = 0;
  /** How many tiles left (`LublinTables.left`). */
  private gone = 0;
  /** Each tile that left: the count of tiles left once it did, the last time (`keptSince`). */
  private readonly leftAt = new Map<MapTileId, number>();
  /** The last tiles `wanted`. */
  private readonly ring = new RingMemory();

  /**
   * The registry over `index`, the `map` layer of every tile (`map`), and the content of the tiles
   * in from the start (`content`), holding with each tile the tiles its content reads (`reach`; none by default,
   * the draw radius alone). With every tile's content given, the tables are plain objects, the ones the whole city
   * always gave. A chunk off the tiles (W-3's, Trasa Podziemna's) is kept with the tiles its content reads (`offTile`;
   * without its row, never: `keptSince`).
   */
  constructor(
    readonly index: MapTileIndex,
    map: (id: MapTileId) => unknown,
    content: ReadonlyMap<MapTileId, MapTileContent>,
    private readonly reach: MapTileReach = {},
    private readonly offTile: OffTileReach = {},
  ) {
    checkMapTileFormat(index.format, "map/index.json");
    this.entries = new Map(index.tiles.map((t) => [t.id, t]));
    const placed: { tile: MapTileId; map: LublinMapChunkData; chunk: LublinChunkData | undefined; order: number }[] = [];
    for (const t of index.tiles) {
      const own = content.get(t.id);
      const chunks = own ? this.read(t, own) : undefined;
      if (own) this.held.add(t.id);
      layerOf<{ chunks: LublinMapChunkData[] }>(t, "map", map(t.id)).chunks.forEach((m, i) => placed.push({ tile: t.id, map: m, chunk: chunks?.[i], order: t.chunks[i]!.order }));
    }
    placed.sort((a, b) => a.order - b.order);
    this.order = placed.map((p) => ({ id: p.map.id, tile: p.tile }));
    this.tileOfChunk = new Map(this.order.map((o) => [o.id, o.tile]));
    const whole = this.held.size === index.tiles.length;
    // The whole city from the start never lets a tile go: its chunks are the plain objects it always gave. Part of it
    // lets tiles come and go (B3c8a): a chunk in from the start stays its plain object, the others are ghosts.
    const chunks = placed.map((p) => {
      if (whole) return p.chunk!;
      if (p.chunk) {
        this.ghosts.set(p.map.id, keptChunk(p.chunk, p.tile, this.contentKeys));
        return p.chunk;
      }
      const ghost = ghostChunk(p.map, p.tile, () => this.held.has(p.tile));
      this.ghosts.set(p.map.id, ghost);
      return ghost.chunk;
    });
    this.tables = {
      chunks,
      props: whole ? this.cityProps() : this.propsOverTiles(),
      map: placed.map((p) => p.map),
      missing: (x, z) => this.missingAt(x, z),
      holdsChunk: (id) => this.holdsChunk(id),
      entered: () => this.came,
      left: () => this.gone,
      keptSince: (id, since) => this.keptSince(id, since),
    };
  }

  /** Whether a tile can leave: part of the city from the start; the whole city's chunks are plain objects, and none leaves (B3c8a). */
  get letsGo(): boolean {
    return this.ghosts.size > 0;
  }

  /** Whether the tile's content is in. */
  has(id: MapTileId): boolean {
    return this.held.has(id);
  }

  /**
   * Whether the content round (x, z) is in: the tile of the chunk under it and the tiles that tile's content reads
   * (`reach`), so a place of that chunk (a spot by its walls, its height) is the city's to read (ADR-0115 B3c6d3). A
   * point under no chunk is not.
   */
  holds(x: number, z: number): boolean {
    const tile = this.tileAt(x, z);
    return tile !== undefined && this.held.has(tile) && this.missingIn(tile) === null;
  }

  /**
   * The first tile not in that the content over (x, z) reads when the tile of the chunk under it is in: the tiles its
   * content reads (`reach`); null when they are in, or under no chunk or a tile not in (`LublinTables.missing`, k1639).
   */
  missingAt(x: number, z: number): MapTileId | null {
    if (this.held.size === this.index.tiles.length) return null;
    const tile = this.tileAt(x, z);
    return tile !== undefined && this.held.has(tile) ? this.missingIn(tile) : null;
  }

  /** Whether the content round the chunk `id` is in: its tile and the tiles its content reads (`LublinTables.holdsChunk`). */
  holdsChunk(id: string): boolean {
    const tile = this.tileOfChunk.get(id);
    return tile !== undefined && this.held.has(tile) && this.missingIn(tile) === null;
  }

  /**
   * Whether what was made of the chunk `id`'s content when `since` tiles had left is still its content
   * (`LublinTables.keptSince`, ADR-0115 B3c8b): its content is held, and neither its tile nor a tile its content reads
   * left after that, even if it is back (its content then is the tile's as it came again). A chunk off the tiles (W-3's,
   * Trasa Podziemna's) the same over the tiles of its `offTile` row (B3c8d3b, uwaga v1677): all held, none left since;
   * without a row, never, so what was made of it is made again after any tile left.
   */
  keptSince(id: string, since: number): boolean {
    const tile = this.tileOfChunk.get(id);
    const row = tile === undefined ? this.offTile[id] : [tile, ...(this.reach[tile] ?? [])];
    return row !== undefined && row.every((t) => this.held.has(t) && (this.leftAt.get(t) ?? 0) <= since);
  }

  private tileAt(x: number, z: number): MapTileId | undefined {
    return this.index.tiles.find((t) => t.chunks.some((c) => x >= c.bounds.minX && x <= c.bounds.maxX && z >= c.bounds.minZ && z <= c.bounds.maxZ))?.id;
  }

  private missingIn(tile: MapTileId): MapTileId | null {
    return [tile, ...(this.reach[tile] ?? [])].find((id) => !this.held.has(id)) ?? null;
  }

  /**
   * The tiles whose content counting these chunks reads: the tile of each with the tiles its content reads (`reach`),
   * in the index's order. A save's sleepers (`savedChunks`) are counted by their chunks when the save is restored.
   */
  tilesOfChunks(chunks: Iterable<string>): MapTileId[] {
    const ids = new Set(chunks);
    const tiles = this.index.tiles.filter((t) => t.chunks.some((c) => ids.has(c.id))).map((t) => t.id);
    return withContentReach(this.index, tiles, this.reach);
  }

  /** The tiles whose content is in, in the index's order. */
  tilesIn(): MapTileId[] {
    return this.index.tiles.filter((t) => this.held.has(t.id)).map((t) => t.id);
  }

  /**
   * The tiles held round (x, z): what `toEnter` brings in and `toLeave` keeps. Those within the draw radius with the
   * tiles their content reads, the ring `openMapTiles` starts with (`firstMapTiles`), and a tile in that the unload
   * radius holds so (hysteresis, ADR-0115 B3c6d3): hysteresis keeps a tile, it never brings one in. A tile in past the
   * draw radius is drawn by no ring, so nothing reads its content and the tiles its own row names are not wanted. The
   * same list till the point or the tiles in change (`RingMemory`).
   */
  wanted(x: number, z: number): readonly MapTileId[] {
    return this.ring.round(x, z, [this.came + this.gone], () => {
      const near = new Set(withContentReach(this.index, mapTilesWithin(this.index, x, z, MAP_TILE_DRAW_RADIUS), this.reach));
      const kept = new Set(withContentReach(this.index, mapTilesWithin(this.index, x, z, MAP_TILE_DRAW_UNLOAD_RADIUS), this.reach));
      return this.index.tiles.filter((t) => near.has(t.id) || (this.held.has(t.id) && kept.has(t.id))).map((t) => t.id);
    });
  }

  /**
   * The tiles to bring in round (x, z), with the tiles `also` names (`tilesOfChunks`): wanted, neither in nor on their
   * way; nearest first, ties in the index's order.
   */
  toEnter(x: number, z: number, also: Iterable<MapTileId> = []): MapTileId[] {
    const near = (id: MapTileId): number => mapTileReach(this.entries.get(id)!, x, z);
    const extra = new Set(also);
    return this.index.tiles
      .filter((t) => extra.has(t.id))
      .map((t) => t.id)
      .concat(this.wanted(x, z).filter((id) => !extra.has(id)))
      .filter((id) => !this.held.has(id) && !this.asked.has(id))
      .sort((a, b) => near(a) - near(b));
  }

  /** The tiles in that (x, z) no longer holds, past the unload radius and read by no tile held: `leave` takes them out (B3c8a). */
  toLeave(x: number, z: number): MapTileId[] {
    const kept = new Set(this.wanted(x, z));
    return this.tilesIn().filter((id) => !kept.has(id));
  }

  /** Marks the tile as on its way; false when it is in or already asked for, so it is fetched once. */
  ask(id: MapTileId): boolean {
    if (!this.entries.has(id)) throw new Error(`map tile ${id}: not in the index`);
    if (this.held.has(id) || this.asked.has(id)) return false;
    this.asked.add(id);
    return true;
  }

  /** A tile asked for that did not come: it stays out, and the next `toEnter` names it again. */
  failed(id: MapTileId): void {
    this.asked.delete(id);
  }

  /**
   * Puts the tile's content in: its ghosts read the chunks from now on. Checked first, so content
   * that does not match the index throws and leaves the tile out, as a failed fetch does.
   */
  enter(id: MapTileId, content: MapTileContent): void {
    const t = this.entries.get(id);
    if (!t) throw new Error(`map tile ${id}: not in the index`);
    if (this.held.has(id)) return;
    let chunks: LublinChunkData[];
    try {
      chunks = this.read(t, content);
    } finally {
      this.asked.delete(id);
    }
    for (const c of chunks) this.ghosts.get(c.id)?.fill(c);
    this.held.add(id);
    this.came++;
  }

  /**
   * Takes the tile's content out (ADR-0115 B3c8a): its chunks fail any read of their content again, as ghosts do, and
   * its furniture's rows are gone. The caches built over it let go of what they kept by its chunks when they
   * next see `LublinTables.left` grow (`perChunk`). The whole city from the start lets no tile go.
   */
  leave(id: MapTileId): void {
    const t = this.entries.get(id);
    if (!t) throw new Error(`map tile ${id}: not in the index`);
    if (!this.letsGo) throw new Error(`map tile ${id}: the whole city lets no tile go`);
    if (!this.held.delete(id)) return;
    for (const c of t.chunks) {
      this.ghosts.get(c.id)!.empty();
      delete this.furniture[c.id];
    }
    this.gone++;
    this.leftAt.set(id, this.gone);
  }

  /** The tile's chunks and furniture, checked, the furniture kept. */
  private read(t: MapTileEntry, content: MapTileContent): LublinChunkData[] {
    const chunks = layerOf<{ chunks: LublinChunkData[] }>(t, "chunks", content.chunks).chunks;
    const props = layerOf<{ props: LublinPropTable }>(t, "props", content.props).props;
    chunks.forEach((c, i) => {
      if (c.id !== t.chunks[i]!.id) throw new Error(`map/${t.id}.chunks.json: chunk ${i} is ${c.id}, the index lists ${t.chunks[i]!.id}`);
    });
    for (const c of chunks) for (const key of Object.keys(c)) this.contentKeys.add(key);
    Object.assign(this.furniture, props);
    return chunks;
  }

  /** The furniture of the whole city, a plain record keyed in the city's order. */
  private cityProps(): LublinPropTable {
    const out: Record<string, LublinPropTable[string]> = {};
    for (const { id } of this.order) if (this.furniture[id]) out[id] = this.furniture[id];
    return out;
  }

  /**
   * The furniture over tiles some of which are out: a chunk's row once its tile is in; a row of a chunk
   * out, or the table's keys while any tile is out, an error naming the chunk.
   */
  private propsOverTiles(): LublinPropTable {
    const tileOf = new Map(this.order.map((o) => [o.id, o.tile]));
    const guard = (key: string | symbol): void => {
      const tile = typeof key === "string" ? tileOf.get(key) : undefined;
      if (tile !== undefined && !this.held.has(tile)) throw notLoaded(key as string, "props", tile);
    };
    const keys = (): string[] => {
      const out = this.order.find((o) => !this.held.has(o.tile));
      if (out) throw notLoaded(out.id, "the props' keys", out.tile);
      return this.order.map((o) => o.id).filter((id) => this.furniture[id]);
    };
    return new Proxy(this.furniture, {
      get: (t, key, r) => (guard(key), Reflect.get(t, key, r)),
      has: (t, key) => (guard(key), Reflect.has(t, key)),
      ownKeys: () => keys(),
      getOwnPropertyDescriptor: (t, key) => (guard(key), Reflect.getOwnPropertyDescriptor(t, key)),
    });
  }
}
