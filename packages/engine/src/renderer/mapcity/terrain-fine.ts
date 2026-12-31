import type { TerrainGrid } from "@seki/core";
import type { MeshSink, Rgba, Vec } from "../mesh-sink";
import { type P2, clipConvex } from "./polygon";
import { face, vertex } from "./sink-ops";

/**
 * A cell of the terrain with finer heights of its own (G-849, `FineCells`), drawn in its parts, each
 * cut corner to corner as the grid's other cells are. Its points on an edge shared with a plain cell lie on that
 * cell's edge, so the two meet with no gap.
 */
export const planFineCell = (sink: MeshSink, grid: TerrainGrid, col: number, row: number, h: (x: number, z: number) => number, normal: (x: number, z: number) => Vec, color: Rgba, meta: readonly [number, number]): void => {
  const parts = grid.fine?.parts ?? 1;
  const n = parts + 1;
  const side = grid.cell / parts;
  const up = { x: 0, y: 1, z: 0 };
  const idx = Array.from({ length: n * n }, (_, k) => {
    const x = grid.originX + (col * parts + (k % n)) * side;
    const z = grid.originZ + (row * parts + Math.floor(k / n)) * side;
    return vertex(sink, { x, y: h(x, z), z }, normal(x, z), color, [x, z], meta);
  });
  for (let j = 0; j < parts; j++) {
    for (let i = 0; i < parts; i++) {
      const [a, b, c, d] = [idx[j * n + i]!, idx[j * n + i + 1]!, idx[(j + 1) * n + i + 1]!, idx[(j + 1) * n + i]!];
      face(sink, a, b, c, up);
      face(sink, a, c, d, up);
    }
  }
};

/**
 * The terrains' cells with finer heights as the drape cuts them, on its world grid of `cell`: laid
 * straight across such a cell, a lawn or a path let the terrain's own finer points up through it
 * (0.28 m by the castle's stairs, G-849).
 */
export interface DrapeFine {
  /** The parts a side of the drape's cell (i, k) is cut into, or none: the cell is laid whole. */
  readonly at: (i: number, k: number) => number | undefined;
}

/** A small integer for a cell of the drape's grid, up to 37 km from the origin. */
const cellKey = (i: number, k: number): number => (i + 1.5e4) * 3e4 + k + 1.5e4;

/** The drape's finer cells from the terrains' grids; null where none has any finer than `cell`. */
export const drapeFine = (grids: Iterable<TerrainGrid>, cell: number): DrapeFine | null => {
  const cells = new Map<number, number>();
  for (const g of grids) {
    // Parts of the drape's cell and its cells across the grid's: 1.25 m parts of a 2.5 m or a 5 m cell cut the 2.5 m drape in two.
    const parts = Math.round((cell * (g.fine?.parts ?? 0)) / g.cell);
    if (parts < 2) continue;
    // A grid of 1.25 m has two cells a side in one of the drape's: either makes it finer.
    const across = Math.max(1, Math.round(g.cell / cell));
    for (const own of g.fine?.cells.keys() ?? []) {
      const [col, row] = [own % (g.cols - 1), Math.floor(own / (g.cols - 1))];
      const [i0, k0] = [Math.floor((g.originX + col * g.cell) / cell + 1e-6), Math.floor((g.originZ + row * g.cell) / cell + 1e-6)];
      for (let q = 0; q < across; q++) for (let p = 0; p < across; p++) cells.set(cellKey(i0 + p, k0 + q), parts);
    }
  }
  return cells.size > 0 ? { at: (i, k) => cells.get(cellKey(i, k)) } : null;
};

/** The pieces of the convex `poly` in the `parts` x `parts` squares of side `side` from the corner (x0, z0), each with its square's corner. */
export const eachPart = (poly: readonly P2[], x0: number, z0: number, side: number, parts: number, put: (piece: readonly P2[], x: number, z: number) => void): void => {
  for (let p = 0; p < parts; p++) {
    const [west, east] = [x0 + p * side, x0 + (p + 1) * side];
    const strip = clipConvex(clipConvex(poly, (a) => a.x - west, (a) => ({ x: west, z: a.z })), (a) => east - a.x, (a) => ({ x: east, z: a.z }));
    for (let q = 0; q < parts; q++) {
      const [south, north] = [z0 + q * side, z0 + (q + 1) * side];
      put(clipConvex(clipConvex(strip, (a) => a.z - south, (a) => ({ x: a.x, z: south })), (a) => north - a.z, (a) => ({ x: a.x, z: north })), west, south);
    }
  }
};
