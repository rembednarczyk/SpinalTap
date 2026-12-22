import type { EntityId } from "@seki/core";
import type { ChunkDef } from "../content/world-map";
import type { DeviceDef } from "../content/devices";
import { MAX_PASSERSBY_PER_CHUNK, PASSERSBY, PASSERSBY_IN_RANGE } from "../content/activity-spots";
import type { MetroStationDef } from "../content/metro";
import type { ActorDef, StaticProp } from "../content/builders";
import { type IdAllocator, actorEntity, deviceEntity, propEntity } from "./factory";
import { type ChunkHeld, tilesLeftCheck } from "../content/lublin/tile-slot";
import { TileEntityIds, contentSlotOf } from "./tile-entity-ids";
import { type ConditionalPlace, KeyIndex, KeyedPlace, type Template } from "./stream-keys";
import { metroPieces } from "./metro-pieces";

export { ROOM_ID_BASE, ROOM_IDS_PER_CHUNK, STREET_ID_BASE, STREET_IDS_PER_CHUNK } from "./tile-entity-ids";
export type { ConditionalPlace, Template } from "./stream-keys";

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

/** The list a chunk's devices and metro pieces go into, by chunk; none for a chunk not in the catalog. */
type ListOf = (chunk: string) => Template[] | undefined;

/** The keyed characters of the chunk at `order`, each with the next id of its content, their keys resolved. */
const actorTemplates = (chunk: ChunkDef, order: number, ids: TileEntityIds, keys: KeyIndex): Template[] => {
  const keyed = keys.ofChunkOf(chunk.id);
  return chunk.actors.flatMap((def, i) => {
    const id = ids.content(order, chunk.id);
    const t = id === null ? null : actorTemplate(id, chunk.id, def);
    const place = keyed[i];
    if (place) keys.resolveActor(place, t);
    return t ? [t] : [];
  });
};

/** What a chunk's templates are made of: its solids with their ids, its characters, its street and rooms, and `tail` (devices and metro pieces, their ids taken last). */
interface ChunkParts {
  readonly props: readonly StaticProp[];
  readonly propIds: readonly (EntityId | null)[];
  readonly actors: readonly Template[];
  readonly street: readonly StaticProp[];
  readonly rooms: readonly StaticProp[];
  readonly tail: () => readonly Template[];
}

/** A chunk's templates in the catalog's order: its solids, characters, street, rooms and tail. */
const chunkTemplates = (chunk: ChunkDef, order: number, ids: TileEntityIds, parts: ChunkParts): Template[] => {
  const list: Template[] = [];
  const add = (id: EntityId | null, t: (id: EntityId) => Template) => id !== null && list.push(t(id));
  parts.props.forEach((prop, i) => add(parts.propIds[i]!, (id) => ({ id, chunk: chunk.id, key: null, make: () => propEntity(id, prop, chunk.id) })));
  list.push(...parts.actors);
  parts.street.forEach((prop, i) =>
    add(ids.street(order, chunk.id, i), (id) => ({ id, chunk: chunk.id, key: null, make: () => propEntity(id, prop, chunk.id), ...(prop.parked ? { parked: prop.parked.place } : {}) })),
  );
  parts.rooms.forEach((prop, i) => add(ids.room(order, chunk.id, i), (id) => ({ id, chunk: chunk.id, key: null, make: () => propEntity(id, prop, chunk.id) })));
  list.push(...parts.tail());
  return list;
};

/** Devices (ADR-0029) in their list's order, into the lists of their chunks of the table, each with its keyed place. */
const addDevices = (keys: KeyIndex, devices: readonly DeviceDef[], take: () => EntityId | null, listOf: ListOf): void => {
  for (const def of devices) {
    const list = listOf(def.chunk);
    if (!list) continue;
    const id = take();
    const t: Template | null = id === null ? null : { id, chunk: def.chunk, key: def.key, make: () => deviceEntity(id, def) };
    if (t) list.push(t);
    const place = keys.ofChunkOf(def.chunk).find((p) => p.resolved === undefined && p.key === def.key);
    if (place) place.resolved = t;
  }
};

/** The pieces of the metro's entrances (ADR-0071) in the chunks `here` accepts, station by station. */
const addMetro = (metro: readonly MetroStationDef[], here: (chunk: string) => boolean, take: () => EntityId | null, listOf: ListOf): void => {
  for (const station of metro) {
    for (const entrance of station.entrances) {
      const list = listOf(entrance.chunk);
      if (!list || !here(entrance.chunk)) continue;
      for (const make of metroPieces(station.id, entrance)) {
        const id = take();
        if (id !== null) list.push({ id, chunk: entrance.chunk, key: null, make: () => make(id) });
      }
    }
  }
};

/** What a catalog counted of the tiles: each tile's chunks and count, the chunks' templates, the tiles' ids. */
interface Counted {
  readonly tiles: ReadonlyMap<number, { readonly orders: readonly number[]; counted: number }>;
  readonly content: Map<string, Template[]>;
  readonly ids: TileEntityIds;
  /** The id of the chunk at a place of the table. */
  readonly idOf: (order: number) => string;
}

/**
 * Forgets each tile a counted chunk of which is no longer `held` (every tile under other tables, ADR-0115 B3c8b3a): its
 * chunks' templates, its count and its ids' counter, so it is counted again from its first chunk. Its keyed places stay.
 */
const forgetTiles = ({ tiles, content, ids, idOf }: Counted, held: ChunkHeld | null): void => {
  for (const [slot, tile] of tiles) {
    const counted = tile.orders.slice(0, tile.counted).map(idOf);
    if (counted.length === 0 || (held && counted.every((id) => held(id)))) continue;
    for (const id of counted) content.delete(id);
    tile.counted = 0;
    ids.restart(slot);
  }
};

/**
 * What the streamed world is made of: each chunk's templates and the current contract's targets. A map
 * tile's chunk takes its ids from its tile (ADR-0115 point 3) and is counted only when first asked for
 * (ADR-0115 commit 8): when it streams in, or when a key or an id of it is looked up. Its tile's chunks
 * before it in the table are counted with it, as its ids follow theirs. The chunks off the tiles take theirs
 * from the allocator in the table's order (the ids of the reference world depend on it), so they are
 * counted at once. The keys of the whole content (`KeyIndex`) are known from the start, apart from it.
 *
 * Pattern: Lazy Load (Fowler, PoEAA) per tile, as Unreal's World Partition loads a cell when a streaming
 * source comes near. Counting a tile gives the same ids whenever and in whatever order it happens, as its ids hang on
 * nothing outside it. So a tile whose counted chunk lost its content (its tile, or a tile of its `CONTENT_REACH` row,
 * left: `tilesLeftCheck`) is forgotten whole, its templates and its count, and counted again from its first chunk when
 * next asked for: the same ids over the same content, and the content that came back (ADR-0115 B3c8b3a). Its keyed
 * places stay resolved: a sleeper's template (id, key, condition) holds nothing of the tile's content, so a save, the
 * cap on corpses and the last threat find a sleeper's id without counting its chunk.
 */
export class StreamCatalog {
  /** The templates of each chunk counted so far. */
  private readonly content = new Map<string, Template[]>();
  /** The chunks off the tiles whose ids are taken and templates not made yet: the ids of their props, their characters, their devices and metro pieces. */
  private readonly deferred = new Map<string, { readonly order: number; readonly propIds: readonly (EntityId | null)[]; readonly actors: readonly Template[]; readonly tail: Template[] }>();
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
  /** Forgets the tiles a counted chunk of which lost its content, before each use (ADR-0115 B3c8b3a). */
  private readonly check = tilesLeftCheck((held) => forgetTiles({ tiles: this.tiles, content: this.content, ids: this.ids, idOf: (o) => this.chunks[o]!.id }, held));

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
    // Off the tiles, their ids taken at once in the table's order: each chunk's own content, then devices (ADR-0029)
    // after every chunk's, so the ids above stay what they were, then metro entrances (ADR-0071), from the allocator.
    // A chunk whose number of props is baked (`ChunkDef.propCount`: W-3, Trasa Podziemna) is counted only when first
    // asked for (ADR-0115 B3c6d1b), so the catalog reads nothing of W-3's props, which stand on the quay's terrain.
    chunks.forEach((_, order) => {
      if (!ids.tiled(order)) this.countOffTile(order);
    });
    // A chunk off the tiles takes its devices and metro pieces into its templates, or into those it waits for.
    const listOf: ListOf = (c) => this.content.get(c) ?? this.deferred.get(c)?.tail;
    addDevices(this.keys, devices.filter((d) => !tiled.has(d.chunk)), () => allocator.take(), listOf);
    addMetro(metro, (c) => !tiled.has(c), () => allocator.take(), listOf);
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
    this.check();
    const order = this.orderOf.get(chunkId);
    const slot = order === undefined ? undefined : this.chunks[order]?.tile;
    const tile = slot === undefined ? undefined : this.tiles.get(slot);
    if (!tile || order === undefined) return;
    const upTo = tile.orders.indexOf(order);
    // Counted only once its count is done: a chunk whose read failed is counted again when next asked for (k1498).
    for (; tile.counted <= upTo; tile.counted++) this.count(tile.orders[tile.counted]!);
  }

  /** Counts every chunk of a tile (the tile of an id looked up). */
  private countTile(slot: number): void {
    const last = this.tiles.get(slot)?.orders.at(-1);
    if (last !== undefined) this.countTo(this.chunks[last]!.id);
  }

  /**
   * The templates of the chunk at `order`: its solids, characters, street and rooms; a tile's chunk then its devices and
   * metro pieces. Its lists are read whole before any id is taken or anything kept, so a read that fails (a chunk whose
   * tile is not in, ADR-0115 B3c6d1b) takes no id and keeps nothing: asked again, it counts as the first time (k1498).
   */
  private count(order: number): void {
    const chunk = this.chunks[order]!;
    const [props, street, rooms] = [chunk.props, chunk.street ?? [], chunk.rooms ?? []];
    void [props.length, street.length, rooms.length];
    const propIds = props.map(() => this.ids.content(order, chunk.id));
    const actors = actorTemplates(chunk, order, this.ids, this.keys);
    this.content.set(chunk.id, chunkTemplates(chunk, order, this.ids, { props, propIds, actors, street, rooms, tail: () => (this.ids.tiled(order) ? this.tileTail(order) : []) }));
  }

  /**
   * A chunk off the tiles: counted at once, or with its number of props baked (`ChunkDef.propCount`) its ids taken at
   * once in the same order (its props', then its characters', from the allocator) and its templates made when it is
   * first asked for (`built`), so its props are not read before then.
   */
  private countOffTile(order: number): void {
    const chunk = this.chunks[order]!;
    if (chunk.propCount === undefined) return this.count(order);
    const propIds = Array.from({ length: chunk.propCount }, () => this.ids.content(order, chunk.id));
    this.deferred.set(chunk.id, { order, propIds, actors: actorTemplates(chunk, order, this.ids, this.keys), tail: [] });
  }

  /** The templates of a chunk counted off the tiles with its count baked, made now; a read that fails keeps nothing (k1498). */
  private built(chunkId: string): void {
    const d = this.deferred.get(chunkId);
    if (!d) return;
    const chunk = this.chunks[d.order]!;
    const [props, street, rooms] = [chunk.props, chunk.street ?? [], chunk.rooms ?? []];
    if (props.length !== d.propIds.length) throw new Error(`chunk ${chunk.id}: ${props.length} props, ${d.propIds.length} baked (\`pnpm map:bake\`)`);
    void [street.length, rooms.length];
    this.content.set(chunk.id, chunkTemplates(chunk, d.order, this.ids, { props, propIds: d.propIds, actors: d.actors, street, rooms, tail: () => d.tail }));
    this.deferred.delete(chunk.id);
  }

  /** A tile's chunk's devices and metro pieces, after its own content, from its tile's range too. */
  private tileTail(order: number): Template[] {
    const chunk = this.chunks[order]!;
    const tail: Template[] = [];
    // Counted again (B3c8b3a): its devices' places take the templates counted now, as the first time.
    for (const p of this.keys.ofChunkOf(chunk.id).slice(chunk.actors.length)) p.resolved = undefined;
    addDevices(this.keys, this.devices.filter((d) => d.chunk === chunk.id), () => this.ids.content(order, chunk.id), () => tail);
    addMetro(this.metro, (c) => c === chunk.id, () => this.ids.content(order, chunk.id), () => tail);
    return tail;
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
    // An actor's id known (a sleeper's too, its tile out or forgotten, B3c8b3a): no count.
    const known = this.keys.keyOf(id);
    if (known !== undefined) return known;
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
    this.check();
    if (!this.content.has(chunkId)) {
      this.built(chunkId);
      this.countTo(chunkId);
    }
    return this.content.get(chunkId) ?? [];
  }
}
