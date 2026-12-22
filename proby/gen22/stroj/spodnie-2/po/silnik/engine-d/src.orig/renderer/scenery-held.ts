import { type EntityId, TILE_VIEW_BASE, TILE_VIEW_SPAN } from "@seki/core";
import { SCENERY_TIERS, type SceneryCatalog, type SceneryTier, WORLD_SCENERY_CATALOG } from "@seki/sim";
import { tilesLeftCheck } from "@seki/sim/lublin";

/** Where a view of the scenery's catalog lies: its chunk, its ring and its place among the chunk's views of that ring. */
export interface SceneryPlace {
  readonly chunk: string;
  readonly tier: SceneryTier;
  readonly i: number;
}

/** A slot's ids: from `first`, `n` of them, one after another (a tile's local numbers, ADR-0115 point 3). */
interface Range {
  readonly first: EntityId;
  readonly n: number;
  readonly chunk: string;
  readonly tier: SceneryTier;
}

/**
 * Finds a view of the catalog by its id (ADR-0115 C1): the tile from the id (`TILE_VIEW_BASE + slot × TILE_VIEW_SPAN +
 * local`), then the tile's chunks in the table's order, each one's slots' ranges of ids, up to the view's. It asks the
 * catalog only for the chunks of the view's tile before it, which the catalog counted with it (ADR-0115 A2), so the rest
 * of the city is not read. An id off the tiles (an entity's, a list's) lies nowhere: null. The ranges found of a tile
 * go once a chunk they were counted over is no longer held (ADR-0115 B3c8c: its tile, or a tile its content reads, left),
 * and are counted afresh over the content back: a tile back with other content has other ranges.
 */
export interface SceneryIndex {
  readonly catalog: SceneryCatalog;
  locate(id: EntityId): SceneryPlace | null;
}

export const sceneryIndex = (catalog: SceneryCatalog): SceneryIndex => {
  let tiles: Map<number, string[]> | null = null;
  /** Per tile, the ranges found so far and how many of its chunks they cover. */
  const found = new Map<number, { readonly ranges: Range[]; walked: number }>();
  const chunksOf = (tile: number): readonly string[] => {
    tiles ??= catalog.chunks().reduce((m, c) => (c.tile === undefined ? m : m.set(c.tile, [...(m.get(c.tile) ?? []), c.id])), new Map<number, string[]>());
    return tiles.get(tile) ?? [];
  };
  const left = tilesLeftCheck((kept) => {
    for (const [tile, f] of found) if (!kept || chunksOf(tile).slice(0, f.walked).some((c) => !kept(c))) found.delete(tile);
  });
  const inRange = (ranges: readonly Range[], id: EntityId): SceneryPlace | null => {
    const r = ranges.find((r) => id >= r.first && id < r.first + r.n);
    return r ? { chunk: r.chunk, tier: r.tier, i: id - r.first } : null;
  };
  return {
    catalog,
    locate(id) {
      if (id < TILE_VIEW_BASE) return null;
      left();
      const tile = Math.floor((id - TILE_VIEW_BASE) / TILE_VIEW_SPAN);
      const f = found.get(tile) ?? { ranges: [], walked: 0 };
      found.set(tile, f);
      const known = inRange(f.ranges, id);
      if (known) return known;
      const order = chunksOf(tile);
      // On through the tile's chunks till a slot holds the id: those before the view's are counted with it.
      while (f.walked < order.length) {
        const chunk = order[f.walked++]!;
        for (const tier of SCENERY_TIERS) {
          const n = catalog.itemsOf(chunk, tier).length;
          if (n > 0) f.ranges.push({ first: catalog.viewId(chunk, tier, 0), n, chunk, tier });
        }
        const hit = inRange(f.ranges, id);
        if (hit) return hit;
      }
      return null;
    },
  };
};

/** The game's scenery found by id (`WORLD_SCENERY_CATALOG`). */
export const GAME_SCENERY: SceneryIndex = sceneryIndex(WORLD_SCENERY_CATALOG);

/**
 * The chunks of the catalog whose views the renderer holds, per ring (ADR-0115 C1): the views come and go by id on the
 * `RenderPort` as `RenderSync` streams the rings round the player (ADR-0115 point 2), and a chunk × ring is held while
 * any of its views is. The parts that plan from the city the renderer holds (the drones' and the patrols' lanes) read
 * the chunks from here, not the whole city. `version` moves whenever a chunk × ring comes in or goes out.
 */
export class HeldScenery {
  private readonly count = new Map<string, number>();
  private readonly slotOf = new Map<EntityId, string>();
  private changes = 0;

  constructor(private readonly index: SceneryIndex = GAME_SCENERY) {}

  get catalog(): SceneryCatalog {
    return this.index.catalog;
  }

  /** Moves whenever a chunk × ring comes in or goes out. */
  get version(): number {
    return this.changes;
  }

  spawn(id: EntityId): void {
    if (this.slotOf.has(id)) return;
    const at = this.index.locate(id);
    if (!at) return;
    const key = `${at.chunk}|${at.tier}`;
    this.slotOf.set(id, key);
    const n = (this.count.get(key) ?? 0) + 1;
    this.count.set(key, n);
    if (n === 1) this.changes++;
  }

  /** The views held, by id. */
  ids(): EntityId[] {
    return [...this.slotOf.keys()];
  }

  /** Lets go of a view; false when it was not held. */
  despawn(id: EntityId): boolean {
    const key = this.slotOf.get(id);
    if (key === undefined) return false;
    this.slotOf.delete(id);
    const n = (this.count.get(key) ?? 1) - 1;
    if (n > 0) this.count.set(key, n);
    else {
      this.count.delete(key);
      this.changes++;
    }
    return true;
  }

  /** The chunks with views of a ring held, in the table's order. */
  chunks(tier: SceneryTier): string[] {
    return this.catalog
      .chunks()
      .filter((c) => this.count.has(`${c.id}|${tier}`))
      .map((c) => c.id);
  }
}
