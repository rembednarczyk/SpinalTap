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
      const from = local.get(c.tile) ?? 0;
      local.set(c.tile, from + s.items.length);
      const kept = Math.max(0, Math.min(s.items.length, TILE_VIEW_SPAN - from));
      // Told at the first view cut, once a tile: the slots after it in the tile start past the span.
      if (kept < s.items.length && from <= TILE_VIEW_SPAN) {
        const t = tileOfSlot(c.tile);
        report(`scenery: map tile ${t.col}_${t.row} holds ${TILE_VIEW_SPAN} views; from view ${kept} of chunk ${c.id} (${tier}) on, the rest stay out (ADR-0115)`);
      }
      s.items.length = kept;
      s.at.length = kept;
      s.ids.length = 0;
      for (let i = 0; i < kept; i++) s.ids.push(tileViewId(c.tile, from + i)!);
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
