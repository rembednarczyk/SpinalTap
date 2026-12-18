import { type Query, type With, World } from "miniplex";

/**
 * Miniplex's world with its `with` queries looked up by the names asked for (G-1484). Miniplex
 * sorts and dedupes the names, builds a key and scans every query of the world for it on each
 * call, and the systems ask for the same queries every step: a quarter of a step's time. A query
 * once made stays in the world (miniplex never drops one), so the one the first call got is the
 * one every later call would find.
 */
export class QueryWorld<E extends object> extends World<E> {
  private readonly withQueries = new Map<string, Query<unknown>>();

  override with<C extends keyof E>(...components: C[]): Query<With<E, C>> {
    const key = components.length === 1 ? String(components[0]) : components.join(",");
    const known = this.withQueries.get(key) as Query<With<E, C>> | undefined;
    if (known) return known;
    const query = super.with(...components);
    this.withQueries.set(key, query as Query<unknown>);
    return query;
  }
}
