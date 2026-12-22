import type { GroundPoint, Vec3 } from "@seki/core";
import { hasLublinTables, lublinTables, tilesLeftCheck } from "./lublin/tile-slot";

/**
 * Content computed on first use, not when its module loads (ADR-0114 E1b). Pattern: Lazy Load
 * (Fowler, PoEAA) as a virtual proxy (GoF Proxy): the export keeps its name and type, its readers
 * do not change, and the work runs once, the first time anyone looks. The content is a pure
 * function of the map's tiles, so when and in which order it is computed does not change it.
 */

/** A value computed once, on the first call. */
export const lazy = <T>(compute: () => T): (() => T) => {
  let done = false;
  let value: T;
  return () => {
    if (!done) {
      value = compute();
      done = true;
    }
    return value;
  };
};

/**
 * A value of a chunk's content (the chunk `id`'s), computed on the first call as `lazy` is, let go once the chunk's
 * content is no longer held (ADR-0115 B3c8b: its tile, or a tile its content reads, left) and computed afresh, the
 * same, on the next call once it is back. A computation that fails keeps nothing.
 */
export const lazyHeld = <T>(id: string, compute: () => T): (() => T) => {
  let done = false;
  let value: T | undefined;
  const check = tilesLeftCheck((held) => {
    if (held?.(id)) return;
    done = false;
    value = undefined;
  });
  return () => {
    check();
    if (!done) {
      value = compute();
      done = true;
    }
    return value as T;
  };
};

/**
 * A record by key, each value computed when its key is first read (`record[key]`), the whole
 * record when it is listed (`Object.keys`, `Object.entries`, spread, `JSON.stringify`). A key whose
 * value is `undefined` is not in the record, as with `Object.fromEntries` of the non-empty ones.
 * The keys keep the order of `keys`.
 */
export const lazyRecord = <T>(keys: readonly string[], compute: (key: string) => T | undefined, byChunk = false): Readonly<Record<string, T>> => {
  const known = new Set(keys);
  return lazyListedRecord(
    () => keys,
    (key) => known.has(key),
    compute,
    byChunk,
  );
};

/**
 * Lets go of the values kept by key whose chunk (the key, a chunk's id) is no longer held, every one under other
 * tables (ADR-0115 B3c8b): a record or a map by chunk over the map tiles' content (`byChunk`). Nothing for the others.
 */
const byChunkCheck = (byChunk: boolean, cache: Map<string, unknown>, also: () => void = () => {}): (() => void) =>
  byChunk
    ? tilesLeftCheck((held) => {
        also();
        if (!held) return cache.clear();
        for (const k of cache.keys()) if (!held(k)) cache.delete(k);
      })
    : () => {};

/**
 * A `lazyRecord` whose keys are listed only when the record is (ADR-0115 B3c2): a key read alone asks `owns`
 * whether it is one, so reading one chunk's value reads nothing of the others, not even which of them have one.
 * `owns` must answer as `keys` lists, `keys` is called once, on the first listing. A record by chunk (`byChunk`: its
 * keys are chunks' ids) lets go of a chunk's value once its content is no longer held (B3c8b).
 */
export const lazyListedRecord = <T>(keys: () => readonly string[], owns: (key: string) => boolean, compute: (key: string) => T | undefined, byChunk = false): Readonly<Record<string, T>> => {
  const cache = new Map<string, T | undefined>();
  const listed = lazy(keys);
  const check = byChunkCheck(byChunk, cache);
  const valueOf = (key: string | symbol): T | undefined => {
    if (typeof key !== "string") return undefined;
    check();
    if (cache.has(key)) return cache.get(key);
    if (!owns(key)) return undefined;
    cache.set(key, compute(key));
    return cache.get(key);
  };
  return new Proxy<Record<string, T>>(Object.create(null) as Record<string, T>, {
    get: (_, key) => valueOf(key),
    has: (_, key) => valueOf(key) !== undefined,
    ownKeys: () => listed().filter((k) => valueOf(k) !== undefined),
    getOwnPropertyDescriptor: (_, key) => {
      const value = valueOf(key);
      return value === undefined ? undefined : { value, writable: false, enumerable: true, configurable: true };
    },
    set: () => false,
    defineProperty: () => false,
    deleteProperty: () => false,
  });
};

/**
 * A record of known keys whose values come from one computation, made on the first read of any of them (ADR-0115
 * B3b3b2c): a scene's fitting by a wall (its place and the wall's yaw), a lamp group's lights. As `lazyPoint`, a plain
 * object with own enumerable getters, so a spread, `JSON.stringify` and a test's `toEqual` read it as the record it
 * stands for. For a record read once (a scene's build); a reader in a hot loop takes the computed record itself.
 */
export const lazyFields = <T extends object>(keys: readonly (keyof T & string)[], compute: () => T): T => {
  const value = lazy(compute);
  const fields: PropertyDescriptorMap = {};
  for (const k of keys) fields[k] = { enumerable: true, get: () => value()[k] };
  return Object.defineProperties({}, fields) as T;
};

/** Where a `lazyArray` is: not computed, being computed, computed. */
const EMPTY = 0;
const COMPUTING = 1;
const DONE = 2;

/**
 * A read-only array computed on its first use (an index, `length`, iteration, any method): the
 * proxy of a real array, so `Array.isArray` holds and every array method works on it. A computation
 * that fails (a chunk whose tile is not loaded, ADR-0115 B3b3b2a) leaves it uncomputed, so the next
 * use computes it again instead of finding it empty. A use from within its own computation (a cycle
 * of the content) fails at once, instead of reading it empty or half made (ADR-0115 B3b3b2b, v1419).
 */
export const lazyArray = <T>(compute: () => readonly T[]): readonly T[] => {
  const items: T[] = [];
  let state = EMPTY;
  const fill = (): T[] => {
    if (state === DONE) return items;
    if (state === COMPUTING) throw new Error("a lazy array was read while it was being computed: its computation reads itself");
    state = COMPUTING;
    try {
      for (const item of compute()) items.push(item);
    } catch (e) {
      state = EMPTY;
      items.length = 0;
      throw e;
    }
    state = DONE;
    FILLED.add(proxy);
    return items;
  };
  const proxy: readonly T[] = new Proxy(items, {
    get: (_, key) => Reflect.get(fill(), key),
    has: (_, key) => Reflect.has(fill(), key),
    ownKeys: () => Reflect.ownKeys(fill()),
    getOwnPropertyDescriptor: (_, key) => Reflect.getOwnPropertyDescriptor(fill(), key),
    set: () => false,
    defineProperty: () => false,
    deleteProperty: () => false,
  });
  return proxy;
};

/** The `lazyArray`s computed so far. */
const FILLED = new WeakSet<object>();

/** Has the `lazyArray` been computed yet (ADR-0114: what the loading screen computed, so a frame does not)? */
export const lazyFilled = (array: readonly unknown[]): boolean => FILLED.has(array);

/**
 * A read-only map by key, each value computed when its key is first read (`get`), all of them when
 * it is listed (`values`, `entries`, iteration). The keys are known up front, in the order of
 * `keys`, and listing them (`keys`, `has`, `size`) computes nothing. A map by chunk (`byChunk`: its keys are chunks'
 * ids) lets go of a chunk's value once its content is no longer held, and of its listing (ADR-0115 B3c8b).
 */
export const lazyMap = <V>(keys: readonly string[], compute: (key: string) => V, byChunk = false): ReadonlyMap<string, V> => new LazyMap(keys, compute, byChunk);

class LazyMap<V> implements ReadonlyMap<string, V> {
  private readonly known: ReadonlyMap<string, true>;
  private readonly cache = new Map<string, V>();
  private listed: Map<string, V> | undefined;
  private readonly check: () => void;
  constructor(
    private readonly ids: readonly string[],
    private readonly compute: (key: string) => V,
    byChunk: boolean,
  ) {
    this.known = new Map(ids.map((k) => [k, true] as const));
    this.check = byChunkCheck(byChunk, this.cache, () => {
      this.listed = undefined;
    });
  }
  private full(): Map<string, V> {
    this.check();
    return (this.listed ??= new Map(this.ids.map((k) => [k, this.get(k)!] as const)));
  }
  get size(): number {
    return this.known.size;
  }
  get(key: string): V | undefined {
    if (!this.known.has(key)) return undefined;
    this.check();
    if (!this.cache.has(key)) this.cache.set(key, this.compute(key));
    return this.cache.get(key);
  }
  has(key: string): boolean {
    return this.known.has(key);
  }
  keys(): MapIterator<string> {
    return this.known.keys();
  }
  values(): MapIterator<V> {
    return this.full().values();
  }
  entries(): MapIterator<[string, V]> {
    return this.full().entries();
  }
  [Symbol.iterator](): MapIterator<[string, V]> {
    return this.full()[Symbol.iterator]();
  }
  forEach(callback: (value: V, key: string, map: ReadonlyMap<string, V>) => void): void {
    this.full().forEach((value, key) => callback(value, key, this));
  }
}

/** Where a `lazyPoint` keeps what it was asked for and, once read, its value: a symbol, so no listing of the point shows it. */
const POINT = Symbol("lazy-point");
interface PointState {
  readonly anchor: GroundPoint;
  compute: (() => Vec3) | undefined;
  value: Vec3 | undefined;
  /** A place's `x` and `z` alone (`lazyPlace`): read without its height, let go once the point is read. */
  place?: (() => GroundPoint) | undefined;
}
type Held = Vec3 & { readonly [POINT]: PointState };

/**
 * Fails a first read over a tile in whose row is not (ADR-0115 B3c6d3, k1639): the content of a tile reads the tiles
 * of its `CONTENT_REACH` row, so a height is never made, and kept, over what is not there. Over a tile not in, the
 * ghosts fail any read of its content (a point of W-3, baked off the tiles, reads none).
 */
const tilesIn = (anchor: GroundPoint): void => {
  const missing = hasLublinTables() ? lublinTables().missing?.(anchor.x, anchor.z) : null;
  if (missing) throw new Error(`point (${anchor.x}, ${anchor.z}): its tiles are not loaded, its height read (map tile ${missing})`);
};

/**
 * A point once read keeps its numbers alone, nothing of the map it read (ADR-0115 B3c8b, the plan's decision on the lazy
 * points): a tile that leaves comes back the same, the one its sha in the index names (the port asks for it by that), so
 * the numbers are what the tile back gives; a point not yet read when its tile left is read over the tile back.
 */
const valueOf = (s: PointState): Vec3 => {
  if (s.value === undefined) {
    tilesIn(s.anchor);
    s.value = s.compute!();
    s.compute = undefined;
    // Only on a state that had one (`lazyPlace`'s): the others keep their shape (v1669).
    if (s.place) s.place = undefined;
  }
  return s.value;
};

/** A coordinate as a getter every lazy point shares: one function, so the lazy points of a kind have one hidden class in V8. */
const coord = (k: keyof Vec3): PropertyDescriptor => ({
  enumerable: true,
  get(this: Held) {
    return valueOf(this[POINT])[k];
  },
});
const X = coord("x");
const Y = coord("y");
const Z = coord("z");
/** A place's coordinate across the plan (`lazyPlace`): its place alone, not its height, until the height is read. */
const across = (k: "x" | "z"): PropertyDescriptor => ({
  enumerable: true,
  get(this: Held) {
    const s = this[POINT];
    return s.value === undefined ? s.place!()[k] : s.value[k];
  },
});
const PX = across("x");
const PZ = across("z");

const holding = (p: object, anchor: GroundPoint, compute: () => Vec3, place?: () => GroundPoint): Vec3 => {
  Object.defineProperty(p, POINT, { value: (place ? { anchor: { x: anchor.x, z: anchor.z }, compute, value: undefined, place } : { anchor: { x: anchor.x, z: anchor.z }, compute, value: undefined }) satisfies PointState });
  return p as Vec3;
};

/**
 * A point of the content computed on its first read (ADR-0115 B3b3b): a place by the walls, whose `x`, `y` and `z`
 * read the map's buildings and terrain only when someone looks, with the point it was asked for (`pointAnchor`)
 * known at once. Pattern: Virtual Proxy (GoF) for Lazy Load (Fowler, PoEAA). Unlike a `Proxy` it is a plain object
 * with own enumerable getters, the same for every such point (one hidden class): a spread (`{ ...p }`),
 * `JSON.stringify`, `Object.keys` and a test's `toEqual` read the coordinates as of the plain point it stands for,
 * and a copy is that plain point, without the anchor. The content is a pure function of the map's tiles, so when
 * it is read does not change it.
 */
export const lazyPoint = (anchor: GroundPoint, compute: () => Vec3): Vec3 => holding(Object.defineProperties({}, { x: X, y: Y, z: Z }), anchor, compute);

/** A point at (x, z) whose height is computed on its first read (as `lazyPoint`): reading its `x` and `z` computes nothing. */
export const lazyHeight = (x: number, z: number, height: () => number): Vec3 =>
  holding(Object.defineProperties({}, { x: { value: x, enumerable: true }, y: Y, z: { value: z, enumerable: true } }), { x, z }, () => ({ x, y: height(), z }));

/**
 * A `lazyPoint` whose height is computed apart from its place (ADR-0115 B3c6d1e step 5): reading its `x` and `z`
 * computes `place` alone (the walls), its `y` then `height` of the place (the terrain). A reader of a place's footprint
 * (which chunk it stands in, whether it is near a seat) so reads no terrain, and the terrain it would read is the chunk's
 * under the place, made whole with what it takes of the chunks touching it. Same values as a `lazyPoint` of both.
 */
export const lazyPlace = <P extends GroundPoint>(anchor: GroundPoint, place: () => P, height: (p: P) => number): Vec3 => {
  const at = lazy(place);
  return holding(
    Object.defineProperties({}, { x: PX, y: Y, z: PZ }),
    anchor,
    () => {
      const p = at();
      return { x: p.x, y: height(p), z: p.z };
    },
    at,
  );
};

/** The point a lazy point was asked for; any other point is its own. Reads nothing of the map. */
export const pointAnchor = (p: GroundPoint): GroundPoint => (p as Partial<Held>)[POINT]?.anchor ?? p;

/** Has the point been read yet (a lazy point that was not is the only one that has not)? */
export const pointRead = (p: GroundPoint): boolean => {
  const s = (p as Partial<Held>)[POINT];
  return s === undefined || s.value !== undefined;
};
