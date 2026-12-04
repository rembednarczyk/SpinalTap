import type { StreetPropItem } from "@seki/core";
import type { PrismDef } from "../world/prism";
import { bodyPrisms, distanceToPiece, furniturePrisms } from "./lublin/furniture";
import { WORLD_STREET_PROPS } from "./street-props";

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
type Cells = Map<string, FurniturePiece[]>;
const add = (cells: Cells, piece: FurniturePiece): void => {
  const key = `${Math.floor(piece.x / CELL)}:${Math.floor(piece.z / CELL)}`;
  const list = cells.get(key);
  if (list) list.push(piece);
  else cells.set(key, [piece]);
};
/** The farthest corner of the prisms from the piece's foot (`furnitureRadius` of its prisms), 0 without one. */
const radiusOf = (prisms: readonly PrismDef[]): number => {
  let r = 0;
  for (const p of prisms) for (const q of p.points) r = Math.max(r, Math.hypot(q.x, q.z));
  return r;
};
const cells: Cells = new Map();
const bodyCells: Cells = new Map();
// One set of footprints for both indexes (the verifier's review of #1339): the body index takes
// the map's prisms with the body-only ones after them, as `solidPrisms` lays them, and the very
// piece where a body meets nothing more. Both indexes held 16.2 MB on 4.12 with a set each, 8.8 MB so.
for (const items of Object.values(WORLD_STREET_PROPS)) {
  for (const item of items) {
    const prisms = furniturePrisms(item);
    const r = radiusOf(prisms);
    const piece = r > 0 ? { x: item.x, z: item.z, r, item, prisms } : null;
    if (piece) add(cells, piece);
    const only = bodyPrisms(item);
    if (only.length === 0) {
      if (piece) add(bodyCells, piece);
      continue;
    }
    const solid = [...prisms, ...only];
    const br = radiusOf(solid);
    if (br > 0) add(bodyCells, { x: item.x, z: item.z, r: br, item, prisms: solid });
  }
}

const near = (index: Cells, x: number, z: number): FurniturePiece[] => {
  const out: FurniturePiece[] = [];
  const cx = Math.floor(x / CELL);
  const cz = Math.floor(z / CELL);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) out.push(...(index.get(`${cx + dx}:${cz + dz}`) ?? []));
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
export const furnitureNear = (x: number, z: number): FurniturePiece[] => near(cells, x, z);

/** Distance from (x, z) to the nearest solid footprint of the map's furniture (0 inside; Infinity with none within 16 m). */
export const furnitureClearance = (x: number, z: number): number => clearance(furnitureNear(x, z), x, z);

/** Every solid a body meets round (x, z), the body-only ones too (G-1036): what the crowd walks round. */
export const bodyNear = (x: number, z: number): FurniturePiece[] => near(bodyCells, x, z);

/** Distance from (x, z) to the nearest solid a body meets (0 inside; Infinity with none within 16 m). */
export const bodyClearance = (x: number, z: number): number => clearance(bodyNear(x, z), x, z);
