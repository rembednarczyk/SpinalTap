import type { MapTileId, MapTilePort } from "@seki/core";
import { type HeldTiles, enterMapTiles } from "./tiles";

/**
 * A point of the plan: where the game asks for its tiles, with the chunks a start there counts besides (a save's
 * sleepers, `savedChunks`), whose tiles it brings in too.
 */
interface At {
  readonly x: number;
  readonly z: number;
  readonly chunks?: readonly string[];
}

/**
 * The map's tiles streamed round the game's source after the boot (ADR-0115 B3c6d3): the content tiles the registry
 * wants round a point (`MapTileRegistry.wanted`: the draw radius with the tiles their content reads) and the traffic's
 * layers its ring wants with them (`TrafficLayers`, `wanted` with the content's). No ring of its own: what to bring
 * in is the registry's and the traffic's `toEnter`, the rings `openMapTiles` starts with.
 *
 * - `pump` asks for what is missing round the player once a frame, each tile once, nearest first, and does not wait.
 * - `ready` tells whether everything wanted round a point is in: the game steps there only then (block on slow
 *   streaming), and a start or a load waits for it behind the loading screen (`bring`).
 * - A tile that cannot be had stays out and is asked for again (`MapTileRegistry.failed`); `bring` rejects naming it.
 *
 * Patterns: Unreal World Partition's streaming source with its loading range and its "block on slow streaming" (the
 * game holds instead of reading what is not in), Lazy Load (Fowler, PoEAA) per tile, Fail Fast (Shore) for a tile
 * that did not come. Unlike World Partition nothing is let go yet (`toLeave`, B3c8), and a tile comes in whole with
 * the tiles its content reads rather than by data layer.
 */
export class MapTileStream {
  /** The tiles' fetches on their way. */
  private readonly coming = new Set<Promise<void>>();
  /** What the last fetch that failed said, until one succeeds. */
  private lastError: Error | null = null;

  constructor(
    readonly held: HeldTiles,
    private readonly port: MapTilePort,
  ) {}

  /** The error of the last fetch that failed, null once one came in after it. */
  get error(): Error | null {
    return this.lastError;
  }

  /** The tiles wanted round `at` not in yet, content or traffic, in the index's order. */
  missing(at: At): MapTileId[] {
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
    return this.missing(at).length === 0;
  }

  /** Asks for the tiles round `at` not in nor on their way, once a frame; does not wait for them. */
  pump(at: At): void {
    this.ask(at)?.then(
      () => (this.lastError = null),
      (e: unknown) => (this.lastError = e as Error),
    );
  }

  /** Brings in every tile wanted round `at`: resolves once all are in, rejects naming the tiles that did not come. */
  async bring(at: At): Promise<void> {
    for (;;) {
      const asked = this.ask(at);
      if (asked) await asked;
      else if (this.ready(at)) return;
      // Asked for by a frame's `pump` and on their way: wait for them, then ask again for any that failed.
      else if (this.coming.size > 0) await Promise.allSettled([...this.coming]);
      else throw new Error(`map tiles round (${at.x}, ${at.z}) not loaded: ${this.missing(at).map((id) => `map tile ${id}`).join(", ")}`);
    }
  }

  /** Fetches what `toEnter` names round `at`; null when there is nothing to ask for. */
  private ask(at: At): Promise<void> | null {
    const { registry, traffic } = this.held;
    const ids = registry.toEnter(at.x, at.z, registry.tilesOfChunks(at.chunks ?? []));
    const layers = traffic.toEnter(at.x, at.z, registry.wanted(at.x, at.z));
    if (ids.length === 0 && layers.length === 0) return null;
    const fetch = enterMapTiles(this.held, this.port, ids, layers);
    this.coming.add(fetch);
    const done = (): void => void this.coming.delete(fetch);
    fetch.then(done, done);
    return fetch;
  }
}
