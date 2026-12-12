import type { LublinChunkData, LublinMapChunkData, LublinPropTable } from "./types";

/**
 * The city's tables once its map tiles are in (ADR-0114 E1a): installed before the city's modules
 * load (the game's `boot.ts` from the server, the tests' setup and the tools from the disk), read by
 * `tables.ts` and `prop-table.ts` when they load. Held on `globalThis`, so every module graph of a
 * process sees the one copy (a tool's own Vite runner, a test worker's files). No runtime import:
 * the tools' native node processes set it as well.
 */
export interface LublinTables {
  /** The chunks in the city's order (ADR-0014 reserves entity ids in it). */
  readonly chunks: readonly LublinChunkData[];
  /** The street furniture per chunk, keyed in the same order. */
  readonly props: LublinPropTable;
  /**
   * The chunks as the tiles' `map` layer holds them, in the same order (ADR-0115 B3); a tool's or a
   * test's own city may leave it out and have it cut from its chunks (`map-table.ts`).
   */
  readonly map?: readonly LublinMapChunkData[];
  /**
   * The first map tile not in that the content over (x, z) reads, when the tile under it is in: its tile's
   * `CONTENT_REACH` row (ADR-0115 B3c6d3, k1639); null when the row is in, or the tile under it is not (its ghosts fail
   * any read of its content). A lazy point's height is first read only then. None for the whole city.
   */
  readonly missing?: (x: number, z: number) => string | null;
  /**
   * Whether the content round the chunk is in: its tile and the tiles its content reads (ADR-0115 B3c6d3b), so a reader
   * of a list of the whole city (the gateways' dogs) takes that chunk's part. None for the whole city: every chunk is.
   */
  readonly holdsChunk?: (id: string) => boolean;
  /** How many tiles came in since the tables were made: a reader that left a chunk out asks `holdsChunk` again when it grows. */
  readonly entered?: () => number;
  /**
   * How many tiles left since the tables were made (ADR-0115 B3c8a): a cache by chunk lets go of the chunks whose
   * content is no longer held (`holdsChunk`) when it grows. None for the whole city: no tile leaves it.
   */
  readonly left?: () => number;
}

const SLOT = Symbol.for("seki.lublin-tables");
type Holder = { [SLOT]?: LublinTables };

/** Whether the content round the chunk `id` is in (`LublinTables.holdsChunk`, ADR-0115 B3c6d3b); always for the whole city. */
export const mapChunkHeld = (id: string): boolean => lublinTables().holdsChunk?.(id) ?? true;

/** How many map tiles came in so far (`LublinTables.entered`): the renderer's readers part by chunk look again when it grows. */
export const mapTilesEntered = (): number => lublinTables().entered?.() ?? 0;

/** How many map tiles left so far (`LublinTables.left`, ADR-0115 B3c8a): a cache by chunk looks again when it grows. */
export const mapTilesLeft = (): number => lublinTables().left?.() ?? 0;

/** Whether the tables are in. */
export const hasLublinTables = (): boolean => (globalThis as Holder)[SLOT] !== undefined;

/** Puts the tables in; a second call replaces them (a test's or a tool's own city). */
export const setLublinTables = (tables: LublinTables): void => {
  (globalThis as Holder)[SLOT] = tables;
};

/** The tables; an error naming the fix when nothing installed them. */
export const lublinTables = (): LublinTables => {
  const t = (globalThis as Holder)[SLOT];
  if (!t) throw new Error("Lublin's map tiles are not installed (ADR-0114): the game installs them in boot.ts, tests and tools import tools/osm-import/src/tiles-install.ts first");
  return t;
};
