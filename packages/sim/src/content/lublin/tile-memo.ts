import { tilesLeftCheck } from "./tile-slot";

/** The chunks a kept value was made of: those whose content it read, its own CONTENT_REACH rows covering the rest. */
export type MadeOf = readonly { readonly id: string }[];

/**
 * A cache over the map tiles' content (ADR-0115 B3c8b): each value kept with the chunks it was made of, let go once one
 * of them is no longer held (`tilesLeftCheck`: its tile, or a tile its content reads, left), and every value under other
 * tables. For the caches by a cell of the plan, by a lot or by a chunk's id, whose values read one chunk or several; a
 * cache by a chunk's object is `perChunk`. A value is kept only once made (`set` after the computation), so one that
 * fails keeps nothing. Pattern: cache with its dependencies (a build system's depfile, as `CONTENT_REACH` is), each
 * entry invalidated when one of them goes.
 */
export class TileMemo<K, V> {
  private readonly entries = new Map<K, { readonly value: V; readonly madeOf: MadeOf }>();
  /**
   * The entry the last `get` found, and its key (G-1486): a car's body and wheels read the same cell of the paving's
   * lookup a hundred times a substep, and a key past a small integer (the cells' are) is a slow key of a `Map`.
   */
  private last: { readonly key: K; readonly entry: { readonly value: V } } | null = null;
  private readonly check = tilesLeftCheck((held) => {
    this.last = null;
    if (!held) return this.entries.clear();
    for (const [k, e] of this.entries) if (!e.madeOf.every((c) => held(c.id))) this.entries.delete(k);
  });

  /** The value kept by `key`, if any (after letting go of those whose chunks are no longer held). */
  get(key: K): V | undefined {
    this.check();
    if (this.last !== null && this.last.key === key) return this.last.entry.value;
    const entry = this.entries.get(key);
    if (entry) this.last = { key, entry };
    return entry?.value;
  }

  /** Keeps `value` by `key`, made of the chunks `madeOf`. */
  set(key: K, value: V, madeOf: MadeOf): void {
    this.last = null;
    this.entries.set(key, { value, madeOf });
  }

  /** How many values are kept, after letting go of those whose chunks are no longer held (for the tests). */
  kept(): number {
    this.check();
    return this.entries.size;
  }
}

/** A chunk's id as what a value of its alone is made of. */
export const ownChunk = (id: string): MadeOf => [{ id }];

/** The chunks of these ids as what a value is made of (a reader of the chunks' ids, as the furniture's lookup gives them). */
export const chunksOfIds = (ids: readonly string[]): MadeOf => ids.map((id) => ({ id }));
