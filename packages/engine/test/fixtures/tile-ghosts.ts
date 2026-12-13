// @ts-expect-error The engine is typed for the browser; the test reads the map tiles on disk.
import { readFileSync } from "node:fs";
import { MAP_TILE_DRAW_RADIUS, type MapTileIndex, type MapTileLayer, mapTilesWithin } from "@seki/core";
import type { LublinChunkData, LublinPropTable } from "@seki/sim/lublin";
import { type MapTileContent, MapTileRegistry } from "@seki/sim/map-tiles";
import { vi } from "vitest";
import { type LublinTables, lublinTables, setLublinTables } from "../../../sim/src/content/lublin/tile-slot";

/**
 * The tiles round a point in, the others' chunks the registry's ghosts (ADR-0115 B3c3), for the renderer's tests. The
 * simulation's part of a start still reads the whole city (its parked cars, B3c4, and its traffic, B3c5), so a ghost
 * here reads its chunk of the city while open and gives the registry's ghost's error while shut: the modules load and
 * the simulation's part is made over the whole city, and what the renderer reads with the ghosts shut is over the
 * tiles round the point. Every read of a shut ghost is kept, so a reader that catches the error is seen too.
 */

const MAP = new URL("../../../app/public/map/", import.meta.url);
const read = (name: string): unknown => JSON.parse(readFileSync(new URL(name, MAP), "utf8") as string) as unknown;
const INDEX = read("index.json") as MapTileIndex;
const load = (id: string, layer: MapTileLayer): unknown => read(`${id}.${layer}.json`);

/** A tile's content on disk (its `chunks` and `props` layers). */
export const tileContent = (id: string): MapTileContent => ({ chunks: load(id, "chunks"), props: load(id, "props") });

/** The registry with the tiles round `at` in (ADR-0115 B3c8c: a tile of it may leave and come back). */
export const registryRound = (at: { readonly x: number; readonly z: number }): MapTileRegistry =>
  new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(mapTilesWithin(INDEX, at.x, at.z, MAP_TILE_DRAW_RADIUS).map((id) => [id, tileContent(id)])));

/** The map tile of a chunk. */
export const tileOfChunk = (id: string): string => INDEX.tiles.find((t) => t.chunks.some((c) => c.id === id))!.id;

export const START = { x: 319.6, z: -64.9 };
/** The error of a read of a quay chunk whose tile is not in. */
export const NOT_LOADED = /^chunk nabrzeze-\d-\d: its tile is not loaded, /;
/** A place on the quay, off the start's tiles. */
export const QUAY = { x: 2450, z: 180 };

export interface TileGhosts {
  /** The chunks whose tiles are off the point's radius. */
  readonly out: ReadonlySet<string>;
  /** The reads of a shut ghost so far. */
  readonly reads: string[];
  /** From now on the ghosts are the registry's. */
  shut(): void;
  /** From now on the ghosts read the city's chunks again. */
  open(): void;
  /** `f` run with the ghosts shut, then open again. */
  shutFor<T>(f: () => T): T;
  /** The tiles off the point come in (ADR-0115 B3c6d3b): their chunks are the city's from now on, and the tables' count of tiles in grows. */
  enter(): void;
}

/** Each read of a shut ghost kept, then made on the registry's ghost (which throws). */
const switched = <T extends object>(city: T, ghost: T, isShut: () => boolean, owns: (k: string | symbol) => boolean, reads: string[], name: string): T =>
  new Proxy(city, {
    get: (t, k, r) => (isShut() && owns(k) ? (reads.push(`${name}.${String(k)}`), Reflect.get(ghost, k)) : Reflect.get(t, k, r)),
    has: (t, k) => (isShut() && owns(k) ? (reads.push(`${name} in ${String(k)}`), Reflect.has(ghost, k)) : Reflect.has(t, k)),
    ownKeys: (t) => (isShut() ? (reads.push(`${name} keys`), Reflect.ownKeys(ghost)) : Reflect.ownKeys(t)),
    getOwnPropertyDescriptor: (t, k) => (isShut() && owns(k) ? (reads.push(`${name} own ${String(k)}`), Reflect.getOwnPropertyDescriptor(ghost, k)) : Reflect.getOwnPropertyDescriptor(t, k)),
  });

const INDEX_KEYS = new Set(["id", "district", "bounds"]);

/**
 * The city's tables with the chunks off the tiles round `at` as ghosts, open till `shut`, in the tile slot, and modules
 * loaded over them from now on (a test puts the city back after, `restoreCity`).
 */
export const ghostsRound = (at: { readonly x: number; readonly z: number }): TileGhosts => {
  const city = lublinTables();
  const held = new Set(mapTilesWithin(INDEX, at.x, at.z, MAP_TILE_DRAW_RADIUS));
  // The registry's ghosts of every chunk: a ghost here stands only for a chunk off the point's tiles.
  const registry = new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map());
  const out = new Set(INDEX.tiles.filter((t) => !held.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));
  const reads: string[] = [];
  let shut = false;
  let entered = 0;
  const isShut = (): boolean => shut && entered === 0;
  const chunks = city.chunks.map((c, i): LublinChunkData => {
    if (!out.has(c.id)) return c;
    const ghost = registry.tables.chunks[i]!;
    if (ghost.id !== c.id) throw new Error(`the registry's chunk ${i} is ${ghost.id}, the city's ${c.id}`);
    return switched(c, ghost, isShut, (k) => typeof k === "string" && !INDEX_KEYS.has(k), reads, c.id);
  });
  const props = switched<LublinPropTable>(city.props, registry.tables.props, isShut, (k) => typeof k === "string" && out.has(k), reads, "props");
  // A chunk off the point is held while the ghosts are open (the simulation's part reads the city), not while shut.
  const tables: LublinTables = { ...city, chunks, props, holdsChunk: (id) => !isShut() || !out.has(id), entered: () => entered };
  setLublinTables(tables);
  vi.resetModules();
  return {
    out,
    reads,
    shut: () => void (shut = true),
    open: () => void (shut = false),
    enter: () => void entered++,
    shutFor: (f) => {
      shut = true;
      try {
        return f();
      } finally {
        shut = false;
      }
    },
  };
};

const CITY = lublinTables();

/** The city back in the tile slot, and modules loaded over it again. */
export const restoreCity = (): void => {
  setLublinTables(CITY);
  vi.resetModules();
};
