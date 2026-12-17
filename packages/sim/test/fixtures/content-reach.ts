import type { MapTileEntry, MapTileId } from "@seki/core";
import { vi } from "vitest";
import { type LublinTables, setLublinTables } from "../../src/content/lublin/tile-slot";
import type * as WorldMap from "../../src/content/world-map";
import type * as Crowd from "../../src/content/crowd";
import type * as Activity from "../../src/content/activity-spots";
import type * as StreetProps from "../../src/content/street-props";
import type * as Terrain from "../../src/content/lublin/terrain";
import { RENDERER_READ_REACH } from "../../src/content/lublin/tiles";
import { INDEX } from "./tile-registry";

/**
 * What a tile's content reads of the other tiles (ADR-0115 B3c6d1d), for the baked table of it: in a module graph of its
 * own over the city's tables, each chunk of another tile notes a read of anything past its id, district and bounds (the
 * `map` layer's part, held for the whole city), and so does its row of the furniture, both answering as the city; then
 * the content of each chunk of the tile is asked for whole: its props, street, rooms, terrain and decks, its crowd's
 * spots and lanes and share, its passers-by's spots, the ground over it every `STEP` m, and the game's readers at each
 * thing on it (`clearOfGame`, `groundY`) with the thing's height. `bySpot` is not among them (ADR-0115 B3c6d1e step 4): only the barriers' cuts
 * read it, and those are baked (`barrier-cuts.generated.ts`). The tiles read, in the index's order, the tile's own left
 * out. Pattern: a build system's recorded dependencies (the depfiles of Make and Ninja: what a step read, written as it ran).
 */

const INDEX_KEYS = new Set(["id", "district", "bounds"]);
const TILE_OF = new Map(INDEX.tiles.flatMap((t) => t.chunks.map((c) => [c.id, t.id] as const)));
/** The grid the ground over a chunk is asked on, in m. */
const STEP = 6;

/** The tables with each chunk and row of the furniture of a tile not `own` (any, for none) noting its tile in `read` when read. */
const spied = (city: LublinTables, own: MapTileId | undefined, read: Set<MapTileId>): LublinTables => {
  const other = (id: unknown): MapTileId | undefined => (typeof id === "string" && TILE_OF.has(id) && TILE_OF.get(id) !== own ? TILE_OF.get(id) : undefined);
  const note = (tile: MapTileId | undefined): void => void (tile !== undefined && read.add(tile));
  const chunks = city.chunks.map((c) => {
    const tile = other(c.id);
    if (tile === undefined) return c;
    const past = (key: string | symbol): void => void (typeof key === "string" && !INDEX_KEYS.has(key) && read.add(tile));
    return new Proxy(c, {
      get: (t, key, r) => (past(key), Reflect.get(t, key, r) as unknown),
      has: (t, key) => (past(key), Reflect.has(t, key)),
      ownKeys: (t) => (read.add(tile), Reflect.ownKeys(t)),
    });
  });
  // The furniture's keys are every tile's.
  const everyTile = (): void => INDEX.tiles.forEach((t) => t.id !== own && read.add(t.id));
  const props = new Proxy(city.props, {
    get: (t, key, r) => (note(other(key)), Reflect.get(t, key, r) as unknown),
    has: (t, key) => (note(other(key)), Reflect.has(t, key)),
    ownKeys: (t) => (everyTile(), Reflect.ownKeys(t)),
    getOwnPropertyDescriptor: (t, key) => (note(other(key)), Reflect.getOwnPropertyDescriptor(t, key)),
  });
  return { ...city, chunks, props };
};

/**
 * The other tiles with a chunk within `reach` m (along either axis) of a chunk of `tile`: what the renderer reads round a
 * chunk it draws (`RENDERER_READ_REACH`, G-1333), in the index's order.
 */
const drawnReads = (city: LublinTables, tile: MapTileEntry, reach: number): MapTileId[] => {
  const own = new Set(tile.chunks.map((c) => c.id));
  const mine = city.chunks.filter((c) => own.has(c.id)).map((c) => c.bounds);
  const near = new Set(
    city.chunks
      .filter((k) => !own.has(k.id) && mine.some((b) => Math.max(0, b.minX - k.bounds.maxX, k.bounds.minX - b.maxX, b.minZ - k.bounds.maxZ, k.bounds.minZ - b.maxZ) <= reach))
      .map((k) => TILE_OF.get(k.id)),
  );
  return INDEX.tiles.filter((t) => t.id !== tile.id && near.has(t.id)).map((t) => t.id);
};

/** The other tiles the content of `tile` reads, in the index's order; the city's tables in the slot again after. */
export const contentReads = (city: LublinTables, tile: MapTileEntry): Promise<MapTileId[]> =>
  chunkReads(
    city,
    tile.id,
    tile.chunks.map((c) => c.id),
  );

/**
 * The tiles the content of the chunks `ids` reads besides `own`'s (none: a chunk off the tiles, W-3's, Trasa
 * Podziemna's, ADR-0115 B3c8d3b), in the index's order; the city's tables in the slot again after.
 */
export const chunkReads = async (city: LublinTables, own: MapTileId | undefined, ids: readonly string[]): Promise<MapTileId[]> => {
  const read = new Set<MapTileId>();
  setLublinTables(spied(city, own, read));
  vi.resetModules();
  try {
    const { WORLD_CHUNKS } = (await import("../../src/content/world-map")) as typeof WorldMap;
    const crowd = (await import("../../src/content/crowd")) as typeof Crowd;
    const { activitySpotsOf } = (await import("../../src/content/activity-spots")) as typeof Activity;
    const { clearOfGame } = (await import("../../src/content/street-props")) as typeof StreetProps;
    const { groundY } = (await import("../../src/content/lublin/terrain")) as typeof Terrain;
    for (const id of ids) {
      const c = WORLD_CHUNKS.find((k) => k.id === id)!;
      const b = c.bounds;
      void [c.terrain, c.decks, crowd.crowdSpotsOf(id), crowd.crowdLanesOf(id), crowd.CROWD_CHUNKS[id], activitySpotsOf(id)];
      for (let x = b.minX + STEP / 2; x < b.maxX; x += STEP) for (let z = b.minZ + STEP / 2; z < b.maxZ; z += STEP) groundY(x, z);
      // The height of each thing too, read on first use (ADR-0115 B3c6d1e step 6: a scene's props, a piece of furniture).
      for (const { center: p } of [...c.props, ...(c.street ?? []), ...(c.rooms ?? [])]) void [clearOfGame(p.x, p.z, 0.6), groundY(p.x, p.z), p.y];
    }
  } finally {
    setLublinTables(city);
    vi.resetModules();
  }
  return INDEX.tiles.filter((t) => read.has(t.id)).map((t) => t.id);
};

/** A tile's row of `CONTENT_REACH`: what its content reads and what the renderer reads round its chunks (G-1333), in the index's order. */
export const tileRow = async (city: LublinTables, tile: MapTileEntry): Promise<MapTileId[]> => {
  const both = new Set([...(await contentReads(city, tile)), ...drawnReads(city, tile, RENDERER_READ_REACH)]);
  return INDEX.tiles.filter((t) => both.has(t.id)).map((t) => t.id);
};
