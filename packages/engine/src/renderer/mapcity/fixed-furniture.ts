import type { EntityId, StreetPropItem, Vec3 } from "@seki/core";
import { SCENERY_ID_BASE, WORLD_SCENERY } from "@seki/sim";
import { cellKey } from "./map-index";
import { PROP_BLOCK } from "./prop-shapes";

/**
 * Which furniture block a map barrier (ADR-0077) joins must not depend on what else the port
 * holds at the moment (ADR-0115, #1349): with the scenery in rings it comes in by chunks, in the
 * order the player travels. The answer is fixed for the whole city instead, as it was when the
 * scenery came whole and in its order: a block holds furniture for a view when a view before it
 * in the city's table put a piece other than a barrier there. A lookup table computed once from
 * the catalog, the way a baked navigation or light index is (no runtime state).
 */
export interface FixedFurniture {
  /** Does block `key` hold furniture before view `id` with `items`? Null when the view is not the table's (then the blocks held decide). */
  before(key: string, id: EntityId, items: readonly StreetPropItem[]): boolean | null;
}

interface FurnitureView {
  readonly id: EntityId;
  readonly items: readonly StreetPropItem[];
  readonly at: Vec3;
}

/** The table of views in their order: for each block, the first view that furnishes it. */
export const fixedFurniture = (views: () => Iterable<FurnitureView>): FixedFurniture => {
  let first: Map<string, EntityId> | null = null;
  let itemsOf: Map<EntityId, readonly StreetPropItem[]> | null = null;
  const index = (): [Map<string, EntityId>, Map<EntityId, readonly StreetPropItem[]>] => {
    if (!first || !itemsOf) {
      first = new Map();
      itemsOf = new Map();
      for (const v of views()) {
        itemsOf.set(v.id, v.items);
        for (const i of v.items) {
          if (i.prop === "barrier") continue;
          const k = cellKey(i.x + v.at.x, i.z + v.at.z, PROP_BLOCK);
          if (!first.has(k)) first.set(k, v.id);
        }
      }
    }
    return [first, itemsOf];
  };
  return {
    before(key, id, items) {
      const [blocks, views] = index();
      // Only the very view of the table: another scene's or a test's view with the same id keeps the blocks held.
      if (views.get(id) !== items) return null;
      return (blocks.get(key) ?? Infinity) < id;
    },
  };
};

const WORLD_TABLE = fixedFurniture(function* () {
  for (const [i, s] of WORLD_SCENERY.entries()) if (s.view.kind === "street-props") yield { id: SCENERY_ID_BASE + i, items: s.view.items, at: s.at };
});

/**
 * The city's scenery (`WORLD_SCENERY` under the ids `RenderSync` gives it), indexed on the first
 * barrier of a scenery view. A view under the scenery's ids (an entity's, a test's) is never the
 * table's: it does not make the whole city's scenery be read (1.3 s on first use).
 */
export const WORLD_FURNITURE: FixedFurniture = {
  before: (key, id, items) => (id < SCENERY_ID_BASE ? null : WORLD_TABLE.before(key, id, items)),
};
