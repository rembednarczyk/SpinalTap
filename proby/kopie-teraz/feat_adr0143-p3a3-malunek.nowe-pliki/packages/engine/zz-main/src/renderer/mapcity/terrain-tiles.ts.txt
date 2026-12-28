import { type EntityId, tileOfBounds } from "@seki/core";
import type { Mesh } from "../../babylon";
import type { Box2 } from "./polygon";
import type { TerrainEntry } from "./terrain-index";

/**
 * The terrain drawn one mesh per map tile (ADR-0115), its chunks' grids in it: a frame pays the colour pass and the
 * line art's G-buffer once per tile in view, not per chunk. Per chunk, Podwale's tile took the building site at
 * Zielona 5A past its budget of draw calls (ADR-0114, 17.12); the tiles of two chunks in that frame give back as many.
 */

/** The map tile a terrain is filed in (`col_row`): the one under the centre of its grid, as its chunk is. */
export const terrainTile = (t: TerrainEntry): string => {
  const { col, row } = tileOfBounds(t.bounds);
  return `${col}_${row}`;
};

/** A terrain left: its tile's mesh goes, and the tile's other terrains build it again at the next `buildTerrainTiles`. */
export const dropTerrainTile = (terrains: ReadonlyMap<EntityId, TerrainEntry>, gone: TerrainEntry): void => {
  const tile = terrainTile(gone);
  const same = [gone, ...[...terrains.values()].filter((t) => terrainTile(t) === tile)];
  for (const m of new Set(same.map((t) => t.mesh))) m?.dispose(false, false);
  for (const t of same) t.mesh = null;
};

const byTile = (terrains: ReadonlyMap<EntityId, TerrainEntry>): Map<string, [EntityId, TerrainEntry][]> => {
  const out = new Map<string, [EntityId, TerrainEntry][]>();
  for (const [id, t] of terrains) {
    const tile = terrainTile(t);
    const list = out.get(tile);
    if (list) list.push([id, t]);
    else out.set(tile, [[id, t]]);
  }
  return out;
};

/**
 * Builds the mesh of every tile with a terrain still without one (a chunk came in: the tile's mesh is made again with
 * it), the tile's grids in the order of their ids. Returns whether any tile was built.
 */
export const buildTerrainTiles = (terrains: ReadonlyMap<EntityId, TerrainEntry>, build: (tile: string, grids: readonly TerrainEntry[]) => Mesh | null): boolean => {
  let built = false;
  for (const [tile, list] of byTile(terrains)) {
    if (list.every(([, t]) => t.mesh)) continue;
    for (const m of new Set(list.map(([, t]) => t.mesh))) m?.dispose(false, false);
    const mesh = build(
      tile,
      list.sort((a, b) => a[0] - b[0]).map(([, t]) => t),
    );
    for (const [, t] of list) t.mesh = mesh;
    built = true;
  }
  return built;
};

/** The tiles' terrain meshes, each once with the box round its grids (the interior mode, the stats). */
export const terrainTilePieces = (terrains: ReadonlyMap<EntityId, TerrainEntry>): { readonly bounds: Box2; readonly meshes: readonly (Mesh | null)[] }[] =>
  [...byTile(terrains).values()].map((list) => {
    const bs = list.map(([, t]) => t.bounds);
    const bounds = { minX: Math.min(...bs.map((b) => b.minX)), maxX: Math.max(...bs.map((b) => b.maxX)), minZ: Math.min(...bs.map((b) => b.minZ)), maxZ: Math.max(...bs.map((b) => b.maxZ)) };
    return { bounds, meshes: [list[0]![1].mesh] };
  });
