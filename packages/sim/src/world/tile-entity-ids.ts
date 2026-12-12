import { type EntityId, TILE_CONTENT_SPAN, TILE_ENTITY_BASE, TILE_ENTITY_SPAN, TILE_GRID_HALF, tileEntityId, tileOfSlot } from "@seki/core";
import type { ChunkDef } from "../content/world-map";
import { residentId } from "./crowd";
import type { IdAllocator } from "./factory";

/**
 * Ids of the street's solids of a chunk off the map's tiles (ADR-0050): the furniture and the parked
 * cars, from here up, `STREET_IDS_PER_CHUNK` per chunk in table order. Outside the allocator, so adding
 * them moved no id of the content; above the residents' (1 000 000 + 1 000 per chunk), below the
 * scenery's (5 000 000).
 */
export const STREET_ID_BASE = 2_000_000;
export const STREET_IDS_PER_CHUNK = 4_000;
/**
 * Ids of the rooms cut into the buildings of a chunk off the map's tiles (ADR-0063, the capsule room):
 * `ROOM_IDS_PER_CHUNK` per chunk in table order from here, outside the allocator like the street's,
 * between the vehicles' (3 000 000) and the scenery's (5 000 000).
 */
export const ROOM_ID_BASE = 4_000_000;
export const ROOM_IDS_PER_CHUNK = 1_000;

/** Ids per chunk of a tile for its residents and passers-by, from the tile's `TILE_CONTENT_SPAN` on, its chunks in the table's order. */
export const TILE_CROWD_PER_CHUNK = 100;
/** Of them, the residents' (ADR-0041; the densest crowd has 32 a chunk); the passers-by's (ADR-0040, 3 at most) after. */
export const TILE_RESIDENTS_PER_CHUNK = 96;

/** The slot of the tile whose content's id this is (`tileEntityId` backwards), or null for any other id. */
export const contentSlotOf = (id: EntityId): number | null => {
  const at = id - TILE_ENTITY_BASE;
  if (!Number.isInteger(at) || at < 0 || at % TILE_ENTITY_SPAN >= TILE_CONTENT_SPAN) return null;
  const slot = Math.floor(at / TILE_ENTITY_SPAN);
  return slot < (2 * TILE_GRID_HALF) ** 2 ? slot : null;
};

/** An overflow is told once a tile, on the console (as the scenery's, ADR-0115 commit 6). */
const report = (message: string): void => (globalThis as { console?: { error(m: string): void } }).console?.error(message);

/** A chunk filed in a map tile: its tile's slot and its place among the tile's chunks in the table's order. */
interface Filed {
  readonly slot: number;
  readonly place: number;
}

/**
 * Where the entities of a table's chunks take their ids (ADR-0115 point 3). Pattern: Hi/Lo id allocation
 * (Fowler, PoEAA), the "hi" from the tile's column and row (`tileSlot`) and the "lo" counted over the
 * tile's chunks in the table's order, so a tile's ids hang on nothing outside it: adding a tile, or
 * content to another, moves none of them.
 *
 * A chunk with a `tile` (the map's, `ChunkDef.tile`) takes its content's ids one after another from its
 * tile's content range (`content`, `street` and `room` alike, in the order they are asked), and its
 * residents and passers-by from its own block of the crowd's range. A chunk without one (a test floor,
 * a world of its own) keeps the schemes from before the tiles: the allocator for its content, the
 * street's and the rooms' ranges by its place in the table, the crowd's by it too.
 *
 * Past a tile's content range nothing more of the tile comes in: the first entity cut and every one
 * asked after it in the tile, the same every time, told once a tile. A neighbour's ids never move.
 */
export class TileEntityIds {
  private readonly filed: (Filed | null)[];
  /** Each tile's next local id of its content. */
  private readonly next = new Map<number, number>();
  private readonly told = new Set<string>();

  constructor(
    private readonly ids: IdAllocator,
    chunks: readonly ChunkDef[],
  ) {
    const count = new Map<number, number>();
    this.filed = chunks.map((c) => {
      if (c.tile === undefined) return null;
      const place = count.get(c.tile) ?? 0;
      count.set(c.tile, place + 1);
      return { slot: c.tile, place };
    });
  }

  /** Whether the chunk at `order` takes its ids from its map tile. */
  tiled(order: number): boolean {
    return this.filed[order] != null;
  }

  /** The next id of the content of the chunk at `order`; null past its tile's content range (it stays out). */
  content(order: number, chunk: string): EntityId | null {
    const f = this.filed[order];
    if (!f) return this.ids.take();
    const local = this.next.get(f.slot) ?? 0;
    this.next.set(f.slot, local + 1);
    if (local < TILE_CONTENT_SPAN) return tileEntityId(f.slot, local);
    this.overflow(f.slot, "content", `${TILE_CONTENT_SPAN} entities of its content; from chunk ${chunk}'s on, the rest stay out`);
    return null;
  }

  /** Counts the tile's content's ids from its first again (a tile forgotten, counted again: ADR-0115 B3c8b3a). */
  restart(slot: number): void {
    this.next.delete(slot);
  }

  /** The id of the `i`-th solid of the street of the chunk at `order` (asked in order). */
  street(order: number, chunk: string, i: number): EntityId | null {
    if (this.tiled(order)) return this.content(order, chunk);
    return i < STREET_IDS_PER_CHUNK ? STREET_ID_BASE + order * STREET_IDS_PER_CHUNK + i : null;
  }

  /** The id of the `i`-th solid of the rooms of the chunk at `order` (asked in order). */
  room(order: number, chunk: string, i: number): EntityId | null {
    if (this.tiled(order)) return this.content(order, chunk);
    return i < ROOM_IDS_PER_CHUNK ? ROOM_ID_BASE + order * ROOM_IDS_PER_CHUNK + i : null;
  }

  /** The id of resident `index` of the chunk at `order` (ADR-0041); null for one it has no room for. */
  resident(order: number, index: number): EntityId | null {
    const f = this.filed[order];
    if (!f) return residentId(order, index);
    return index < TILE_RESIDENTS_PER_CHUNK ? this.crowd(f, index) : null;
  }

  /** The id of passer-by `index` of the chunk at `order` filed in a tile (ADR-0040); null off the tiles or with no room for it. */
  passerby(order: number, index: number): EntityId | null {
    const f = this.filed[order];
    return f && index < TILE_CROWD_PER_CHUNK - TILE_RESIDENTS_PER_CHUNK ? this.crowd(f, TILE_RESIDENTS_PER_CHUNK + index) : null;
  }

  /** The `k`-th id of a filed chunk's block of its tile's crowd range; null for a chunk past the range's last block. */
  private crowd(f: Filed, k: number): EntityId | null {
    const local = TILE_CONTENT_SPAN + f.place * TILE_CROWD_PER_CHUNK + k;
    if (local < TILE_ENTITY_SPAN) return tileEntityId(f.slot, local);
    this.overflow(f.slot, "crowd", `${(TILE_ENTITY_SPAN - TILE_CONTENT_SPAN) / TILE_CROWD_PER_CHUNK} chunks' crowds; the chunks from its ${f.place + 1}-th on have none`);
    return null;
  }

  private overflow(slot: number, what: string, message: string): void {
    const key = `${slot}|${what}`;
    if (this.told.has(key)) return;
    this.told.add(key);
    const t = tileOfSlot(slot);
    report(`entities: map tile ${t.col}_${t.row} holds ${message} (ADR-0115)`);
  }
}
