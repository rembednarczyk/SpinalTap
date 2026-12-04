import type { EntityId } from "@seki/core";
import type { Rect } from "../content/builders";
import type { SceneryItem } from "../content/lublin/city";

/** Ids of the scenery's views (ADR-0045): far above the entities' and the crowd's. */
export const SCENERY_ID_BASE = 5_000_000;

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

/** A chunk of the scenery: its id and the bounds its rings are measured to. */
export interface SceneryChunk {
  readonly id: string;
  readonly bounds: Rect;
}

/**
 * The scenery by chunk and ring (ADR-0115 point 2), which `RenderSync` streams round the player:
 * the chunks in the table's order, each chunk's views of a ring in their order, and each view's id.
 * Pattern: a catalog of content by key, as Unity's Addressables, read lazily per chunk (Lazy Load,
 * PoEAA). Until the views' ids come from the tiles (ADR-0115 commit 6) a view's id is its place in
 * the whole list (`SCENERY_ID_BASE + i`), so this catalog reads the whole list on first use.
 */
export interface SceneryCatalog {
  /** The chunks with scenery, in the table's order. */
  chunks(): readonly SceneryChunk[];
  /** A chunk's views of a ring, in their order. */
  itemsOf(chunk: string, tier: SceneryTier): readonly SceneryItem[];
  /** The id of the `i`-th view of `itemsOf(chunk, tier)`. */
  viewId(chunk: string, tier: SceneryTier, i: number): EntityId;
}

/** Everywhere: the one chunk of a list handed in whole (tests), in both rings wherever the player is. */
const EVERYWHERE: Rect = { minX: -Infinity, maxX: Infinity, minZ: -Infinity, maxZ: Infinity };

/**
 * The catalog over a list of views and the chunks they name, ids by their place in the list; with
 * no chunks, the whole list is one chunk always in the rings (a test's list, ADR-0115 point 2).
 * A view naming a chunk that is not in `chunks` is an error.
 */
export const sceneryCatalog = (items: readonly SceneryItem[], chunks?: () => readonly SceneryChunk[]): SceneryCatalog => {
  let built: { readonly chunks: readonly SceneryChunk[]; readonly by: ReadonlyMap<string, { readonly items: SceneryItem[]; readonly ids: number[] }> } | null = null;
  const build = () => {
    if (built) return built;
    const list = chunks?.() ?? [{ id: "", bounds: EVERYWHERE }];
    const by = new Map(list.flatMap((c) => SCENERY_TIERS.map((t) => [`${c.id}|${t}`, { items: [] as SceneryItem[], ids: [] as number[] }] as const)));
    items.forEach((s, i) => {
      const slot = by.get(`${chunks ? s.chunk : ""}|${tierOf(s)}`);
      if (!slot) throw new Error(`scenery: view ${i} names chunk ${s.chunk}, which the catalog's chunks lack`);
      slot.items.push(s);
      slot.ids.push(SCENERY_ID_BASE + i);
    });
    return (built = { chunks: list, by });
  };
  const slot = (chunk: string, tier: SceneryTier) => build().by.get(`${chunk}|${tier}`);
  return {
    chunks: () => build().chunks,
    itemsOf: (chunk, tier) => slot(chunk, tier)?.items ?? [],
    viewId: (chunk, tier, i) => slot(chunk, tier)!.ids[i]!,
  };
};
