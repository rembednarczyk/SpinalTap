import { type EntityId, TILE_ENTITY_BASE, TILE_VIEW_BASE, TILE_VIEW_SPAN, tileOfSlot, tileViewId } from "@seki/core";
import type { Rect } from "../content/builders";
import type { SceneryItem } from "../content/lublin/city";

/** Ids of the scenery's views off the map's tiles (ADR-0045): above the entities' and the crowd's off the tiles, below the tiles' entities'. */
export const SCENERY_ID_BASE = 5_000_000;

/**
 * Whether an id is a view of the scenery's (ADR-0115 point 3): one off the tiles (from `SCENERY_ID_BASE`,
 * below the tiles' entities at `TILE_ENTITY_BASE`) or a tile's (from `TILE_VIEW_BASE`). An entity's id lies
 * in neither: those off the tiles below `SCENERY_ID_BASE`, the tiles' between the two ranges.
 */
export const isSceneryViewId = (id: EntityId): boolean => (id >= SCENERY_ID_BASE && id < TILE_ENTITY_BASE) || id >= TILE_VIEW_BASE;

/**
 * The scenery's ring a view streams in (ADR-0115 point 1): the far one for what is drawn far
 * (buildings, terrain, ground, markings, the game's buildings), the near one for the furniture and
 * barriers (`street-props`) and the cars (`vehicle`), which are drawn to 650 m at most.
 */
export type SceneryTier = "far" | "near";

/** The tiers in the order a chunk's views come in: the far ring's before the near one's. */
export const SCENERY_TIERS: readonly SceneryTier[] = ["far", "near"];

/** The ring a view of the scenery streams in. */
export const tierOf = (s: SceneryItem): SceneryTier => (s.view.kind === "street-props" || s.view.kind === "vehicle" ? "near" : "far");

/** A chunk of the scenery: its id, the bounds its rings are measured to, and the slot of its map tile (none: a chunk off the tiles). */
export interface SceneryChunk {
  readonly id: string;
  readonly bounds: Rect;
  /** `tileSlot` of the map tile the chunk is filed in (ADR-0115 point 3); its views take the tile's ids. */
  readonly tile?: number;
}

/**
 * The scenery by chunk and ring (ADR-0115 point 2), which `RenderSync` streams round the player:
 * the chunks in the table's order, each chunk's views of a ring in their order, and each view's id.
 * Pattern: a catalog of content by key, as Unity's Addressables, read lazily per chunk (Lazy Load,
 * PoEAA). A view's id comes from its chunk's map tile (ADR-0115 commit 6), so it no longer hangs on
 * its place in the whole list; the game's catalog still reads its one list whole on first use.
 */
export interface SceneryCatalog {
  /** The chunks with scenery, in the table's order. */
  chunks(): readonly SceneryChunk[];
  /** A chunk's views of a ring, in their order. */
  itemsOf(chunk: string, tier: SceneryTier): readonly SceneryItem[];
  /** The id of the `i`-th view of `itemsOf(chunk, tier)`. */
  viewId(chunk: string, tier: SceneryTier, i: number): EntityId;
}

/** A catalog over a list of views. */
export interface ListedSceneryCatalog extends SceneryCatalog {
  /** The id of the list's `i`-th view; null for one past its tile's span, which never comes in. */
  idOf(i: number): EntityId | null;
}

/** Everywhere: the one chunk of a list handed in whole (tests), in both rings wherever the player is. */
const EVERYWHERE: Rect = { minX: -Infinity, maxX: Infinity, minZ: -Infinity, maxZ: Infinity };

interface Slot {
  readonly items: SceneryItem[];
  readonly ids: number[];
  /** The views' places in the list. */
  readonly at: number[];
}

/** A tile's overflow is told once, on the console (no port for it: the scenery is presentation). */
const report = (message: string): void => (globalThis as { console?: { error(m: string): void } }).console?.error(message);

/**
 * Gives a tile's chunk's views of a ring their ids from the tile's local number `from` on, and
 * keeps only those within the tile's span (told once a tile, at the first view cut: the slots
 * after it in the tile start past the span). Returns the local number after the slot's views.
 */
const numberSlot = (tile: number, from: number, chunk: string, tier: SceneryTier, s: { readonly items: SceneryItem[]; readonly ids: number[] }): number => {
  const n = s.items.length;
  const kept = Math.max(0, Math.min(n, TILE_VIEW_SPAN - from));
  if (kept < n && from <= TILE_VIEW_SPAN) {
    const t = tileOfSlot(tile);
    report(`scenery: map tile ${t.col}_${t.row} holds ${TILE_VIEW_SPAN} views; from view ${kept} of chunk ${chunk} (${tier}) on, the rest stay out (ADR-0115)`);
  }
  s.items.length = kept;
  s.ids.length = 0;
  for (let i = 0; i < kept; i++) s.ids.push(tileViewId(tile, from + i)!);
  return from + n;
};

/**
 * The ids of the views of the chunks filed in map tiles (ADR-0115 point 3, Hi/Lo with the "hi" from
 * the tile): `TILE_VIEW_BASE + slot × TILE_VIEW_SPAN + local`, the local number running over the
 * tile's chunks in the table's order, in each the far ring's views before the near one's, each in the
 * list's order. A view past the tile's span stays out, the same ones every time, told once; it never
 * moves a neighbour's ids.
 */
const tileIds = (chunks: readonly SceneryChunk[], slot: (chunk: string, tier: SceneryTier) => Slot): void => {
  const local = new Map<number, number>();
  for (const c of chunks) {
    if (c.tile === undefined) continue;
    for (const tier of SCENERY_TIERS) {
      const s = slot(c.id, tier);
      local.set(c.tile, numberSlot(c.tile, local.get(c.tile) ?? 0, c.id, tier, s));
      s.at.length = s.items.length;
    }
  }
};

/**
 * The catalog over a list of views and the chunks they name; with no chunks, the whole list is one
 * chunk always in the rings (a test's list, ADR-0115 point 2). A chunk with a tile gives its views
 * the tile's ids, one without keeps the list's (`SCENERY_ID_BASE + i`). A view naming a chunk that is
 * not in `chunks` is an error.
 */
export const sceneryCatalog = (items: readonly SceneryItem[], chunks?: () => readonly SceneryChunk[]): ListedSceneryCatalog => {
  let built: { readonly chunks: readonly SceneryChunk[]; readonly by: ReadonlyMap<string, Slot>; readonly ids: readonly (EntityId | null)[] } | null = null;
  const build = () => {
    if (built) return built;
    const list = chunks?.() ?? [{ id: "", bounds: EVERYWHERE }];
    const by = new Map(list.flatMap((c) => SCENERY_TIERS.map((t) => [`${c.id}|${t}`, { items: [] as SceneryItem[], ids: [] as number[], at: [] as number[] }] as const)));
    items.forEach((s, i) => {
      const slot = by.get(`${chunks ? s.chunk : ""}|${tierOf(s)}`);
      if (!slot) throw new Error(`scenery: view ${i} names chunk ${s.chunk}, which the catalog's chunks lack`);
      slot.items.push(s);
      slot.ids.push(SCENERY_ID_BASE + i);
      slot.at.push(i);
    });
    tileIds(list, (chunk, tier) => by.get(`${chunk}|${tier}`)!);
    const ids: (EntityId | null)[] = items.map(() => null);
    for (const s of by.values()) s.at.forEach((i, k) => (ids[i] = s.ids[k]!));
    return (built = { chunks: list, by, ids });
  };
  const slot = (chunk: string, tier: SceneryTier) => build().by.get(`${chunk}|${tier}`);
  return {
    chunks: () => build().chunks,
    itemsOf: (chunk, tier) => slot(chunk, tier)?.items ?? [],
    viewId: (chunk, tier, i) => slot(chunk, tier)!.ids[i]!,
    idOf: (i) => build().ids[i] ?? null,
  };
};

/** A chunk of the catalog per chunk: its tile and its place among the tile's chunks, in the table's order. */
interface Filed {
  readonly tile: number;
  readonly at: number;
}

/** How far a tile's chunks are counted: the next chunk to count and the tile's next local number. */
interface Counted {
  next: number;
  local: number;
}

/**
 * The catalog over views made per chunk (ADR-0115 A2): a chunk's views (`viewsOf`, in the list's
 * order, each naming the chunk) are read at the first question about the chunk, with those of the
 * chunks before it in its map tile, as a tile's local numbers run over its chunks in the table's order
 * (commit 6). The rest of the city is not read. Whatever order the chunks are asked in, the views and
 * ids are those of `sceneryCatalog` over the list the chunks' views make. Every chunk must lie in a
 * tile: one off the tiles numbers its views by their place in the whole list.
 * Pattern: Lazy Load (PoEAA) per cell, as World Partition reads a cell when a source comes near
 * (Unreal); a counted tile stays, as the stream catalog's chunks do (ADR-0115 commit 8 A).
 */
export const chunkedSceneryCatalog = (chunks: () => readonly SceneryChunk[], viewsOf: (chunk: string) => readonly SceneryItem[]): SceneryCatalog => {
  let table: { readonly list: readonly SceneryChunk[]; readonly by: ReadonlyMap<string, Filed>; readonly tiles: ReadonlyMap<number, string[]> } | null = null;
  const index = () => {
    if (table) return table;
    const list = chunks();
    const by = new Map<string, Filed>();
    const tiles = new Map<number, string[]>();
    for (const c of list) {
      if (c.tile === undefined) throw new Error(`scenery: chunk ${c.id} lies off the map's tiles; its views take their ids from the whole list (sceneryCatalog)`);
      const inTile = tiles.get(c.tile) ?? [];
      by.set(c.id, { tile: c.tile, at: inTile.length });
      tiles.set(c.tile, [...inTile, c.id]);
    }
    return (table = { list, by, tiles });
  };
  const slots = new Map<string, { readonly items: SceneryItem[]; readonly ids: number[] }>();
  const counted = new Map<number, Counted>();
  /** Counts the chunks of a tile up to `at`: each one's views by ring, numbered on from the one before. */
  const count = (tile: number, at: number) => {
    const done = counted.get(tile) ?? { next: 0, local: 0 };
    counted.set(tile, done);
    const order = index().tiles.get(tile)!;
    while (done.next <= at) {
      const chunk = order[done.next]!;
      const views = viewsOf(chunk);
      const stray = views.find((v) => v.chunk !== chunk);
      if (stray) throw new Error(`scenery: a view of chunk ${chunk} names chunk ${stray.chunk}`);
      for (const tier of SCENERY_TIERS) {
        const s = { items: views.filter((v) => tierOf(v) === tier), ids: [] as number[] };
        done.local = numberSlot(tile, done.local, chunk, tier, s);
        slots.set(`${chunk}|${tier}`, s);
      }
      done.next++;
    }
  };
  const slot = (chunk: string, tier: SceneryTier) => {
    const f = index().by.get(chunk);
    if (!f) return undefined;
    if (!slots.has(`${chunk}|${tier}`)) count(f.tile, f.at);
    return slots.get(`${chunk}|${tier}`);
  };
  return {
    chunks: () => index().list,
    itemsOf: (chunk, tier) => slot(chunk, tier)?.items ?? [],
    viewId: (chunk, tier, i) => slot(chunk, tier)!.ids[i]!,
  };
};
