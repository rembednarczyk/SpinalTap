import type { EntityId } from "@seki/core";
import type { ChunkDef } from "../content/world-map";
import type { DeviceDef } from "../content/devices";
import { MAX_PASSERSBY_PER_CHUNK, PASSERSBY, PASSERSBY_IN_RANGE } from "../content/activity-spots";
import type { MetroStationDef } from "../content/metro";
import { type ActorDef, type Presence, isPresent } from "../content/builders";
import type { Entity } from "./components";
import { type IdAllocator, actorEntity, deviceEntity, propEntity } from "./factory";
import { TileEntityIds } from "./tile-entity-ids";
import { metroPieces } from "./metro-pieces";

export { ROOM_ID_BASE, ROOM_IDS_PER_CHUNK, STREET_ID_BASE, STREET_IDS_PER_CHUNK } from "./tile-entity-ids";

/**
 * Ids of the background passers-by of the chunks off the map's tiles in `PASSERSBY_IN_RANGE` (ADR-0111):
 * MAX_PASSERSBY_PER_CHUNK per chunk in table order from here, outside the allocator, so giving a chunk
 * passers-by moves no id the allocator hands out after the catalog (G-1063: W-3's corridor fight turned
 * on their parity). Above the vehicles' (3 000 000 + 32 a route), below the player's cars' (3 990 000).
 * A tile's chunk takes its passers-by's from its tile (`TileEntityIds.passerby`).
 */
export const PASSERBY_ID_BASE = 3_980_000;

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
 * What the streamed world is made of: every chunk's templates, reserved up front in a fixed
 * order, and the current contract's targets. A map tile's chunks take their ids from the tile
 * (ADR-0115 point 3), the others from the allocator in the table's order (the ids of the
 * reference world depend on it).
 */
export class StreamCatalog {
  private readonly content = new Map<string, Template[]>();
  private readonly byKey = new Map<string, Template>();
  /** Every place of a keyed actor of the content; one key can have one per condition (ADR-0038). */
  private readonly places = new Map<string, Template[]>();
  private contract: readonly Template[] = [];
  /** Templates of replaced jobs, known by key only to bring their saved people back (G-178). */
  private readonly former = new Map<string, Template>();
  /** Ids reserved for each chunk's background passers-by (ADR-0040); the passer-by system spawns them. */
  readonly passerbyIds = new Map<string, readonly EntityId[]>();

  /** Where each chunk's entities take their ids (ADR-0115 point 3): its map tile, or the schemes from before the tiles. */
  private readonly ids: TileEntityIds;

  constructor(allocator: IdAllocator, chunks: readonly ChunkDef[], devices: readonly DeviceDef[], metro: readonly MetroStationDef[]) {
    const ids = (this.ids = new TileEntityIds(allocator, chunks));
    const tiled = new Set(chunks.filter((_, order) => ids.tiled(order)).map((c) => c.id));
    chunks.forEach((chunk, order) => {
      const list: Template[] = [];
      this.content.set(chunk.id, list);
      const add = (id: EntityId | null, t: (id: EntityId) => Template) => id !== null && list.push(t(id));
      for (const prop of chunk.props) add(ids.content(order, chunk.id), (id) => ({ id, chunk: chunk.id, key: null, make: () => propEntity(id, prop, chunk.id) }));
      for (const def of chunk.actors) add(ids.content(order, chunk.id), (id) => this.actor(id, chunk.id, def));
      (chunk.street ?? []).forEach((prop, i) =>
        add(ids.street(order, chunk.id, i), (id) => ({ id, chunk: chunk.id, key: null, make: () => propEntity(id, prop, chunk.id), ...(prop.parked ? { parked: prop.parked.index } : {}) })),
      );
      (chunk.rooms ?? []).forEach((prop, i) => add(ids.room(order, chunk.id, i), (id) => ({ id, chunk: chunk.id, key: null, make: () => propEntity(id, prop, chunk.id) })));
      // A tile's chunk: its devices and metro pieces after its own content, from its tile's range too.
      if (!tiled.has(chunk.id)) return;
      this.addDevices(devices.filter((d) => d.chunk === chunk.id), () => ids.content(order, chunk.id));
      this.addMetro(metro, (c) => c === chunk.id, () => ids.content(order, chunk.id));
    });
    // Off the tiles: devices (ADR-0029) after every chunk's own content, so the ids above stay what they were,
    // then metro entrances (ADR-0071), from the allocator.
    this.addDevices(devices.filter((d) => !tiled.has(d.chunk)), () => allocator.take());
    this.addMetro(metro, (c) => !tiled.has(c), () => allocator.take());
    // Passers-by (ADR-0040) last, so every id above stays what it was.
    chunks.forEach((chunk, order) => {
      const count = Math.min(MAX_PASSERSBY_PER_CHUNK, PASSERSBY[chunk.id] ?? 0);
      if (count === 0) return;
      const inRange = PASSERSBY_IN_RANGE.has(chunk.id);
      const idOf = (i: number): EntityId | null => (ids.tiled(order) ? ids.passerby(order, i) : inRange ? PASSERBY_ID_BASE + order * MAX_PASSERSBY_PER_CHUNK + i : allocator.take());
      this.passerbyIds.set(chunk.id, Array.from({ length: count }, (_, i) => idOf(i)).filter((id): id is EntityId => id !== null));
    });
  }

  /** A keyed character of the content, known by its key in each of its places. */
  private actor(id: EntityId, chunk: string, def: ActorDef): Template {
    const t: Template = { id, chunk, key: def.spawn.key, make: () => actorEntity(id, def, chunk), ...(def.when ? { when: def.when } : {}) };
    this.byKey.set(def.spawn.key, t);
    this.places.set(def.spawn.key, [...(this.places.get(def.spawn.key) ?? []), t]);
    return t;
  }

  /** Devices (ADR-0029) in their list's order, into the lists of their chunks of the table. */
  private addDevices(devices: readonly DeviceDef[], take: () => EntityId | null): void {
    for (const def of devices) {
      const list = this.content.get(def.chunk);
      if (!list) continue;
      const id = take();
      if (id === null) continue;
      const t: Template = { id, chunk: def.chunk, key: def.key, make: () => deviceEntity(id, def) };
      list.push(t);
      this.byKey.set(def.key, t);
    }
  }

  /** The pieces of the metro's entrances (ADR-0071) in the chunks `here` accepts, station by station. */
  private addMetro(metro: readonly MetroStationDef[], here: (chunk: string) => boolean, take: () => EntityId | null): void {
    for (const station of metro) {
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
    for (const old of this.contract) this.byKey.delete(old.key ?? "");
    this.contract = templates;
    for (const t of templates) if (t.key) this.byKey.set(t.key, t);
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
    for (const list of this.places.values()) for (const t of list) if (t.id === id) return t.key ?? undefined;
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
    return (this.content.get(chunkId) ?? []).filter((t) => t.key === null);
  }

  /** A chunk's keyed characters, then the contract's targets standing in it. */
  actorsOf(chunkId: string): Template[] {
    const own = (this.content.get(chunkId) ?? []).filter((t) => t.key !== null);
    return [...own, ...this.contract.filter((t) => t.chunk === chunkId)];
  }

  /** The place a key has under these flags (ADR-0038), or its only one. */
  placeOf(key: string, flags: readonly string[]): Template | undefined {
    return (this.places.get(key) ?? []).find((x) => isPresent(x.when, flags)) ?? this.byKey.get(key);
  }

  /** Keyed actors with a condition, chunk by chunk in table order, the contract's with their chunk. */
  conditional(chunks: readonly ChunkDef[]): Template[] {
    return chunks.flatMap((chunk) =>
      [...(this.content.get(chunk.id) ?? []), ...this.contract.filter((c) => c.chunk === chunk.id)].filter((t) => t.when && t.key !== null),
    );
  }
}
