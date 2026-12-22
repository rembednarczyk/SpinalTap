import { type MapTileBounds, mapTileAt } from "../ports/map-tile-port";

/**
 * Fixed id slots per map tile (ADR-0115 point 3). Pattern: Hi/Lo id allocation (Fowler, PoEAA;
 * NHibernate's hilo), where the "hi" is not handed out as the game runs but follows from the tile's
 * column and row, so it is the same on every machine and after any tile is added; gaps in the
 * numbering are allowed. Unreal's World Partition keys its cells by their place on the grid alike.
 */

/** Tiles from -64 to 63 on each axis: 32 × 32 km round the origin (Lublin reaches some 10 km). */
export const TILE_GRID_HALF = 64;

/** The slot of the tile at a column and row, 0 to 16 383 row by row; an error off the grid. */
export const tileSlot = (col: number, row: number): number => {
  const on = (v: number) => Number.isInteger(v) && v >= -TILE_GRID_HALF && v < TILE_GRID_HALF;
  if (!on(col) || !on(row)) throw new Error(`map tile ${col}_${row} is off the id grid, columns and rows ${-TILE_GRID_HALF} to ${TILE_GRID_HALF - 1} (ADR-0115)`);
  return (row + TILE_GRID_HALF) * 2 * TILE_GRID_HALF + (col + TILE_GRID_HALF);
};

/** The column and row of a slot (`tileSlot` backwards). */
export const tileOfSlot = (slot: number): { readonly col: number; readonly row: number } => ({
  col: (slot % (2 * TILE_GRID_HALF)) - TILE_GRID_HALF,
  row: Math.floor(slot / (2 * TILE_GRID_HALF)) - TILE_GRID_HALF,
});

/** The tile a chunk is filed in: the one under the centre of its bounds, as `pnpm osm:build` files it (ADR-0114). */
export const tileOfBounds = (b: MapTileBounds): { readonly col: number; readonly row: number } => mapTileAt((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2);

/**
 * The entities of the tiles' chunks (ADR-0115 point 3, commit 7): `TILE_ENTITY_BASE + slot × TILE_ENTITY_SPAN + local`,
 * above every id of the old schemes (the allocator's, the crowd's, the street's, the rooms', the traffic's
 * and the scenery's off the tiles, all under 100 000 000) and below every view of a tile (`TILE_VIEW_BASE`):
 * the last tile's last entity is 427 679 999.
 */
export const TILE_ENTITY_BASE = 100_000_000;
/** Ids per tile for its entities: its content's from 0, its crowd's from `TILE_CONTENT_SPAN`. */
export const TILE_ENTITY_SPAN = 20_000;
/** Local ids 0 to 15 999 of a tile are its content's (solids, characters, street, rooms, devices, metro); a tile of the index uses less than half (a test checks each). */
export const TILE_CONTENT_SPAN = 16_000;

/** The id of a tile's `local`-th entity; null past the tile's span (that entity stays out). */
export const tileEntityId = (slot: number, local: number): number | null =>
  Number.isInteger(local) && local >= 0 && local < TILE_ENTITY_SPAN ? TILE_ENTITY_BASE + slot * TILE_ENTITY_SPAN + local : null;

/** The scenery's views of the tiles' chunks: `TILE_VIEW_BASE + slot × TILE_VIEW_SPAN + local`, above every entity's id. */
export const TILE_VIEW_BASE = 1_000_000_000;
/** Ids per tile for its views; a tile of the index uses less than half of them (a test checks each). */
export const TILE_VIEW_SPAN = 10_000;

/** The id of a tile's `local`-th view; null past the tile's span (that view stays out). */
export const tileViewId = (slot: number, local: number): number | null => (Number.isInteger(local) && local >= 0 && local < TILE_VIEW_SPAN ? TILE_VIEW_BASE + slot * TILE_VIEW_SPAN + local : null);
