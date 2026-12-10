import { readFileSync } from "node:fs";
import { MAP_TILE_DRAW_RADIUS, type MapTileIndex, type MapTileLayer, mapTilesWithin } from "@seki/core";
import { vi } from "vitest";
import { type MapTileContent, MapTileRegistry } from "../../src/content/lublin/tiles";
import { setLublinTables } from "../../src/content/lublin/tile-slot";

/** The map tiles on disk and the registry over them round a point (ADR-0115 B3c), for the registry's tests. */

const MAP = new URL("../../../app/public/map/", import.meta.url);
export const read = (name: string): unknown => JSON.parse(readFileSync(new URL(name, MAP), "utf8"));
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
