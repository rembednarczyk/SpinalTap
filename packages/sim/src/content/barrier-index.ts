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
/**
 * A cell holds the barriers whose line comes within this of it (m): half a patrol car's diagonal, the 0.3 m it keeps beside it
 * (`police-solids.ts`) and half a city wall's 0.9 m.
 */
const REACH = 3.5;

const cells = new TileMemo<string, readonly FurniturePiece[]>();

/** The barriers' pieces that may stand within 3 m of (x, z), and some further. */
export const barrierPiecesNear = (x: number, z: number): readonly FurniturePiece[] => {
  const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
  const key = `${cx}:${cz}`;
  const known = cells.get(key);
  if (known) return known;
  const ids = streetChunksNear({ minX: cx * CELL, maxX: (cx + 1) * CELL, minZ: cz * CELL, maxZ: (cz + 1) * CELL }, REACH);
  const pieces = barriersNear(ids, (cx + 0.5) * CELL, (cz + 0.5) * CELL, CELL / 2 + REACH).flatMap((item): FurniturePiece[] => {
    const prism = barrierPrism(item);
    return prism ? [{ x: item.x, z: item.z, r: Math.max(...prism.points.map((p) => Math.hypot(p.x, p.z))), item, prisms: [prism] }] : [];
  });
  cells.set(key, pieces, chunksOfIds(ids));
  return pieces;
};
