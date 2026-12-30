import type { TerrainGrid } from "@seki/core";
import type { MeshSink, Rgba, Vec } from "../mesh-sink";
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
