import type { ChunkDef, SceneryCatalog, SceneryTier } from "@seki/sim";

/** What the table's ring is read from: the chunks the map city holds per ring (`HeldScenery`). */
export interface HeldRings {
  readonly catalog: SceneryCatalog;
  readonly version: number;
  chunks(tier: SceneryTier): readonly string[];
}

/**
 * The chunks of the game's table (`WORLD_CHUNKS`) in a ring of the scenery the map city holds (ADR-0115 C2), for the
 * parts drawn per chunk of the table (the street signage, the far city's stand-ins): the catalog's chunks held, and a
 * chunk off the map's tiles (W-3's hall, the underground route: not in the catalog) with the catalog's chunk under its
 * centre. Gives the ids in the table's order once the chunks held changed, null while they did not.
 * Pattern: World Partition's streaming round a source (Unreal), the renderer's rings read where they are kept.
 */
export const heldTable = (table: readonly ChunkDef[], held: HeldRings, tier: SceneryTier): (() => readonly string[] | null) => {
  let seen = -1;
  /** A chunk of the table to the catalog's chunk it goes with: itself, or the first under its centre. */
  let under: ReadonlyMap<string, string> | null = null;
  const mapped = (): ReadonlyMap<string, string> => {
    if (under) return under;
    const catalog = held.catalog.chunks();
    const ids = new Set(catalog.map((c) => c.id));
    const m = new Map<string, string>();
    for (const c of table) {
      if (ids.has(c.id)) m.set(c.id, c.id);
      else {
        const x = (c.bounds.minX + c.bounds.maxX) / 2;
        const z = (c.bounds.minZ + c.bounds.maxZ) / 2;
        const at = catalog.find((k) => x >= k.bounds.minX && x <= k.bounds.maxX && z >= k.bounds.minZ && z <= k.bounds.maxZ);
        if (at) m.set(c.id, at.id);
      }
    }
    return (under = m);
  };
  return () => {
    if (held.version === seen) return null;
    seen = held.version;
    const ring = new Set(held.chunks(tier));
    const m = mapped();
    return table.filter((c) => ring.has(m.get(c.id) ?? "")).map((c) => c.id);
  };
};
