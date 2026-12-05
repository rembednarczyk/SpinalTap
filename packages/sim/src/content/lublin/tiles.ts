import { MAP_TILE_LAYERS, type MapTileIndex, type MapTileLayer, type MapTilePort, type MapTileSyncPort, checkMapTileFormat } from "@seki/core";
import { type LublinTables, setLublinTables } from "./tile-slot";
import type { LublinChunkData, LublinMapChunkData, LublinPropTable } from "./types";

/**
 * The city's tables from its map tiles (ADR-0114 E1a), through `MapTilePort`: the index, then
 * every tile's layers. The chunks come in the city's order whatever order the tiles arrive in
 * (each chunk's `order` in the index), and the furniture is keyed in it; the map's layer
 * (ADR-0115 B3) in the same order.
 */
export const tablesFromTiles = (index: MapTileIndex, layer: (id: string, layer: MapTileLayer) => unknown): LublinTables => {
  checkMapTileFormat(index.format, "map/index.json");
  const placed: { chunk: LublinChunkData; map: LublinMapChunkData; order: number }[] = [];
  const props: Record<string, LublinPropTable[string]> = {};
  for (const t of index.tiles) {
    const [chunks, furniture, map] = MAP_TILE_LAYERS.map((l) => {
      const json = layer(t.id, l) as { format?: unknown };
      checkMapTileFormat(json.format, `map/${t.id}.${l}.json`);
      return json;
    }) as [{ chunks: LublinChunkData[] }, { props: LublinPropTable }, { chunks: LublinMapChunkData[] }];
    if (chunks.chunks.length !== t.chunks.length) throw new Error(`map/${t.id}.chunks.json: ${chunks.chunks.length} chunks, the index lists ${t.chunks.length}`);
    if (map.chunks.length !== t.chunks.length) throw new Error(`map/${t.id}.map.json: ${map.chunks.length} chunks, the index lists ${t.chunks.length}`);
    chunks.chunks.forEach((chunk, i) => placed.push({ chunk, map: map.chunks[i]!, order: t.chunks[i]!.order }));
    Object.assign(props, furniture.props);
  }
  placed.sort((a, b) => a.order - b.order);
  const ordered: Record<string, LublinPropTable[string]> = {};
  for (const { chunk } of placed) if (props[chunk.id]) ordered[chunk.id] = props[chunk.id]!;
  return { chunks: placed.map((p) => p.chunk), props: ordered, map: placed.map((p) => p.map) };
};

/** Installs the city from the disk (tests, tools), before its modules load. */
export const installMapTiles = (port: MapTileSyncPort): void => {
  const index = port.index();
  setLublinTables(tablesFromTiles(index, (id, layer) => port.load(id, layer)));
};

/**
 * Installs the city from the server (the game's `boot.ts`), every tile at once, before the game's
 * modules load: E1a keeps the whole city in memory as before; loading round the player is E1c.
 */
export const installMapTilesAsync = async (port: MapTilePort): Promise<void> => {
  const index = await port.index();
  const loaded = new Map<string, unknown>();
  await Promise.all(index.tiles.flatMap((t) => MAP_TILE_LAYERS.map(async (l) => loaded.set(`${t.id}/${l}`, await port.load(t.id, l)))));
  setLublinTables(tablesFromTiles(index, (id, layer) => loaded.get(`${id}/${layer}`)));
};
