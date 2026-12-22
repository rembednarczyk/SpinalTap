import type { EntityId } from "@seki/core";
import { type Presence, isPresent } from "../content/builders";
import type { Entity } from "./components";

/** A recipe for one entity with an id reserved up front, so reloading gives it the same id. */
export interface Template {
  readonly id: EntityId;
  readonly chunk: string;
  /** Keyed entities carry state across unloads and saves; static props do not. */
  readonly key: string | null;
  readonly make: () => Entity;
  /** Flags that decide whether the actor is in the world at all (ADR-0023). */
  readonly when?: Presence;
  /** A parked car's place on the map (`parkedPlace`, ADR-0050): gone for good once she broke into it (ADR-0097). */
  readonly parked?: string;
}

/**
 * A keyed entity of the content (a character in one of its places, ADR-0038, or a device) known by its key,
 * chunk and condition before its chunk is counted (ADR-0115 commit 8). Pattern: Virtual Proxy (GoF) for
 * Lazy Load (Fowler, PoEAA): `template()` counts the chunk on first use and gives its template, or nothing
 * for one its tile had no room for (`TileEntityIds`), as the catalog counted every chunk up front.
 */
export class KeyedPlace {
  /** Its template once its chunk is counted; null for one cut past its tile's range; undefined before. */
  resolved: Template | null | undefined = undefined;

  constructor(
    readonly key: string,
    readonly chunk: string,
    readonly when: Presence | undefined,
    private readonly count: () => void,
  ) {}

  /** Its template, its chunk counted first if it was not; undefined for one cut (its tile full). */
  template(): Template | undefined {
    if (this.resolved === undefined) this.count();
    return this.resolved ?? undefined;
  }
}

/** A keyed actor with a condition (ADR-0023), the content's or the contract's, its template asked for only when needed. */
export interface ConditionalPlace {
  readonly key: string;
  readonly chunk: string;
  readonly when: Presence;
  template(): Template | undefined;
}

const listIn = <T>(map: Map<string, T[]>, key: string): T[] => {
  const known = map.get(key);
  if (known) return known;
  const list: T[] = [];
  map.set(key, list);
  return list;
};

/**
 * The keys of the whole city's content, apart from its chunks' content (ADR-0115 commit 8): what a save and
 * the last threat (G-901) look up by key, made at once from the chunks' characters and the devices, while a
 * chunk's solids and its ids are counted only when it streams in. Pattern: a secondary index kept apart from
 * the content it points into (as a Spatial Partition's grid, Nystrom, "Game Programming Patterns"), its
 * entries virtual proxies; the lookups give what the catalog gave when it counted every chunk up front.
 */
export class KeyIndex {
  /** Every place of a keyed actor of the content; one key can have one per condition (ADR-0038). */
  private readonly places = new Map<string, KeyedPlace[]>();
  /** By key: the content's registrations in the order they came (the last one counts), or the contract's target over them. */
  private readonly byKey = new Map<string, KeyedPlace[] | Template>();
  /** The keyed places of each chunk, in the order of its content: its characters, then its devices. */
  private readonly ofChunk = new Map<string, KeyedPlace[]>();
  /** The keys of the actors' templates counted so far, by id. */
  private readonly keyById = new Map<EntityId, string>();

  /** Registers a keyed place of the content: an actor's (`actor`) or a device's. */
  add(place: KeyedPlace, actor: boolean): void {
    if (actor) listIn(this.places, place.key).push(place);
    const known = this.byKey.get(place.key);
    if (Array.isArray(known)) known.push(place);
    else this.byKey.set(place.key, [place]);
    listIn(this.ofChunk, place.chunk).push(place);
  }

  /** A chunk's keyed places, in the order of its content. */
  ofChunkOf(chunk: string): readonly KeyedPlace[] {
    return this.ofChunk.get(chunk) ?? [];
  }

  /**
   * An actor's place counted with its chunk: its template, or null when its tile had no room for it. Counted again
   * (ADR-0115 B3c8b3a), an id it no longer has stops naming it.
   */
  resolveActor(place: KeyedPlace, t: Template | null): void {
    const was = place.resolved;
    if (was && was.id !== t?.id && this.keyById.get(was.id) === place.key) this.keyById.delete(was.id);
    place.resolved = t;
    if (t) this.keyById.set(t.id, place.key);
  }

  /** A contract's target known by key over the content's (`setContract`). */
  setTarget(t: Template): void {
    if (t.key) this.byKey.set(t.key, t);
  }

  /** Forgets a key (an old contract's target), the content's registrations under it too, as before the index. */
  forget(key: string): void {
    this.byKey.delete(key);
  }

  /** The key of the counted actor whose id this is. */
  keyOf(id: EntityId): string | undefined {
    return this.keyById.get(id);
  }

  /** The place a key has under these flags (ADR-0038), or its last registration. */
  placeOf(key: string, flags: readonly string[]): Template | undefined {
    for (const p of this.places.get(key) ?? []) {
      if (!isPresent(p.when, flags)) continue;
      const t = p.template();
      if (t) return t;
    }
    const known = this.byKey.get(key);
    if (!Array.isArray(known)) return known;
    for (let i = known.length - 1; i >= 0; i--) {
      const t = known[i]!.template();
      if (t) return t;
    }
    return undefined;
  }

  /** A chunk's characters with a condition, in its content's order. */
  conditionalIn(chunk: string): ConditionalPlace[] {
    return this.ofChunkOf(chunk).flatMap((p) => (p.when ? [{ key: p.key, chunk: p.chunk, when: p.when, template: () => p.template() }] : []));
  }
}
