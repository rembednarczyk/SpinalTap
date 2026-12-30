import { describe, expect, it } from "vitest";
import { type TerrainGrid, terrainHeightAt } from "../src/world/city-geo";

// A 4 x 3 grid of 2 m, uneven; its cell (1, 1), x 2..4 and z 2..4, in 2 x 2 parts with its middle raised by 1 m (G-849).
const heights = [0, 1, 3, 2, 1, 2, 2, 4, 0, 4, 1, 5];
const plain: TerrainGrid = { originX: 0, originZ: 0, cell: 2, cols: 4, rows: 3, heights };
const own = [2, 2, 2, 3, 2.25 + 1, 1.5, 4, 2.5, 1];
const fine: TerrainGrid = { ...plain, fine: { parts: 2, cells: new Map([[1 * 3 + 1, own]]) } };

describe("a terrain grid with finer heights in one cell (G-849)", () => {
  it("takes the cell's own heights at its parts' corners and between them", () => {
    for (let r = 0; r <= 2; r++) for (let c = 0; c <= 2; c++) expect(terrainHeightAt(fine, 2 + c, 2 + r)).toBeCloseTo(own[r * 3 + c]!, 12);
    expect(terrainHeightAt(fine, 2.5, 3.5)).toBeCloseTo((3 + 3.25 + 4 + 2.5) / 4, 12);
    expect(terrainHeightAt(fine, 3.75, 2.25)).toBeCloseTo((2 * 0.25 + 2 * 0.75) * 0.75 + (3.25 * 0.25 + 1.5 * 0.75) * 0.25, 12);
  });

  it("keeps every other cell's height to the bit", () => {
    for (let x = -0.5; x <= 6.5; x += 0.13) for (let z = -0.5; z <= 4.5; z += 0.13) if (x < 2 || x > 4 || z < 2) expect(terrainHeightAt(fine, x, z)).toBe(terrainHeightAt(plain, x, z));
  });

  it("meets the cells beside it with no step along their edges", () => {
    for (let t = 2; t <= 4; t += 0.1) for (const [x, z, dx, dz] of [[2, t, 1, 0], [4, t, 1, 0], [t, 2, 0, 1]] as const) expect(Math.abs(terrainHeightAt(fine, x - dx * 1e-9, z - dz * 1e-9) - terrainHeightAt(fine, x + dx * 1e-9, z + dz * 1e-9))).toBeLessThan(1e-6);
  });
});
