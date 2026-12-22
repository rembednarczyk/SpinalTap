import type { StreetPropItem } from "@seki/core";
import type { PrismDef } from "../world/prism";
import { bodyPrisms, distanceToPiece, furniturePrisms } from "./lublin/furniture";
import { streetChunksNear, streetPiecesIn } from "./street-props";
import { TileMemo, chunksOfIds, ownChunk } from "./lublin/tile-memo";

/**
 * The game's solid street furniture (ADR-0050) bucketed by 16 m, for the content tables that
 * keep clear of it (the crowd's routes and places). Each piece with its footprint circle. Two
 * indexes: the map's pieces (`furnitureRadius`, the room the layout keeps: parked cars, barriers,
 * the scan) and every solid a body meets, the body-only ones of G-1036 too, for the crowd.
 */

export interface FurniturePiece {
  readonly x: number;
  readonly z: number;
  /** Radius of the circle round the footprint. */
  readonly r: number;
  readonly item: StreetPropItem;
  /** Its solids' footprints, made once (ADR-0114 E1c): the map's index the furniture's (`furniturePrisms`), the body index's the body-only ones too. */
  readonly prisms: readonly PrismDef[];
}

const CELL = 16;
/** The farthest corner of the prisms from the piece's foot (`furnitureRadius` of its prisms), 0 without one. */
const radiusOf = (prisms: readonly PrismDef[]): number => {
  let r = 0;
  for (const p of prisms) for (const q of p.points) r = Math.max(r, Math.hypot(q.x, q.z));
  return r;
};
/**
 * A chunk's pieces in one 16 m cell in both indexes, made when the cell is first read (ADR-0115 B3c6d1e step 3): the
 * pieces of the chunk standing in the cell (`streetPiecesIn`), each made alone, so a query reads the chunks round its
 * cells and no piece of theirs further off. Before, a cell made its chunks' every piece.
 */
const chunkCells = new TileMemo<string, { readonly map: readonly FurniturePiece[]; readonly body: readonly FurniturePiece[] }>();
const chunkCell = (id: string, cx: number, cz: number): { readonly map: readonly FurniturePiece[]; readonly body: readonly FurniturePiece[] } => {
  const key = `${id}@${cx}:${cz}`;
  const known = chunkCells.get(key);
  if (known) return known;
  const map: FurniturePiece[] = [];
  const body: FurniturePiece[] = [];
  // One set of footprints for both indexes (the verifier's review of #1339): the body index takes
  // the map's prisms with the body-only ones after them, as `solidPrisms` lays them, and the very
  // piece where a body meets nothing more. Both indexes held 16.2 MB on 4.12 with a set each, 8.8 MB so.
  // The cell closed, its pieces by the cell of their point: one on the cell's far edge is the next cell's.
  for (const item of streetPiecesIn(id, { minX: cx * CELL, maxX: (cx + 1) * CELL, minZ: cz * CELL, maxZ: (cz + 1) * CELL })) {
    if (Math.floor(item.x / CELL) !== cx || Math.floor(item.z / CELL) !== cz) continue;
    const prisms = furniturePrisms(item);
    const r = radiusOf(prisms);
    const piece = r > 0 ? { x: item.x, z: item.z, r, item, prisms } : null;
    if (piece) map.push(piece);
    const only = bodyPrisms(item);
    if (only.length === 0) {
      if (piece) body.push(piece);
      continue;
    }
    const solid = [...prisms, ...only];
    const br = radiusOf(solid);
    if (br > 0) body.push({ x: item.x, z: item.z, r: br, item, prisms: solid });
  }
  const cell = { map, body };
  // Gone with the chunk's content (ADR-0115 B3c8b), made afresh once it is back.
  chunkCells.set(key, cell, ownChunk(id));
  return cell;
};

/**
 * A cell of both indexes (ADR-0115): the lists of the chunks it meets, in table order, each piece
 * in its chunk's order, as the whole city's pass over its chunks filled it. A piece stands inside
 * its chunk's rectangle, so a chunk that does not meet the cell has none in it.
 */
const merged = new TileMemo<string, { readonly map: readonly FurniturePiece[]; readonly body: readonly FurniturePiece[] }>();
const cellAt = (cx: number, cz: number): { readonly map: readonly FurniturePiece[]; readonly body: readonly FurniturePiece[] } => {
  const key = `${cx}:${cz}`;
  const known = merged.get(key);
  if (known) return known;
  const ids = streetChunksNear({ minX: cx * CELL, maxX: (cx + 1) * CELL, minZ: cz * CELL, maxZ: (cz + 1) * CELL });
  const cell = { map: ids.flatMap((id) => chunkCell(id, cx, cz).map), body: ids.flatMap((id) => chunkCell(id, cx, cz).body) };
  merged.set(key, cell, chunksOfIds(ids));
  return cell;
};

const near = (index: "map" | "body", x: number, z: number): FurniturePiece[] => {
  const out: FurniturePiece[] = [];
  const cx = Math.floor(x / CELL);
  const cz = Math.floor(z / CELL);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) out.push(...cellAt(cx + dx, cz + dz)[index]);
  return out;
};

const clearance = (pieces: readonly FurniturePiece[], x: number, z: number): number => {
  let best = Infinity;
  for (const f of pieces) if (Math.hypot(f.x - x, f.z - z) - f.r < best) best = Math.min(best, distanceToPiece(f.item, x, z, f.prisms));
  return best;
};

/**
 * The pieces in the cells round (x, z): every piece within 16 m, and some further. Not core's
 * `SpatialHash`: the answer is the 3 x 3 cells round the point's, not a box round it, and the
 * further pieces it takes in (a big footprint 17 m off) count in the clearance, so a box query
 * would change the tables.
 */
export const furnitureNear = (x: number, z: number): FurniturePiece[] => near("map", x, z);

/** Distance from (x, z) to the nearest solid footprint of the map's furniture (0 inside; Infinity with none within 16 m). */
export const furnitureClearance = (x: number, z: number): number => clearance(furnitureNear(x, z), x, z);

/** `furnitureClearance` without the pieces `skip` picks: a low wall's lamps, which stand on it (G-1122). */
export const furnitureClearanceWithout = (x: number, z: number, skip: (item: StreetPropItem) => boolean): number =>
  clearance(furnitureNear(x, z).filter((f) => !skip(f.item)), x, z);

/** Every solid a body meets round (x, z), the body-only ones too (G-1036): what the crowd walks round. */
export const bodyNear = (x: number, z: number): FurniturePiece[] => near("body", x, z);

/** Distance from (x, z) to the nearest solid a body meets (0 inside; Infinity with none within 16 m). */
export const bodyClearance = (x: number, z: number): number => clearance(bodyNear(x, z), x, z);
