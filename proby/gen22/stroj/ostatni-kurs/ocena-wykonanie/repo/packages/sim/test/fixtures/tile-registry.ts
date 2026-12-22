import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MAP_TILE_DRAW_RADIUS, type MapTileIndex, type MapTileLayer, mapTilesWithin } from "@seki/core";
import { vi } from "vitest";
import { type MapTileContent, MapTileRegistry } from "../../src/content/lublin/tiles";
import { setLublinTables } from "../../src/content/lublin/tile-slot";

/** The map tiles on disk and the registry over them round a point (ADR-0115 B3c), for the registry's tests. */

// By path, not `new URL(…, import.meta.url)`: in a web transform (an app test under jsdom) Vite resolves that against
// the page's address (`http://localhost:3000/app/public/map`), which `fs` does not take (G-1291).
const MAP = join(dirname(fileURLToPath(import.meta.url)), "../../../app/public/map");
export const read = (name: string): unknown => JSON.parse(readFileSync(join(MAP, name), "utf8"));
export const INDEX = read("index.json") as MapTileIndex;
export const load = (id: string, layer: MapTileLayer): unknown => read(`${id}.${layer}.json`);
export const content = (id: string): MapTileContent => ({ chunks: load(id, "chunks"), props: load(id, "props") });
export const text = (t: unknown) => JSON.stringify(t);

export const START = { x: 319.6, z: -64.9 };
export const NABRZEZE = { x: 2450, z: 180 };
/** East of the quay: its tiles nearest first are not the index's order. */
export const QUAY = { x: 2800, z: 400 };
/** The error of a read of a quay chunk whose tile is not in. */
export const NOT_LOADED = /^chunk nabrzeze-\d-\d: its tile is not loaded, /;

/** The registry with the tiles round `at` in. */
export const round = (at: { x: number; z: number }): MapTileRegistry =>
  new MapTileRegistry(INDEX, (id) => load(id, "map"), new Map(mapTilesWithin(INDEX, at.x, at.z, MAP_TILE_DRAW_RADIUS).map((id) => [id, content(id)])));

/** The registry round the start in the tile slot, and modules loaded over it from now on (a test puts the city back after). */
export const overRegistry = (): MapTileRegistry => {
  const registry = round(START);
  setLublinTables(registry.tables);
  vi.resetModules();
  return registry;
};

/** The quay's tiles in. */
export const enterQuay = (registry: MapTileRegistry): void => {
  for (const id of registry.toEnter(QUAY.x, QUAY.z)) registry.enter(id, content(id));
};

/**
 * The registry round `at` in the tile slot, its ghosts shut from the start, each read of one past its id, district and
 * bounds noted in `reads` (chunk and key) before the ghost fails it, so a reader that catches the error is seen too.
 * Modules load over it from now on (a test puts the city back after).
 */
export const shutRound = (at: { x: number; z: number }): { registry: MapTileRegistry; reads: string[] } => {
  const registry = round(at);
  const out = new Set(INDEX.tiles.filter((t) => !registry.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));
  const reads: string[] = [];
  const note = (id: string, key: string | symbol): void => {
    if (typeof key === "string" && key !== "id" && key !== "district" && key !== "bounds") reads.push(`${id}.${key}`);
  };
  const chunks = registry.tables.chunks.map((c) =>
    out.has(c.id) ? new Proxy(c, { get: (t, k, r) => (note(c.id, k), Reflect.get(t, k, r) as unknown), has: (t, k) => (note(c.id, k), Reflect.has(t, k)), ownKeys: (t) => (note(c.id, "keys"), Reflect.ownKeys(t)) }) : c,
  );
  setLublinTables({ ...registry.tables, chunks });
  vi.resetModules();
  return { registry, reads };
};
