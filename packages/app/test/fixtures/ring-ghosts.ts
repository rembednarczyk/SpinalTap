import type { MapTilePort } from "@seki/core";
import type { SessionTiles } from "../../src/session-deps";
import type { LublinChunkData, LublinPropTable } from "@seki/sim/lublin";
import type { MapTileRegistry } from "@seki/sim/map-tiles";
import { type LublinTables, setLublinTables } from "../../../sim/src/content/lublin/tile-slot";
import { INDEX, load, read, round } from "../../../sim/test/fixtures/tile-registry";

/**
 * The city's tables over the tiles round a point, shut from the start (ADR-0115 B3c5c3b, the curator's W6): a chunk
 * off them is the registry's ghost, which throws on any read past its id, district and bounds, and so is a furniture
 * row of such a chunk. Every read of a ghost is kept before it throws, so a reader that catches the error, or a ghost
 * that answers, is seen too. No window in which the ghosts read the city: a module that reads a ghost as it loads
 * fails to load.
 */
export interface ShutRing {
  /** The chunks whose tiles are off the point's radius. */
  readonly out: ReadonlySet<string>;
  /** Every read of a ghost so far. */
  readonly reads: string[];
  readonly tables: LublinTables;
}

const INDEX_KEYS = new Set(["id", "district", "bounds"]);

/** `target` with each read `owns` names kept in `reads` before it is made. */
const kept = <T extends object>(target: T, name: string, owns: (k: string | symbol) => boolean, reads: string[]): T =>
  new Proxy(target, {
    get: (t, k) => (owns(k) && reads.push(`${name}.${String(k)}`), Reflect.get(t, k)),
    has: (t, k) => (owns(k) && reads.push(`${name} in ${String(k)}`), Reflect.has(t, k)),
    ownKeys: (t) => (reads.push(`${name} keys`), Reflect.ownKeys(t)),
    getOwnPropertyDescriptor: (t, k) => (owns(k) && reads.push(`${name} own ${String(k)}`), Reflect.getOwnPropertyDescriptor(t, k)),
  });

/** The tables over the tiles round `at`, the others' chunks ghosts shut from the start. */
export const shutRing = (at: { readonly x: number; readonly z: number }): ShutRing => {
  const registry = round(at);
  const out = new Set(INDEX.tiles.filter((t) => !registry.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));
  const reads: string[] = [];
  const content = (k: string | symbol): boolean => typeof k === "string" && !INDEX_KEYS.has(k);
  const chunks = registry.tables.chunks.map((c): LublinChunkData => (out.has(c.id) ? kept(c, c.id, content, reads) : c));
  const props = kept<LublinPropTable>(registry.tables.props, "props", (k) => typeof k === "string" && out.has(k), reads);
  return { out, reads, tables: { ...registry.tables, chunks, props } };
};

/** The map's tiles on disk as the game's port gives them, asynchronously; `fails` a tile whose content (`chunks`) is refused: a server that does not give it. */
export const diskPort = (fails?: { readonly tile: string }): MapTilePort => ({
  index: async () => INDEX,
  load: async (id, layer) => {
    if (id === fails?.tile && layer === "chunks") throw new Error(`map/${id}.${layer}.json: HTTP 503`);
    return load(id, layer);
  },
  routes: async () => read("traffic-routes.json"),
});

/**
 * The tables over the registry's tiles from now on (ADR-0115 B3c6d3), as the game reads them after `openMapTiles`: a
 * chunk whose tile is not in is the registry's ghost, and each read of one past its id, district and bounds is kept
 * before it fails, so a reader that catches the error is seen too. A tile that comes in later is read freely.
 */
export const noteGhostReads = (registry: MapTileRegistry): string[] => {
  const tileOf = new Map(registry.index.tiles.flatMap((t) => t.chunks.map((c) => [c.id, t.id] as const)));
  const out = (id: string): boolean => !registry.has(tileOf.get(id)!);
  const reads: string[] = [];
  /** `target`, each read `owns` names while its chunk's tile is out kept in `reads`, its keys while `listed` is out. */
  const noting = <T extends object>(target: T, name: string, owns: (k: string | symbol) => boolean, listed: () => boolean): T =>
    new Proxy(target, {
      get: (t, k) => (owns(k) && reads.push(`${name}.${String(k)}`), Reflect.get(t, k)),
      has: (t, k) => (owns(k) && reads.push(`${name} in ${String(k)}`), Reflect.has(t, k)),
      ownKeys: (t) => (listed() && reads.push(`${name} keys`), Reflect.ownKeys(t)),
      getOwnPropertyDescriptor: (t, k) => (owns(k) && reads.push(`${name} own ${String(k)}`), Reflect.getOwnPropertyDescriptor(t, k)),
    });
  const chunks = registry.tables.chunks.map((c) => noting(c, c.id, (k) => typeof k === "string" && !INDEX_KEYS.has(k) && out(c.id), () => out(c.id)));
  const props = noting<LublinPropTable>(registry.tables.props, "props", (k) => typeof k === "string" && tileOf.has(k) && out(k), () => registry.tilesIn().length < registry.index.tiles.length);
  setLublinTables({ ...registry.tables, chunks, props });
  return reads;
};

/** A hold a reader took (`SessionTiles.holdAt`, ADR-0115 B3c8d): what it holds, and whether it still does. */
export interface NotedHold {
  readonly at: Parameters<SessionTiles["holdAt"]>[0];
  held: boolean;
}

/**
 * The session's tiles with each `bring` noted (ADR-0115 B3c7): the chunks named, whose tiles come in with those round
 * the point (the GPS route's pages, a save's sleepers), and the brings not settled yet, which `settled` waits for; and each hold (B3c8d).
 */
export const noteBrings = (tiles: SessionTiles): { readonly tiles: SessionTiles; readonly chunks: string[]; readonly holds: NotedHold[]; pending(): number; settled(): Promise<void> } => {
  const chunks: string[] = [];
  const holds: NotedHold[] = [];
  let pending = 0;
  const asks = new Set<Promise<unknown>>();
  const holdAt: SessionTiles["holdAt"] = (at) => {
    const noted: NotedHold = { at, held: true };
    holds.push(noted);
    const release = tiles.holdAt(at);
    return () => {
      noted.held = false;
      release();
    };
  };
  const bring: SessionTiles["bring"] = (at) => {
    chunks.push(...(at.chunks ?? []));
    pending++;
    const asked = tiles.bring(at);
    asks.add(asked);
    const settle = () => {
      pending--;
      asks.delete(asked);
    };
    asked.then(settle, settle);
    return asked;
  };
  return {
    tiles: { ready: (at) => tiles.ready(at), holds: (at) => tiles.holds(at), pump: (at, letGo) => tiles.pump(at, letGo), stuck: (at) => tiles.stuck(at), holdAt, bring },
    chunks,
    holds,
    pending: () => pending,
    settled: async () => void (await Promise.allSettled(asks)),
  };
};
