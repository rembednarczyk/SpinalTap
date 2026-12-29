import type { FurniturePiece } from "./furniture-index";
import { barrierPrism } from "./lublin/barriers";
import { TileMemo, chunksOfIds } from "./lublin/tile-memo";
import { streetChunksNear } from "./street-props";
import { barriersNear } from "./world-barriers";

/*
 * The map's solid barriers (its walls, fences and hedges, ADR-0077) as pieces with their footprints, bucketed by cell, as
 * `furniture-index.ts` has the furniture. A cell lays the barriers whose line comes near it and no others of their chunks.
 */

const CELL = 8;
/** A cell holds the pieces that reach within this of it (m): half a patrol car's diagonal and the room beside it. */
export const BARRIER_REACH = 3;
/** The thickest barrier's half (m), a city wall's: a piece reaches this far off its line. */
const HALF_THICK = 0.45;

const cells = new TileMemo<string, readonly FurniturePiece[]>();

/** The barriers' pieces that may stand within `BARRIER_REACH` of (x, z), and some further. */
export const barrierPiecesNear = (x: number, z: number): readonly FurniturePiece[] => {
  const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
  const key = `${cx}:${cz}`;
  const known = cells.get(key);
  if (known) return known;
  const reach = BARRIER_REACH + HALF_THICK;
  const ids = streetChunksNear({ minX: cx * CELL, maxX: (cx + 1) * CELL, minZ: cz * CELL, maxZ: (cz + 1) * CELL }, reach);
  const pieces = barriersNear(ids, (cx + 0.5) * CELL, (cz + 0.5) * CELL, CELL / 2 + reach).flatMap((item): FurniturePiece[] => {
    const prism = barrierPrism(item);
    return prism ? [{ x: item.x, z: item.z, r: Math.max(...prism.points.map((p) => Math.hypot(p.x, p.z))), item, prisms: [prism] }] : [];
  });
  cells.set(key, pieces, chunksOfIds(ids));
  return pieces;
};
