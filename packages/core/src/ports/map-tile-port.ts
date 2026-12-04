/**
 * Map tiles (ADR-0114): the city's data out of the code, in square tiles of `MAP_TILE_SIZE` metres
 * loaded by key, the way Unreal's World Partition loads grid cells round a streaming source and
 * Unity's Addressables load content by key. A tile holds whole streaming chunks (ADR-0014): a
 * chunk belongs to the tile under its centre, so a tile's chunks may reach past its square, and
 * what is near is read off the chunks' bounds in the index, not off the grid.
 *
 * The port moves the tile's JSON; its content (the chunks' shape) is the simulation's, checked
 * against `MAP_TILE_FORMAT`. Two flavours over the same files: the game's asynchronous one
 * (fetch), the tests' and tools' synchronous one (the disk).
 */

/** Side of a tile in world metres (x east, z north). */
export const MAP_TILE_SIZE = 256;

/** Version of the tile and index format: a reader refuses any other. */
export const MAP_TILE_FORMAT = 1;

/**
 * Tiles with a chunk this near the player are loaded (m): the streamer's unload radius (44 m,
 * ADR-0014) plus 128 m, 2.5 s of a car at 50 m/s for the fetch. Kept until past
 * `MAP_TILE_UNLOAD_RADIUS`, a quarter tile further, so a player on the line does not reload them.
 */
export const MAP_TILE_LOAD_RADIUS = 172;
export const MAP_TILE_UNLOAD_RADIUS = MAP_TILE_LOAD_RADIUS + MAP_TILE_SIZE / 4;

/** A tile's id: its column and row on the grid, `"<col>_<row>"` (e.g. `"-1_0"`). */
export type MapTileId = string;

/** The column and row of the tile under a world point. */
export const mapTileAt = (x: number, z: number): { readonly col: number; readonly row: number } => ({
  col: Math.floor(x / MAP_TILE_SIZE),
  row: Math.floor(z / MAP_TILE_SIZE),
});

/** The id of the tile at a column and row. */
export const mapTileId = (col: number, row: number): MapTileId => `${col}_${row}`;

/** A rectangle in world metres. */
export interface MapTileBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** A tile in the index: where its chunks lie, and its content's digest and size. */
export interface MapTileEntry {
  readonly id: MapTileId;
  /** Its chunks (ids and bounds), in the order the tile holds them. */
  readonly chunks: readonly { readonly id: string; readonly bounds: MapTileBounds }[];
  /** SHA-256 of the tile file's text, hex: a changed tile is a new file to caches and tools. */
  readonly sha256: string;
  /** Size of the tile file's text in bytes. */
  readonly bytes: number;
}

/** The index of the map's tiles (`map/index.json`), small enough to hold whole from the start. */
export interface MapTileIndex {
  readonly format: number;
  readonly tileSize: number;
  /** Every tile, by id. */
  readonly tiles: readonly MapTileEntry[];
}

/** The game's port: the index and each tile fetched when wanted. */
export interface MapTilePort {
  index(): Promise<MapTileIndex>;
  /** The tile's parsed JSON; rejects when the tile cannot be had. */
  load(id: MapTileId): Promise<unknown>;
}

/** The same over the disk, for tests and tools, which build the world without waiting. */
export interface MapTileSyncPort {
  index(): MapTileIndex;
  load(id: MapTileId): unknown;
}

/** Distance from a point to a rectangle (0 inside it). */
const reach = (b: MapTileBounds, x: number, z: number): number => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));

/**
 * The tiles with a chunk within `radius` of (x, z), in index order: what to hold round the player.
 * The radius is the streamer's unload radius (ADR-0014, 44 m) plus the way the player can go while
 * a tile arrives (ADR-0114, E0).
 */
export const mapTilesWithin = (index: MapTileIndex, x: number, z: number, radius: number): MapTileId[] =>
  index.tiles.filter((t) => t.chunks.some((c) => reach(c.bounds, x, z) <= radius)).map((t) => t.id);

/** An index of another format is an error: the reader names both versions. */
export const checkMapTileFormat = (format: unknown, what: string): void => {
  if (format !== MAP_TILE_FORMAT) throw new Error(`${what}: map tile format ${String(format)}, this game reads ${MAP_TILE_FORMAT}`);
};
