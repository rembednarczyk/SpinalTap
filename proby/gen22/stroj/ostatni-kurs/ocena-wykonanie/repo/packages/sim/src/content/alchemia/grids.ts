/**
 * The map's terrain grids under Alchemia's terraces and the Arkady (ADR-0115 B3c5c3b, the curator's W6): each chunk's
 * grid origin and cell as its tile's terrain has them. The pads laid on a grid's points (T0's line, T2's arcade points)
 * are known from these before the tiles are in, so loading the modules reads no chunk, and every chunk's terrain finds
 * them by their rectangles without reading the Arkady's. Data baked by hand (Unity's and Unreal's baked level data,
 * read in the game): `alchemia-grids.test.ts` reads the tiles' grids and fails, naming the chunk, when an import
 * changes one; a chunk a pad needs that is not here fails when the module loads.
 */
export interface GridFrame {
  readonly originX: number;
  readonly originZ: number;
  readonly cell: number;
}

export const ALCHEMIA_GRIDS: Readonly<Record<string, GridFrame>> = {
  "krakowskie-2-1": { originX: 240, originZ: -20, cell: 2.5 },
  "stare-miasto-0-1": { originX: 460, originZ: -40, cell: 2.5 },
};

/** The grid of chunk `id`, or an error naming it and the fix. */
export const alchemiaGrid = (id: string): GridFrame => {
  const g = ALCHEMIA_GRIDS[id];
  if (!g) throw new Error(`chunk ${id}: its terrain's grid is not in ALCHEMIA_GRIDS (alchemia/grids.ts), add it as its tile has it`);
  return g;
};
