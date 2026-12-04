import type { EntityId } from "@seki/core";
import type { ChunkDef } from "../content/world-map";
import type { DeviceDef } from "../content/devices";
import { MAX_PASSERSBY_PER_CHUNK, PASSERSBY, PASSERSBY_IN_RANGE } from "../content/activity-spots";
import type { MetroStationDef } from "../content/metro";
import type { ActorDef, Presence } from "../content/builders";
import type { Entity } from "./components";
import { type IdAllocator, actorEntity, deviceEntity, propEntity } from "./factory";
import { TileEntityIds, contentSlotOf } from "./tile-entity-ids";
import { type ConditionalPlace, KeyIndex, KeyedPlace } from "./stream-keys";
import { metroPieces } from "./metro-pieces";

export { ROOM_ID_BASE, ROOM_IDS_PER_CHUNK, STREET_ID_BASE, STREET_IDS_PER_CHUNK } from "./tile-entity-ids";
export type { ConditionalPlace } from "./stream-keys";

/**
 * Ids of the background passers-by of the chunks off the map's tiles in `PASSERSBY_IN_RANGE` (ADR-0111):
 * MAX_PASSERSBY_PER_CHUNK per chunk in table order from here, outside the allocator, so giving a chunk
 * passers-by moves no id the allocator hands out after the catalog (G-1063: W-3's corridor fight turned
 * on their parity). Above the vehicles' (3 000 000 + 32 a route), below the player's cars' (3 990 000).
 * A tile's chunk takes its passers-by's from its tile (`TileEntityIds.passerby`).
 */
export const PASSERBY_ID_BASE = 3_980_000;

/** A keyed character of the content. */
const actorTemplate = (id: EntityId, chunk: string, def: ActorDef): Template => ({ id, chunk, key: def.spawn.key, make: () => actorEntity(id, def, chunk), ...(def.when ? { when: def.when } : {}) });

/** A recipe for one entity with an id reserved up front, so reloading gives it the same id. */
export interface Template {
  readonly id: EntityId;
  readonly chunk: string;
  /** Keyed entities carry state across unloads and saves; static props do not. */
  readonly key: string | null;
  readonly make: () => Entity;
  /** Flags that decide whether the actor is in the world at all (ADR-0023). */
  readonly when?: Presence;
  /** A parked car's place in `PARKED_CARS` (ADR-0050): gone for good once she broke into it (ADR-0097). */
  readonly parked?: number;
}

/**
 * What the streamed world is made of: each chunk's templates and the current contract's targets. A map
 * tile's chunk takes its ids from its tile (ADR-0115 point 3) and is counted only when first asked for
 * (ADR-0115 commit 8): when it streams in, or when a key or an id of it is looked up. Its tile's chunks
 * before it in the table are counted with it, as its ids follow theirs. The chunks off the tiles take theirs
 * from the allocator in the table's order (the ids of the reference world depend on it), so they are
 * counted at once. The keys of the whole content (`KeyIndex`) are known from the start, apart from it.
 *
 * Pattern: Lazy Load (Fowler, PoEAA) per tile, as Unreal's World Partition loads a cell when a streaming
 * source comes near. Unlike it, a counted chunk stays: its templates are a sliver of the content they point
 * into, which stays in memory anyway (ADR-0115 commit 8, the heap measured), and counting a tile gives the
 * same ids whenever and in whatever order it happens, as its ids hang on nothing outside it.
 */
export class StreamCatalog {
  /** The templates of each chunk counted so far. */
  private readonly content = new Map<string, Template[]>();
  private readonly keys = new KeyIndex();
  private contract: readonly Template[] = [];
  /** Templates of replaced jobs, known by key only to bring their saved people back (G-178). */
  private readonly former = new Map<string, Template>();
  /** Ids reserved for each chunk's background passers-by (ADR-0040); the passer-by system spawns them. */
  readonly passerbyIds = new Map<string, readonly EntityId[]>();

  /** Where each chunk's entities take their ids (ADR-0115 point 3): its map tile, or the schemes from before the tiles. */
  private readonly ids: TileEntityIds;
  /** The table's place of each chunk (the last, for an id twice in it). */
  private readonly orderOf = new Map<string, number>();
  /** Each tile's chunks in the table's order, and how many of them are counted (always the first ones). */
  private readonly tiles = new Map<number, { readonly orders: number[]; counted: number }>();

  constructor(
    allocator: IdAllocator,
    private readonly chunks: readonly ChunkDef[],
    private readonly devices: readonly DeviceDef[],
    private readonly metro: readonly MetroStationDef[],
  ) {
    const ids = (this.ids = new TileEntityIds(allocator, chunks));
    const tiled = new Set(chunks.filter((_, order) => ids.tiled(order)).map((c) => c.id));
    const inTable = new Set(chunks.map((c) => c.id));
    // The keys of every chunk at once, in the order the catalog met them when it counted every chunk up front.
    chunks.forEach((chunk, order) => {
      this.orderOf.set(chunk.id, order);
      const count = () => this.countTo(chunk.id);
      for (const def of chunk.actors) this.keys.add(new KeyedPlace(def.spawn.key, chunk.id, def.when, count), true);
      if (!ids.tiled(order) || chunk.tile === undefined) return;
      for (const d of devices) if (d.chunk === chunk.id) this.keys.add(new KeyedPlace(d.key, chunk.id, undefined, count), false);
      const tile = this.tiles.get(chunk.tile) ?? { orders: [], counted: 0 };
      tile.orders.push(order);
      this.tiles.set(chunk.tile, tile);
    });
    for (const d of devices) if (inTable.has(d.chunk) && !tiled.has(d.chunk)) this.keys.add(new KeyedPlace(d.key, d.chunk, undefined, () => {}), false);
    // Off the tiles, counted at once in the table's order: each chunk's own content, then devices (ADR-0029)
    // after every chunk's, so the ids above stay what they were, then metro entrances (ADR-0071), from the allocator.
    chunks.forEach((_, order) => {
      if (!ids.tiled(order)) this.count(order);
    });
    this.addDevices(devices.filter((d) => !tiled.has(d.chunk)), () => allocator.take());
    this.addMetro((c) => !tiled.has(c), () => allocator.take());
    // Passers-by (ADR-0040) last, so every id above stays what it was.
    chunks.forEach((chunk, order) => {
      const count = Math.min(MAX_PASSERSBY_PER_CHUNK, PASSERSBY[chunk.id] ?? 0);
      if (count === 0) return;
      const inRange = PASSERSBY_IN_RANGE.has(chunk.id);
      const idOf = (i: number): EntityId | null => (ids.tiled(order) ? ids.passerby(order, i) : inRange ? PASSERBY_ID_BASE + order * MAX_PASSERSBY_PER_CHUNK + i : allocator.take());
      this.passerbyIds.set(chunk.id, Array.from({ length: count }, (_, i) => idOf(i)).filter((id): id is EntityId => id !== null));
    });
  }

  /** Counts a tile's chunk and those of its tile before it in the table, if not yet; a chunk off the tiles is counted already. */
  private countTo(chunkId: string): void {
    const order = this.orderOf.get(chunkId);
    const slot = order === undefined ? undefined : this.chunks[order]?.tile;
    const tile = slot === undefined ? undefined : this.tiles.get(slot);
    if (!tile || order === undefined) return;
    const upTo = tile.orders.indexOf(order);
    while (tile.counted <= upTo) this.count(tile.orders[tile.counted++]!);
  }

  /** Counts every chunk of a tile (the tile of an id looked up). */
  private countTile(slot: number): void {
    const last = this.tiles.get(slot)?.orders.at(-1);
    if (last !== undefined) this.countTo(this.chunks[last]!.id);
  }

  /** The templates of the chunk at `order`: its solids, characters, street and rooms; a tile's chunk then its devices and metro pieces. */
  private count(order: number): void {
    const chunk = this.chunks[order]!;
    const ids = this.ids;
    const list: Template[] = [];
    this.content.set(chunk.id, list);
    const add = (id: EntityId | null, t: (id: EntityId) => Template) => id !== null && list.push(t(id));
    for (const prop of chunk.props) add(ids.content(order, chunk.id), (id) => ({ id, chunk: chunk.id, key: null, make: () => propEntity(id, prop, chunk.id) }));
    const keyed = this.keys.ofChunkOf(chunk.id);
    chunk.actors.forEach((def, i) => {
      const id = ids.content(order, chunk.id);
      const t = id === null ? null : actorTemplate(id, chunk.id, def);
      if (t) list.push(t);
      const place = keyed[i];
      if (place) this.keys.resolveActor(place, t);
    });
    (chunk.street ?? []).forEach((prop, i) =>
      add(ids.street(order, chunk.id, i), (id) => ({ id, chunk: chunk.id, key: null, make: () => propEntity(id, prop, chunk.id), ...(prop.parked ? { parked: prop.parked.index } : {}) })),
    );
    (chunk.rooms ?? []).forEach((prop, i) => add(ids.room(order, chunk.id, i), (id) => ({ id, chunk: chunk.id, key: null, make: () => propEntity(id, prop, chunk.id) })));
    // A tile's chunk: its devices and metro pieces after its own content, from its tile's range too.
    if (!ids.tiled(order)) return;
    this.addDevices(this.devices.filter((d) => d.chunk === chunk.id), () => ids.content(order, chunk.id));
    this.addMetro((c) => c === chunk.id, () => ids.content(order, chunk.id));
  }

  /** Devices (ADR-0029) in their list's order, into the lists of their chunks of the table, each with its keyed place. */
  private addDevices(devices: readonly DeviceDef[], take: () => EntityId | null): void {
    for (const def of devices) {
      const list = this.content.get(def.chunk);
      if (!list) continue;
      const id = take();
      const t: Template | null = id === null ? null : { id, chunk: def.chunk, key: def.key, make: () => deviceEntity(id, def) };
      if (t) list.push(t);
      const place = this.keys.ofChunkOf(def.chunk).find((p) => p.resolved === undefined && p.key === def.key);
      if (place) place.resolved = t;
    }
  }

  /** The pieces of the metro's entrances (ADR-0071) in the chunks `here` accepts, station by station. */
  private addMetro(here: (chunk: string) => boolean, take: () => EntityId | null): void {
    for (const station of this.metro) {
      for (const entrance of station.entrances) {
        const list = this.content.get(entrance.chunk);
        if (!list || !here(entrance.chunk)) continue;
        for (const make of metroPieces(station.id, entrance)) {
          const id = take();
          if (id !== null) list.push({ id, chunk: entrance.chunk, key: null, make: () => make(id) });
        }
      }
    }
  }

  /** The id of resident `index` of the chunk at `order` (ADR-0041): its tile's, or off the tiles the crowd's by its place in the table. */
  residentId(order: number, index: number): EntityId | null {
    return this.ids.resident(order, index);
  }

  /** Replaces the contract's targets; the old ones are forgotten by key, the new ones known by it. */
  setContract(templates: readonly Template[]): void {
    for (const old of this.contract) this.keys.forget(old.key ?? "");
    this.contract = templates;
    for (const t of templates) this.keys.setTarget(t);
  }

  /** Templates of a replaced job (G-178): never spawned with a chunk, only found for a saved key. */
  addFormer(templates: readonly Template[]): void {
    for (const t of templates) if (t.key) this.former.set(t.key, t);
  }

  /** Forgets the replaced jobs' templates but those of `keys` (G-188): nobody else of them is about. */
  keepFormer(keys: ReadonlySet<string>): void {
    for (const k of [...this.former.keys()]) if (!keys.has(k)) this.former.delete(k);
  }

  /**
   * The contract's site cleared (G-195): its people are known by key only from now on, as a
   * replaced job's, so no chunk brings them back and only those saved in the world return.
   */
  closeContract(): void {
    this.addFormer(this.contract);
    this.setContract([]);
  }

  /** The template of a replaced job's person, by key. */
  formerOf(key: string): Template | undefined {
    return this.former.get(key);
  }

  /** The key of the keyed actor whose id this is, in any of its places (G-901), if any. */
  keyOf(id: EntityId): string | undefined {
    // An id of a tile's content: its tile counted first, so the answer is a catalog's counted up front.
    const slot = contentSlotOf(id);
    if (slot !== null) this.countTile(slot);
    const key = this.keys.keyOf(id);
    if (key !== undefined) return key;
    for (const t of [...this.contract, ...this.former.values()]) if (t.id === id) return t.key ?? undefined;
    return undefined;
  }

  /** The id a key wakes with under these flags, as `restoreEntities` picks its template. */
  idOf(key: string, flags: readonly string[]): EntityId | undefined {
    return (this.formerOf(key) ?? this.placeOf(key, flags))?.id;
  }

  /** The contract's targets that stand in a chunk accepted by `inChunk`. */
  contractIn(inChunk: (chunkId: string) => boolean): Template[] {
    return this.contract.filter((t) => inChunk(t.chunk));
  }

  /** A chunk's static props, in table order. */
  propsOf(chunkId: string): Template[] {
    return this.contentOf(chunkId).filter((t) => t.key === null);
  }

  /** A chunk's keyed characters, then the contract's targets standing in it. */
  actorsOf(chunkId: string): Template[] {
    const own = this.contentOf(chunkId).filter((t) => t.key !== null);
    return [...own, ...this.contract.filter((t) => t.chunk === chunkId)];
  }

  /** The place a key has under these flags (ADR-0038), or its only one. */
  placeOf(key: string, flags: readonly string[]): Template | undefined {
    return this.keys.placeOf(key, flags);
  }

  /**
   * Keyed actors with a condition, chunk by chunk in table order, the contract's with their chunk. Their
   * chunks are not counted for it: a place's template (and id) comes when asked for.
   */
  conditional(chunks: readonly ChunkDef[]): ConditionalPlace[] {
    return chunks.flatMap((chunk) => [
      ...(this.orderOf.has(chunk.id) ? this.keys.conditionalIn(chunk.id) : []),
      ...this.contract.flatMap((t) => (t.chunk === chunk.id && t.when && t.key !== null ? [{ key: t.key, chunk: t.chunk, when: t.when, template: () => t }] : [])),
    ]);
  }

  /** A chunk's templates, counted now if they were not. */
  private contentOf(chunkId: string): readonly Template[] {
    if (!this.content.has(chunkId)) this.countTo(chunkId);
    return this.content.get(chunkId) ?? [];
  }
}
