import { type TerrainGrid, terrainHeightAt } from "@seki/core";
import { describe, expect, it } from "vitest";
import { planTerrain } from "../src/renderer/mapcity/ground-plan";
import { MeshSink } from "../src/renderer/mesh-sink";

/** Terrain drawn with finer heights in some cells (G-849): `cell` m cells, 4 x 4 of them, two side by side in 2 x 2 parts. */
const gridOf = (cell: number): TerrainGrid => {
  const heights = Array.from({ length: 25 }, (_, i) => Math.sin(i * 1.3));
  const plain: TerrainGrid = { originX: 0, originZ: 0, cell, cols: 5, rows: 5, heights };
  const own = (c: number, r: number) => Array.from({ length: 9 }, (_, k) => terrainHeightAt(plain, (c + (k % 3) / 2) * cell, (r + Math.floor(k / 3) / 2) * cell) + (k === 4 ? 1 : 0));
  return { ...plain, fine: { parts: 2, cells: new Map([[1 * 4 + 1, own(1, 1)], [1 * 4 + 2, own(2, 1)]]) } };
};

const upTriangles = (sink: MeshSink) => {
  const p = (i: number) => ({ x: sink.positions[i * 3]!, y: sink.positions[i * 3 + 1]!, z: sink.positions[i * 3 + 2]! });
  const out: { a: ReturnType<typeof p>; b: ReturnType<typeof p>; c: ReturnType<typeof p>; area: number }[] = [];
  for (let i = 0; i + 2 < sink.indices.length; i += 3) {
    const [a, b, c] = [p(sink.indices[i]!), p(sink.indices[i + 1]!), p(sink.indices[i + 2]!)];
    const area = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2;
    if (area > 1e-9) out.push({ a, b, c, area });
  }
  return out;
};

describe("the terrain's cells with finer heights, drawn (G-849)", () => {
  // At 10 m the plain cells are themselves drawn in two parts a side.
  it.each([2.5, 10])("covers a grid of %f m cells once, on the ground's own heights, the raised points too", (cell) => {
    const g = gridOf(cell);
    const sink = new MeshSink();
    planTerrain(sink, g);
    const tris = upTriangles(sink);
    expect(tris.reduce((s, t) => s + t.area, 0)).toBeCloseTo((4 * cell) ** 2, 6);
    for (const t of tris) for (const v of [t.a, t.b, t.c]) expect(v.y).toBeCloseTo(terrainHeightAt(g, v.x, v.z), 9);
    const corners = tris.flatMap((t) => [t.a, t.b, t.c]);
    for (const c of [1.5, 2.5]) expect(corners.some((v) => v.x === c * cell && v.z === 1.5 * cell)).toBe(true);
    // Eight triangles a cell of two parts a side.
    const inFine = tris.filter((t) => [t.a, t.b, t.c].every((v) => v.x >= cell && v.x <= 3 * cell && v.z >= cell && v.z <= 2 * cell));
    expect(inFine).toHaveLength(16);
  });
});
