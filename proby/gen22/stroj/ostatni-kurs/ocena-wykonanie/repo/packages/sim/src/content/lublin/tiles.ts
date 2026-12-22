import { type MapTileId, type MapTileIndex, type MapTileLayer, type MapTilePort, type MapTileSyncPort, MAP_TILE_DRAW_RADIUS, mapTilesWithin } from "@seki/core";
import { CONTENT_REACH } from "./content-reach.generated";
import { OFF_TILE_REACH } from "./off-tile-reach.generated";
import { type MapTileContent, MapTileRegistry, withContentReach } from "./tile-registry";
import { type LublinTables, setLublinTables } from "./tile-slot";
import { TrafficLayers, TrafficRing } from "./traffic-layers";
import { setTrafficSource } from "./traffic-slot";

export { type MapTileContent, type MapTileReach, MapTileRegistry, type OffTileReach, withContentReach } from "./tile-registry";
/** The other tiles each tile's content reads (baked, ADR-0115 B3c6d1d), for the renderer's tests of its own reach (Z12). */
export { CONTENT_REACH };
export { TrafficLayers } from "./traffic-layers";

/**
 * The city's tables from its map tiles (ADR-0114 E1a), through `MapTilePort`: the index, then
 * every tile's layers. The chunks come in the city's order whatever order the tiles arrive in
 * (each chunk's `order` in the index), and the furniture is keyed in it; the map's layer
 * (ADR-0115 B3) in the same order. The registry over every tile (ADR-0115 B3c), plain tables.
 */
export const tablesFromTiles = (index: MapTileIndex, layer: (id: string, layer: MapTileLayer) => unknown): LublinTables => {
  const content = new Map(index.tiles.map((t) => [t.id, { chunks: layer(t.id, "chunks"), props: layer(t.id, "props") }]));
  return new MapTileRegistry(index, (id) => layer(id, "map"), content).tables;
};

/** Installs the city and its traffic's net from the disk (tests, tools), before its modules load. */
export const installMapTiles = (port: MapTileSyncPort): void => {
  const index = port.index();
  setLublinTables(tablesFromTiles(index, (id, layer) => port.load(id, layer)));
  setTrafficSource({ tiles: { index, table: port.routes(), layers: new Map(index.tiles.map((t) => [t.id, port.load(t.id, "traffic")])) } });
};

/** The map's tiles held round the player: the content's registry and the traffic's layers (ADR-0115 B3c5c2). */
export interface HeldTiles {
  readonly registry: MapTileRegistry;
  readonly traffic: TrafficLayers;
}

/** A tile's content layers from the port, both at once. */
const contentOf = async (port: MapTilePort, id: MapTileId): Promise<MapTileContent> => {
  const [chunks, props] = await Promise.all([port.load(id, "chunks"), port.load(id, "props")]);
  return { chunks, props };
};

/** The `traffic` layers of the tiles, each with its id. */
const trafficOf = (port: MapTilePort, ids: readonly MapTileId[]): Promise<(readonly [MapTileId, unknown])[]> => Promise.all(ids.map(async (id) => [id, await port.load(id, "traffic")] as const));

/**
 * How far off a drawn chunk's bounds the renderer reads the map data (m, along either axis): its farthest reader, the
 * places of remembrance by a building (`BUILDING_OVERHANG` + `MEMORIAL_CLEAR` + the canyons' `SPAN_MAX`), held equal to
 * the engine's `RENDER_CONTEXT` by its test. `pnpm map:bake` puts the tiles of the chunks this near a tile's chunks in its
 * row of `CONTENT_REACH` besides what its content reads, so a chunk at the ring's edge reads no ghost across a district's
 * seam the content does not cross (G-1333, ADR-0114 E5).
 */
export const RENDERER_READ_REACH = 94;

/**
 * Where the game boots (ADR-0115 B3c6d3): the new game's start, the clinic's wake spot (`PLAYER_SPAWN`, a test holds
 * them together), whose streets the title's backdrop shows. A load elsewhere brings its own tiles in behind the loading
 * screen (`MapTileStream.bring`).
 */
export const MAP_BOOT_AT = { x: 321.3, z: -65.0 } as const;

/** The content tiles a start at `at` holds: those within `MAP_TILE_DRAW_RADIUS` and the tiles their content reads (`CONTENT_REACH`), in the index's order. */
export const firstMapTiles = (index: MapTileIndex, at: { readonly x: number; readonly z: number }): MapTileId[] =>
  withContentReach(index, mapTilesWithin(index, at.x, at.z, MAP_TILE_DRAW_RADIUS), CONTENT_REACH);

/**
 * Opens the registry and the traffic's layers from the server (ADR-0115 B3c, B3c5c2) and installs their tables: the
 * index, the table of routes, the `map` layer of every tile, the content of the tiles within `MAP_TILE_DRAW_RADIUS` of
 * `at` with the tiles their content reads (`CONTENT_REACH`, B3c6d1d) and the `traffic` layer of the ring round them
 * (`TrafficRing`), or every tile's without `at`. The registry holds each tile with the tiles its content reads from then
 * on. Rejects when any of them cannot be had.
 */
export const openMapTiles = async (port: MapTilePort, at?: { readonly x: number; readonly z: number }): Promise<HeldTiles> => {
  const index = await port.index();
  const all = index.tiles.map((t) => t.id);
  const first = at ? firstMapTiles(index, at) : all;
  const [maps, content, table, everyLayer] = await Promise.all([
    Promise.all(index.tiles.map(async (t) => [t.id, await port.load(t.id, "map")] as const)),
    Promise.all(first.map(async (id) => [id, await contentOf(port, id)] as const)),
    port.routes(),
    at ? undefined : trafficOf(port, all),
  ]);
  // Round a point the ring needs the table's boxes, so its layers come once the table is in.
  const layers = everyLayer ?? (await trafficOf(port, new TrafficRing(index, table).wanted(at!.x, at!.z, first)));
  const map = new Map(maps);
  const registry = new MapTileRegistry(index, (id) => map.get(id), new Map(content), CONTENT_REACH, OFF_TILE_REACH);
  const traffic = new TrafficLayers(index, table, new Map(layers));
  setLublinTables(registry.tables);
  setTrafficSource({ net: traffic });
  return { registry, traffic };
};

/**
 * Brings the tiles in through the port, each once all its layers arrived, whatever order they come in: the content
 * tiles `ids` (`MapTileRegistry.toEnter`), with their `traffic` layer when it is not in yet, and the tiles `traffic`
 * whose `traffic` layer alone is wanted (`TrafficLayers.toEnter`). A tile or a layer in or on its way is not fetched
 * again. One that cannot be had stays out and is named again by `toEnter` (Retry, Nygard, "Release It!": the caller
 * asks again); the rest come in, and the promise rejects after all settled, naming the tiles that failed.
 */
export const enterMapTiles = async ({ registry, traffic: layers }: HeldTiles, port: MapTilePort, ids: readonly MapTileId[], traffic: readonly MapTileId[] = []): Promise<void> => {
  const asked = ids.filter((id) => registry.ask(id));
  const withLayer = new Set(asked.filter((id) => layers.ask(id)));
  const alone = traffic.filter((id) => !asked.includes(id) && layers.ask(id));
  const named = async (id: MapTileId, bring: () => Promise<void>, fail: () => void): Promise<void> => {
    try {
      await bring();
    } catch (e) {
      fail();
      throw new Error(`map tile ${id}: ${(e as Error).message}`, { cause: e });
    }
  };
  const results = await Promise.allSettled([
    ...asked.map((id) =>
      named(
        id,
        async () => {
          const [content, layer] = await Promise.all([contentOf(port, id), withLayer.has(id) ? port.load(id, "traffic") : undefined]);
          if (withLayer.has(id)) layers.enter(id, layer);
          registry.enter(id, content);
        },
        () => {
          registry.failed(id);
          if (withLayer.has(id)) layers.failed(id);
        },
      ),
    ),
    ...alone.map((id) => named(id, async () => layers.enter(id, await port.load(id, "traffic")), () => layers.failed(id))),
  ]);
  const errors = results.flatMap((r) => (r.status === "rejected" ? [(r.reason as Error).message] : []));
  if (errors.length) throw new Error(`map tiles not loaded: ${errors.join("; ")}`);
};

/**
 * Installs the city from the server before the game's modules load, every tile at once: the city map's preview and
 * its gallery (`?lublin-preview`), which draw the whole city. The game opens the tiles round its boot point
 * (`openMapTiles(port, MAP_BOOT_AT)`, ADR-0115 B3c6d3).
 */
export const installMapTilesAsync = async (port: MapTilePort): Promise<HeldTiles> => openMapTiles(port);

/**
 * A point of the plan: where the game asks for its tiles, with the chunks a start there counts besides (a save's
 * sleepers, `savedChunks`), whose tiles it brings in too.
 */
interface At {
  readonly x: number;
  readonly z: number;
  readonly chunks?: readonly string[];
}

/** What a reader off the ring holds (`MapTileStream.holdAt`): the tiles round a point and of some chunks, or of the chunks alone. */
export type HoldAt = At | { readonly chunks: readonly string[] };

/**
 * Frames the game waits before it asks again for a tile that did not come (ADR-0115 B3c6d3b, U1 of v1643): the first
 * wait, doubled after each failure in a row (Retry with Exponential Backoff, AWS Architecture Blog and Google SRE,
 * "Handling Overload"), so 30, 60 and 120 frames, some 3.5 s at 60 fps in all. Counted in frames, as the loading
 * screen's stages are (`start-prep.ts`), not by a clock: the simulation reads none.
 */
export const TILE_RETRY_FRAMES = 30;
/** Failures in a row after which the game stops asking for a tile on its own and names it (`MapTileStream.stuck`): the backoff's limit. */
export const TILE_RETRY_LIMIT = 4;

/** How a stream treats the tiles it no longer wants. */
export interface MapTileStreamOptions {
  /** Lets go of them in `pump` (ADR-0115 B3c8a); on in the game since B3c8d (`boot.ts`). */
  readonly release?: boolean;
}

/** A tile that failed: how often in a row, and the frame from which the game may ask for it again. */
interface Backoff {
  readonly failures: number;
  readonly from: number;
}

/**
 * The map's tiles streamed round the game's source after the boot (ADR-0115 B3c6d3): the content tiles the registry
 * wants round a point (`MapTileRegistry.wanted`: the draw radius with the tiles their content reads) and the traffic's
 * layers its ring wants with them (`TrafficLayers`, `wanted` with the content's). No ring of its own: what to bring
 * in is the registry's and the traffic's `toEnter`, the rings `openMapTiles` starts with.
 *
 * - `pump` asks for what is missing round the player once a frame, each tile once, nearest first, and does not wait.
 *   A tile that did not come is asked for again after a wait that doubles with each failure (`TILE_RETRY_FRAMES`),
 *   and after `TILE_RETRY_LIMIT` failures not at all: `stuck` names it, and the game says so (B3c6d3b, U1 of v1643).
 * - `ready` tells whether everything wanted round a point is in: the game steps there only then (block on slow
 *   streaming), and a start or a load waits for it behind the loading screen (`bring`).
 * - `bring` asks at once, whatever the waits (the player asked), and rejects naming the tiles that did not come.
 * - With every tile in, nothing is missing anywhere: `ready` and `pump` end at once (U2 of v1643).
 *
 * - With `release` (ADR-0115 B3c8a), `pump` lets go of the content tiles the registry no longer wants round the point
 *   (`toLeave`: past the unload radius, read by no tile held), save those a reader holds (`hold`, `holdAt`). The game
 *   turns it on (B3c8d) with its readers off the ring holding what they brought in: a page of the GPS route till it is
 *   painted, a load's point and sleepers till the save is restored, a metro stop till the ride departs.
 *
 * Patterns: Unreal World Partition's streaming source with its loading and unloading ranges and its "block on slow
 * streaming" (the game holds instead of reading what is not in), Lazy Load (Fowler, PoEAA) per tile, Fail Fast (Shore)
 * for a tile that did not come, Retry with Exponential Backoff with a limit, and reference counting of the tiles held
 * past the ring (a resource manager's handles, as a streamed level's references keep it in). Unlike World Partition a
 * tile comes in whole with the tiles its content reads rather than by data layer, and the traffic's layers leave by their
 * own ring (B3c8b3b).
 */
export class MapTileStream {
  /** The tiles' fetches on their way. */
  private readonly coming = new Set<Promise<void>>();
  /** What the last fetch that failed said, until one succeeds. */
  private lastError: Error | null = null;
  /** The frames `pump` has seen: the clock of the waits. */
  private frame = 0;
  /** The tiles that failed, content or traffic, till one comes in. */
  private readonly backoff = new Map<MapTileId, Backoff>();
  /** How many holds keep each tile from leaving (`hold`). */
  private readonly holders = new Map<MapTileId, number>();

  constructor(
    readonly held: HeldTiles,
    private readonly port: MapTilePort,
    private readonly options: MapTileStreamOptions = {},
  ) {}

  /** The error of the last fetch that failed, null once one came in after it. */
  get error(): Error | null {
    return this.lastError;
  }

  /** The tiles wanted round `at` not in yet, content or traffic, in the index's order. */
  missing(at: At): MapTileId[] {
    if (this.complete()) return [];
    const { registry, traffic } = this.held;
    const content = registry.wanted(at.x, at.z);
    const out = new Set([...content, ...registry.tilesOfChunks(at.chunks ?? [])].filter((id) => !registry.has(id)));
    for (const id of traffic.ring.wanted(at.x, at.z, content)) if (!traffic.has(id)) out.add(id);
    return registry.index.tiles.filter((t) => out.has(t.id)).map((t) => t.id);
  }

  /** Whether the content round `at` is in: the tile under it with the tiles its content reads (`MapTileRegistry.holds`). */
  holds(at: At): boolean {
    return this.held.registry.holds(at.x, at.z);
  }

  /** Whether every tile wanted round `at` is in. */
  ready(at: At): boolean {
    return this.complete() || this.missing(at).length === 0;
  }

  /** The tiles wanted round `at` the game gave up asking for on its own (`TILE_RETRY_LIMIT` failures in a row). */
  stuck(at: At): MapTileId[] {
    if (this.backoff.size === 0) return [];
    return this.missing(at).filter((id) => (this.backoff.get(id)?.failures ?? 0) >= TILE_RETRY_LIMIT);
  }

  /**
   * Asks for the tiles round `at` not in nor on their way, once a frame, a failed one once its wait is over; does not
   * wait for them. With `release`, lets go first of the tiles no longer wanted round `at` that nothing holds, unless
   * `letGo` is false: the game's picture holds while the tiles round the player come in, its rings still round where
   * she was, and the renderer reads those tiles till the rings move (ADR-0115 B3c8d).
   */
  pump(at: At, letGo = true): void {
    if (this.options.release && letGo) this.release(at);
    if (this.complete()) return;
    this.frame++;
    this.ask(at, true)?.then(
      () => (this.lastError = null),
      (e: unknown) => (this.lastError = e as Error),
    );
  }

  /**
   * Keeps the tiles from leaving till the returned release is called (ADR-0115 B3c8a): a reader off the ring that
   * brought them in (a page of the GPS route till it is painted, a save's sleepers) holds them, counted per tile, so
   * two readers holding one tile both let go before it leaves. Calling the release twice lets go once.
   */
  hold(ids: readonly MapTileId[]): () => void {
    for (const id of ids) this.holders.set(id, (this.holders.get(id) ?? 0) + 1);
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      for (const id of ids) {
        const n = this.holders.get(id)! - 1;
        if (n > 0) this.holders.set(id, n);
        else this.holders.delete(id);
      }
    };
  }

  /**
   * Holds what `bring(at)` brings in till the returned release is called (ADR-0115 B3c8d): the content tiles wanted
   * round the point (when `at` has one) and those of its chunks, with the traffic's layers the ring wants round the
   * point next to that content. A reader off the ring takes it before it brings the tiles in, so the next `pump` round
   * the player does not let them go before it read them (the GPS route's pages, v1657). One count per tile id holds its
   * content and its layer alike.
   */
  holdAt(at: HoldAt): () => void {
    const { registry, traffic } = this.held;
    const chunks = registry.tilesOfChunks(at.chunks ?? []);
    if (!("x" in at)) return this.hold(chunks);
    const content = [...new Set([...registry.wanted(at.x, at.z), ...chunks])];
    return this.hold([...new Set([...content, ...traffic.ring.wanted(at.x, at.z, content)])]);
  }

  /** The tiles in memory, in the index's order: those with their content in and those with their traffic's layer in (the browser's memory check, ADR-0115 B3c8d3). */
  inMemory(): { readonly content: MapTileId[]; readonly traffic: MapTileId[] } {
    const { registry, traffic } = this.held;
    return { content: registry.tilesIn(), traffic: registry.index.tiles.filter((t) => traffic.has(t.id)).map((t) => t.id) };
  }

  /**
   * Lets go of the content tiles in no longer wanted round `at` (`toLeave`) that nothing holds, besides those of its
   * chunks, then of the `traffic` layers the ring no longer wants round it and the content still in or wanted
   * (`TrafficLayers.toLeave`, B3c8b3b) that nothing holds; the content tiles let go.
   */
  release(at: At): MapTileId[] {
    const { registry, traffic } = this.held;
    if (!registry.letsGo) return [];
    const kept = new Set(registry.tilesOfChunks(at.chunks ?? []));
    const out = registry.toLeave(at.x, at.z).filter((id) => !kept.has(id) && !this.holders.has(id));
    for (const id of out) registry.leave(id);
    const content = new Set([...registry.wanted(at.x, at.z), ...registry.tilesIn()]);
    for (const id of traffic.toLeave(at.x, at.z, content)) if (!this.holders.has(id)) traffic.leave(id);
    return out;
  }

  /**
   * Brings in every tile wanted round `at`, asking at once: resolves once all are in, rejects naming the tiles that did
   * not come. It holds what it brings till it is done (B3c8d): the frames round the player meanwhile would let go of the
   * tiles that came first, and with tiles coming one by one it would ask for them again without end (the debug's
   * `tilesAt`). A reader that reads them later holds them itself (`holdAt`).
   */
  async bring(at: At): Promise<void> {
    const release = this.holdAt(at);
    try {
      for (;;) {
        const asked = this.ask(at, false);
        if (asked) await asked;
        else if (this.ready(at)) return;
        // Asked for by a frame's `pump` and on their way: wait for them, then ask again for any that failed.
        else if (this.coming.size > 0) await Promise.allSettled([...this.coming]);
        else throw new Error(`map tiles round (${at.x}, ${at.z}) not loaded: ${this.missing(at).map((id) => `map tile ${id}`).join(", ")}`);
      }
    } finally {
      release();
    }
  }

  /** Whether every tile is in, content and traffic: then nothing is missing anywhere. */
  private complete(): boolean {
    const { registry, traffic } = this.held;
    return registry.index.tiles.every((t) => registry.has(t.id) && traffic.has(t.id));
  }

  /** Whether the game may ask for the tile on its own now: none failed, or its wait is over and the limit not reached. */
  private due(id: MapTileId): boolean {
    const b = this.backoff.get(id);
    return !b || (b.failures < TILE_RETRY_LIMIT && this.frame >= b.from);
  }

  /** Fetches what `toEnter` names round `at` (`patient`: past the waits of the tiles that failed); null when there is nothing to ask for. */
  private ask(at: At, patient: boolean): Promise<void> | null {
    const { registry, traffic } = this.held;
    const keep = (id: MapTileId): boolean => !patient || this.due(id);
    const ids = registry.toEnter(at.x, at.z, registry.tilesOfChunks(at.chunks ?? [])).filter(keep);
    const layers = traffic.toEnter(at.x, at.z, registry.wanted(at.x, at.z)).filter(keep);
    if (ids.length === 0 && layers.length === 0) return null;
    const fetch = enterMapTiles(this.held, this.port, ids, layers);
    this.coming.add(fetch);
    const done = (): void => {
      this.coming.delete(fetch);
      for (const id of ids) this.settled(id, registry.has(id));
      for (const id of layers) if (!ids.includes(id)) this.settled(id, traffic.has(id));
    };
    fetch.then(done, done);
    return fetch;
  }

  /** After a fetch: a tile that came in is forgiven, one that did not waits twice as long as before for the next ask. */
  private settled(id: MapTileId, came: boolean): void {
    if (came) {
      this.backoff.delete(id);
      return;
    }
    const failures = (this.backoff.get(id)?.failures ?? 0) + 1;
    this.backoff.set(id, { failures, from: this.frame + TILE_RETRY_FRAMES * 2 ** (failures - 1) });
  }
}
