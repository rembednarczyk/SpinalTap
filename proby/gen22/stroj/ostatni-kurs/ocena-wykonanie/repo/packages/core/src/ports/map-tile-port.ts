/**
 * Map tiles (ADR-0114): the city's data out of the code, in square tiles of `MAP_TILE_SIZE` metres
 * loaded by key, the way Unreal's World Partition loads grid cells round a streaming source and
 * Unity's Addressables load content by key. A tile holds whole streaming chunks (ADR-0014): a
 * chunk belongs to the tile under its centre, so a tile's chunks may reach past its square, and
 * what is near is read off the chunks' bounds in the index, not off the grid.
 *
 * A tile has a file per layer, as World Partition's data layers: the chunks and their cut for the
 * city map (`pnpm osm:build`), their street furniture and the traffic's net baked over it
 * (`pnpm osm:props`), each written by its generator. The port moves a
 * layer's JSON; its content (the chunks' shape) is the simulation's, checked against
 * `MAP_TILE_FORMAT`. Two flavours over the same files: the game's asynchronous one (fetch), the
 * tests' and tools' synchronous one (the disk).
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

/**
 * The scenery's two rings round the player (ADR-0115 point 1), to a chunk's bounds: the far one
 * (buildings, terrain, ground, markings) and the near one (furniture, barriers, parked cars, the
 * rooms' detail). Each is the farthest level of detail of the `high` quality plus a margin (1400 +
 * 100, 650 + 50); a chunk in one is kept until past its unload radius, a quarter tile further, as
 * the tiles are.
 */
export const SCENERY_FAR_RADIUS = 1500;
export const SCENERY_FAR_UNLOAD_RADIUS = SCENERY_FAR_RADIUS + MAP_TILE_SIZE / 4;
export const SCENERY_NEAR_RADIUS = 700;
export const SCENERY_NEAR_UNLOAD_RADIUS = SCENERY_NEAR_RADIUS + MAP_TILE_SIZE / 4;

/**
 * Tiles with a chunk this near the player are held for drawing (ADR-0115 point 1, B3c): every chunk
 * the scenery's far ring still holds, to its unload radius, has its tile's content in memory. Kept
 * until past `MAP_TILE_DRAW_UNLOAD_RADIUS`, a quarter tile further, as the rings are.
 */
export const MAP_TILE_DRAW_RADIUS = SCENERY_FAR_UNLOAD_RADIUS;
export const MAP_TILE_DRAW_UNLOAD_RADIUS = MAP_TILE_DRAW_RADIUS + MAP_TILE_SIZE / 4;

/**
 * The layers of a tile, a file each: the chunks, then the street furniture laid over them, and the
 * chunks cut down to what the city map draws and names (ADR-0115 B3), the light index the game
 * holds of every tile while the rest is there only round the player; and the street's traffic net
 * baked over them (ADR-0115 B3c5b): the routes' pieces in the tile by linear reference (route id,
 * measures from and to) and the patrol cars' graph of the lanes there.
 */
export const MAP_TILE_LAYERS = ["chunks", "props", "map", "traffic"] as const;
export type MapTileLayer = (typeof MAP_TILE_LAYERS)[number];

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

/** A layer's file in the index: SHA-256 of its text (hex) and its size in bytes; a changed file is a new digest to caches and tools. */
export interface MapTileFile {
  readonly sha256: string;
  readonly bytes: number;
}

/** A tile in the index: where its chunks lie, and its layers' files. */
export interface MapTileEntry {
  readonly id: MapTileId;
  /**
   * Its chunks, in the order the tile holds them: id, bounds and the chunk's place in the whole
   * city's table (`order`, from 0), the order the streamer reserves entity ids in (ADR-0014) until
   * E2 gives each tile its own.
   */
  readonly chunks: readonly { readonly id: string; readonly bounds: MapTileBounds; readonly order: number }[];
  readonly layers: Readonly<Record<MapTileLayer, MapTileFile>>;
}

/**
 * The traffic's table of routes beside the index (`map/traffic-routes.json`, ADR-0115 B3c5b): every route
 * but its geometry, in the city's order, held whole from the start as the index (World Partition's
 * "always loaded" data), while the routes' pieces come with their tiles' `traffic` layer.
 */
export const MAP_TRAFFIC_ROUTES_FILE = "traffic-routes.json";

/** The index of the map's tiles (`map/index.json`), small enough to hold whole from the start. */
export interface MapTileIndex {
  readonly format: number;
  readonly tileSize: number;
  /** Every tile, by id. */
  readonly tiles: readonly MapTileEntry[];
  /** The file of the traffic's table of routes (`MAP_TRAFFIC_ROUTES_FILE`). */
  readonly routes: MapTileFile;
}

/**
 * The game's port: the index, the traffic's table of routes and each tile's layer fetched when wanted.
 *
 * The table has a method of its own, not a general `file(name)` (ADR-0115 B3c5c2, Interface Segregation): it is the
 * one file beside the index the game holds whole, and no reader of the tiles asks for another by name. Its digest
 * and size are the index's `routes`, and the port gives the table only when the file it got is that one: a table of
 * another bake would give the graph's nodes in the tiles the routes' indices of another city.
 */
export interface MapTilePort {
  index(): Promise<MapTileIndex>;
  /** A layer of the tile, its parsed JSON, asked for after `index`; rejects when it cannot be had or is not the file the index lists (ADR-0115 B3c8d2). */
  load(id: MapTileId, layer: MapTileLayer): Promise<unknown>;
  /** The traffic's table of routes (`MAP_TRAFFIC_ROUTES_FILE`), its parsed JSON, asked for after `index`; rejects when it cannot be had or is not the index's `routes`. */
  routes(): Promise<unknown>;
}

/** The same over the disk, for tests and tools, which build the world without waiting. */
export interface MapTileSyncPort {
  index(): MapTileIndex;
  load(id: MapTileId, layer: MapTileLayer): unknown;
  routes(): unknown;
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

/** Distance from (x, z) to a tile's nearest chunk (0 inside one). */
export const mapTileReach = (tile: MapTileEntry, x: number, z: number): number => Math.min(...tile.chunks.map((c) => reach(c.bounds, x, z)));

/**
 * The tiles to hold round (x, z), given those held now (ADR-0115 B3c), in index order: a tile comes in
 * once a chunk of it is within `radius`, and a held one stays until none is within `keep`, so a player
 * on the line does not load and drop it by turns (hysteresis, as the streamer's and the scenery's rings).
 */
export const mapTilesHeld = (index: MapTileIndex, x: number, z: number, held: ReadonlySet<MapTileId>, radius = MAP_TILE_DRAW_RADIUS, keep = MAP_TILE_DRAW_UNLOAD_RADIUS): MapTileId[] =>
  index.tiles.filter((t) => mapTileReach(t, x, z) <= (held.has(t.id) ? keep : radius)).map((t) => t.id);

/** A file of another format is an error: the reader names both versions. */
export const checkMapTileFormat = (format: unknown, what: string): void => {
  if (format !== MAP_TILE_FORMAT) throw new Error(`${what}: map tile format ${String(format)}, this game reads ${MAP_TILE_FORMAT}`);
};
