import { type MapTileId, type MapTileIndex, type MapTileLayer, type MapTilePort, type MapTileSyncPort, MAP_TILE_DRAW_RADIUS, mapTilesWithin } from "@seki/core";
import { type MapTileContent, MapTileRegistry } from "./tile-registry";
import { type LublinTables, setLublinTables } from "./tile-slot";

export { type MapTileContent, MapTileRegistry } from "./tile-registry";

/**
 * The city's tables from its map tiles (ADR-0114 E1a), through `MapTilePort`: the index, then
 * every tile's layers. The chunks come in the city's order whatever order the tiles arrive in
 * (each chunk's `order` in the index), and the furniture is keyed in it; the map's layer
 * (ADR-0115 B3) in the same order. The registry over every tile (ADR-0115 B3c), plain tables.
 */
export const tablesFromTiles = (index: MapTileIndex, layer: (id: string, layer: MapTileLayer) => unknown): LublinTables => {
  const content = new Map(index.tiles.map((t) => [t.id, { chunks: layer(t.id, "chunks"), props: layer(t.id, "props") }]));
  return new MapTileRegistry(index, (id) => layer(id, "map"), content).tables;
};

/** Installs the city from the disk (tests, tools), before its modules load. */
export const installMapTiles = (port: MapTileSyncPort): void => {
  const index = port.index();
  setLublinTables(tablesFromTiles(index, (id, layer) => port.load(id, layer)));
};

/** A tile's content layers from the port, both at once. */
const contentOf = async (port: MapTilePort, id: MapTileId): Promise<MapTileContent> => {
  const [chunks, props] = await Promise.all([port.load(id, "chunks"), port.load(id, "props")]);
  return { chunks, props };
};

/**
 * Opens the registry from the server (ADR-0115 B3c) and installs its tables: the index, the `map` layer
 * of every tile, and the content of the tiles within `MAP_TILE_DRAW_RADIUS` of `at`, or of every tile
 * without it, all fetched at once. Rejects when any of them cannot be had.
 */
export const openMapTiles = async (port: MapTilePort, at?: { readonly x: number; readonly z: number }): Promise<MapTileRegistry> => {
  const index = await port.index();
  const first = at ? mapTilesWithin(index, at.x, at.z, MAP_TILE_DRAW_RADIUS) : index.tiles.map((t) => t.id);
  const [maps, content] = await Promise.all([
    Promise.all(index.tiles.map(async (t) => [t.id, await port.load(t.id, "map")] as const)),
    Promise.all(first.map(async (id) => [id, await contentOf(port, id)] as const)),
  ]);
  const map = new Map(maps);
  const registry = new MapTileRegistry(index, (id) => map.get(id), new Map(content));
  setLublinTables(registry.tables);
  return registry;
};

/**
 * Brings the tiles in through the port, each once both its layers arrived, whatever order they come in.
 * A tile in or on its way is not fetched again. One that cannot be had stays out and is named again by
 * `toEnter` (Retry, Nygard, "Release It!": the caller asks again); the rest come in, and the promise
 * rejects after all settled, naming the tiles that failed.
 */
export const enterMapTiles = async (registry: MapTileRegistry, port: MapTilePort, ids: readonly MapTileId[]): Promise<void> => {
  const asked = ids.filter((id) => registry.ask(id));
  const results = await Promise.allSettled(
    asked.map(async (id) => {
      try {
        registry.enter(id, await contentOf(port, id));
      } catch (e) {
        registry.failed(id);
        throw new Error(`map tile ${id}: ${(e as Error).message}`, { cause: e });
      }
    }),
  );
  const errors = results.flatMap((r) => (r.status === "rejected" ? [(r.reason as Error).message] : []));
  if (errors.length) throw new Error(`map tiles not loaded: ${errors.join("; ")}`);
};

/**
 * Installs the city from the server (the game's `boot.ts`), every tile at once, before the game's
 * modules load: the import of the simulation still reads every tile (the traffic's net, ADR-0115 B3c),
 * so the registry starts with the whole city in.
 */
export const installMapTilesAsync = async (port: MapTilePort): Promise<MapTileRegistry> => openMapTiles(port);
