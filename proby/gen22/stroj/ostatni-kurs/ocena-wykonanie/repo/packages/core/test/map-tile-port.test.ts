import { describe, expect, it } from "vitest";
import {
  MAP_TILE_DRAW_RADIUS,
  MAP_TILE_DRAW_UNLOAD_RADIUS,
  MAP_TILE_FORMAT,
  MAP_TILE_LAYERS,
  MAP_TILE_LOAD_RADIUS,
  MAP_TILE_SIZE,
  MAP_TILE_UNLOAD_RADIUS,
  SCENERY_FAR_UNLOAD_RADIUS,
  type MapTileIndex,
  type MapTilePort,
  type MapTileSyncPort,
  checkMapTileFormat,
  mapTileAt,
  mapTileId,
  mapTileReach,
  mapTilesHeld,
  mapTilesWithin,
} from "../src";

const FILES = { chunks: { sha256: "a", bytes: 1 }, props: { sha256: "b", bytes: 2 }, map: { sha256: "c", bytes: 3 }, traffic: { sha256: "d", bytes: 4 } };

/** Two tiles: one chunk west of the origin, two chunks east of it (one reaching into the next square). */
const INDEX: MapTileIndex = {
  format: MAP_TILE_FORMAT,
  tileSize: MAP_TILE_SIZE,
  tiles: [
    { id: "-1_0", chunks: [{ id: "w", bounds: { minX: -200, maxX: -20, minZ: 0, maxZ: 200 }, order: 0 }], layers: FILES },
    {
      id: "0_0",
      chunks: [
        { id: "e", bounds: { minX: 0, maxX: 200, minZ: 0, maxZ: 200 }, order: 1 },
        { id: "far", bounds: { minX: 150, maxX: 360, minZ: 0, maxZ: 200 }, order: 2 },
      ],
      layers: FILES,
    },
  ],
  routes: { sha256: "e", bytes: 5 },
};

describe("MapTilePort (ADR-0114 E0)", () => {
  it("puts a point in the tile of its 256 m square, west and south of the origin too", () => {
    expect(mapTileAt(0, 0)).toEqual({ col: 0, row: 0 });
    expect(mapTileAt(255.9, 511)).toEqual({ col: 0, row: 1 });
    expect(mapTileAt(-0.1, -256)).toEqual({ col: -1, row: -1 });
    expect(mapTileId(-1, 0)).toBe("-1_0");
  });

  it("loads past the streamer's unload radius and unloads a quarter tile further", () => {
    expect(MAP_TILE_LOAD_RADIUS).toBeGreaterThan(44);
    expect(MAP_TILE_UNLOAD_RADIUS).toBe(MAP_TILE_LOAD_RADIUS + 64);
  });

  it("picks the tiles by their chunks' bounds, not by the grid", () => {
    // 10 m west of the eastern tile's first chunk: both tiles (the western chunk ends 10 m away).
    expect(mapTilesWithin(INDEX, -10, 100, 30)).toEqual(["-1_0", "0_0"]);
    expect(mapTilesWithin(INDEX, -10, 100, 5)).toEqual([]);
    // In the next square east, only the chunk reaching into it holds its tile.
    expect(mapTilesWithin(INDEX, 300, 100, 0)).toEqual(["0_0"]);
    expect(mapTilesWithin(INDEX, 500, 500, 100)).toEqual([]);
  });

  it("holds for drawing every tile of a chunk the scenery's far ring holds, and lets it go a quarter tile further (ADR-0115 B3c)", () => {
    expect(MAP_TILE_DRAW_RADIUS).toBe(SCENERY_FAR_UNLOAD_RADIUS);
    expect(MAP_TILE_DRAW_RADIUS).toBe(1564);
    expect(MAP_TILE_DRAW_UNLOAD_RADIUS).toBe(MAP_TILE_DRAW_RADIUS + 64);
  });

  it("takes a tile in within the radius and keeps a held one until past the unload radius", () => {
    const none = new Set<string>();
    // 40 m west of the western chunk: in with a 50 m radius, not with 30 m.
    expect(mapTileReach(INDEX.tiles[0]!, -240, 100)).toBe(40);
    expect(mapTilesHeld(INDEX, -240, 100, none, 50, 70)).toEqual(["-1_0"]);
    expect(mapTilesHeld(INDEX, -240, 100, none, 30, 70)).toEqual([]);
    // Held, it stays between the two radii and goes past the second.
    expect(mapTilesHeld(INDEX, -240, 100, new Set(["-1_0"]), 30, 70)).toEqual(["-1_0"]);
    expect(mapTilesHeld(INDEX, -300, 100, new Set(["-1_0"]), 30, 70)).toEqual([]);
    // A tile's nearest chunk counts: the eastern tile's second chunk reaches 360 m.
    expect(mapTileReach(INDEX.tiles[1]!, 400, 100)).toBe(40);
    expect(mapTilesHeld(INDEX, 400, 100, new Set(["-1_0", "0_0"]), 30, 50)).toEqual(["0_0"]);
    // The game's radii by default.
    expect(mapTilesHeld(INDEX, -200 - MAP_TILE_DRAW_RADIUS, 100, none)).toEqual(["-1_0"]);
    expect(mapTilesHeld(INDEX, -201 - MAP_TILE_DRAW_RADIUS, 100, none)).toEqual([]);
    expect(mapTilesHeld(INDEX, -200 - MAP_TILE_DRAW_UNLOAD_RADIUS, 100, new Set(["-1_0"]))).toEqual(["-1_0"]);
    expect(mapTilesHeld(INDEX, -201 - MAP_TILE_DRAW_UNLOAD_RADIUS, 100, new Set(["-1_0"]))).toEqual([]);
  });

  it("refuses a format it does not read, naming both versions", () => {
    expect(() => checkMapTileFormat(MAP_TILE_FORMAT, "index")).not.toThrow();
    expect(() => checkMapTileFormat(2, "map/index.json")).toThrow(`map/index.json: map tile format 2, this game reads ${MAP_TILE_FORMAT}`);
  });

  it("has the game's port and the tests' port over the same files, a layer each", async () => {
    expect(MAP_TILE_LAYERS).toEqual(["chunks", "props", "map", "traffic"]);
    const files = new Map<string, unknown>([["0_0/props", { format: MAP_TILE_FORMAT }]]);
    const sync: MapTileSyncPort = { index: () => INDEX, load: (id, layer) => files.get(`${id}/${layer}`), routes: () => ({ format: MAP_TILE_FORMAT, routes: [] }) };
    const game: MapTilePort = { index: async () => sync.index(), load: async (id, layer) => sync.load(id, layer), routes: async () => sync.routes() };
    expect(await game.index()).toBe(INDEX);
    expect(await game.routes()).toEqual({ format: MAP_TILE_FORMAT, routes: [] });
    expect(await game.load("0_0", "props")).toEqual({ format: MAP_TILE_FORMAT });
    expect(await game.load("0_0", "chunks")).toBeUndefined();
  });
});
