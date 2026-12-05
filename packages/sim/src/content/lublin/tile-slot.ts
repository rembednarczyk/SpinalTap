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
}

const SLOT = Symbol.for("seki.lublin-tables");
type Holder = { [SLOT]?: LublinTables };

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
