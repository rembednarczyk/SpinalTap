import { type TerrainGrid, terrainHeightAt } from "@seki/core";
import { describe, expect, it } from "vitest";
import { type Ramp, fineUnder } from "../src/content/lublin/shape";
import { ChunkIndex } from "../src/world/chunk-index";
import { GentleBlocks } from "../src/world/gentle-ground";
import { GroundField } from "../src/world/ground";
import { MaxPyramid } from "../src/world/ground-max";
import { planOf } from "../src/world/ground-plan";

/** The ground's readers over a grid with finer heights in some cells (G-849): 16 x 16 cells of 2.5 m, level, a cell's middle raised 1 m. */
const COLS = 17;
const level: TerrainGrid = { originX: 0, originZ: 0, cell: 2.5, cols: COLS, rows: COLS, heights: new Array<number>(COLS * COLS).fill(0) };
const RAISED = [0, 0, 0, 0, 1, 0, 0, 0, 0];
const raisedAt = (c: number, r: number): TerrainGrid => ({ ...level, fine: { parts: 2, cells: new Map([[r * (COLS - 1) + c, RAISED]]) } });
const bounds = { minX: 0, maxX: 40, minZ: 0, maxZ: 40 };

describe("the ground over a grid with finer heights in some cells (G-849)", () => {
  it("bounds a box by the raised part, and a box off the cell by the grid", () => {
    const p = new MaxPyramid(raisedAt(6, 5));
    expect(p.highestIn({ minX: 16, maxX: 16.5, minZ: 13.5, maxZ: 14 })).toBe(1);
    expect(p.highestIn({ minX: 2, maxX: 38, minZ: 2, maxZ: 38 })).toBe(1);
    expect(p.highestIn({ minX: 18, maxX: 38, minZ: 2, maxZ: 38 })).toBe(0);
  });

  it("bounds a box in a cell with a breakline by the cell's highest corner, not its slope's height there", () => {
    const slope: TerrainGrid = { ...raisedAt(6, 5), heights: level.heights.map((_, i) => (i % COLS) * 0.5), breaks: [[{ x: 21, z: 11 }, { x: 21, z: 19 }]] };
    const p = new MaxPyramid(slope);
    // Cell 8 (20-22.5 m) with the line, its corners at 4 and 4.5; cell 10 without it, bilinear.
    expect(p.highestIn({ minX: 20.1, maxX: 20.2, minZ: 13, maxZ: 13.1 })).toBe(4.5);
    expect(p.highestIn({ minX: 25, maxX: 26.25, minZ: 13, maxZ: 13.1 })).toBeCloseTo(5.25, 9);
  });

  it("knows its highest ground and its rays' step from the finer heights", () => {
    const plan = planOf([{ bounds, terrain: raisedAt(6, 5), decks: undefined }]);
    expect(plan.maxHeight).toBe(1);
    expect(plan.rayStep).toBe(0.625);
    const plain = planOf([{ bounds, terrain: level, decks: undefined }]);
    expect([plain.maxHeight, plain.rayStep]).toEqual([0, 1]);
    // The highest of all of it: a corner of the grid over its finer heights, in a chunk before a level one.
    const peak = { ...raisedAt(6, 5), heights: level.heights.map((h, i) => (i === 0 ? 3 : h)) };
    expect(planOf([peak, level].map((terrain) => ({ bounds, terrain, decks: undefined }))).maxHeight).toBe(3);
  });

  it("stops a ray where it first meets the raised part, from any side", () => {
    const grid = raisedAt(6, 5);
    const field = new GroundField([{ bounds, terrain: grid }]);
    let met = 0;
    for (let k = 0; k < 72; k++) {
      const a = (k * Math.PI) / 36;
      const dir = { x: Math.cos(a), y: 0, z: Math.sin(a) };
      for (const [off, y] of [[0, 0.95], [0.3, 0.5], [-0.6, 0.2]] as const) {
        const o = { x: 16.25 - 9 * dir.x - off * dir.z, y, z: 13.75 - 9 * dir.z + off * dir.x };
        let march: number | null = null;
        const reaches = (t: number) => terrainHeightAt(grid, o.x + dir.x * t, o.z + dir.z * t) >= y;
        for (let t = 0; t < 18 && march === null; t += 0.002) if (reaches(t)) march = t;
        const hit = field.rayHit(o, dir, 18);
        if (march === null) {
          expect(hit, `${k} ${off}`).toBeNull();
          continue;
        }
        met++;
        // Between two marks of the march, to the bit of the ground's own quadratic.
        let [before, past] = [march - 0.002, march];
        for (let i = 0; i < 40; i++) {
          const mid: number = (before + past) / 2;
          if (reaches(mid)) past = mid;
          else before = mid;
        }
        expect(Math.abs(hit! - past), `${k} ${off}`).toBeLessThan(1e-5);
      }
    }
    expect(met).toBeGreaterThan(150);
  });

  it("stops a ray from inside such a cell at its part's own ground, however near the cell's edge", () => {
    // The grid's corner at (17.5, 15) 1 m up, the cell's middle still level: past z = 13.75 its last part is a plane.
    const heights = level.heights.map((h, i) => (i === 6 * COLS + 7 ? 1 : h));
    const grid: TerrainGrid = { ...level, heights, fine: { parts: 2, cells: new Map([[5 * (COLS - 1) + 6, [0, 0, 0, 0, 0, 0.5, 0, 0.5, 1]]]) } };
    const d = Math.SQRT1_2;
    // From (16.9, 13.5) it leaves the cell 0.85 m on, over the line between its parts 0.35 m on.
    const hit = new GroundField([{ bounds, terrain: grid }]).rayHit({ x: 16.9, y: 0.5, z: 13.5 }, { x: d, y: 0, z: d }, 5)!;
    // s along either axis: 0.5 (0.65 + s) / 1.25 + 0.5 (s - 0.25) / 1.25 = 0.5.
    expect(hit * d).toBeCloseTo(0.425, 6);
  });

  it("calls no block gentle whose slope samples reach a cell with finer heights, and the next one still", () => {
    const at = (c: number, r: number, x: number, z: number) =>
      new GentleBlocks([bounds], () => raisedAt(c, r), new ChunkIndex([bounds], 0, true), 0, [], 0.25, 0.7).at(x, z, { minX: 0, maxX: 0, minZ: 0, maxZ: 0 });
    // The block of cells 4..7 (10-20 m) each way, asked with one cell round it: 3..8.
    for (const [c, r] of [[3, 5], [8, 5], [5, 3], [5, 8], [5, 5]] as const) expect(at(c, r, 15, 15), `${c} ${r}`).toBe(false);
    for (const [c, r] of [[2, 5], [9, 5], [5, 2], [5, 9]] as const) expect(at(c, r, 15, 15), `${c} ${r}`).toBe(true);
  });
});

describe("finer heights under ramps alone (G-849)", () => {
  const rough: TerrainGrid = { ...level, heights: level.heights.map((_, i) => Math.sin(i * 1.7) * 0.4) };
  const ramp: Ramp = { a: { x: 11, z: 20 }, b: { x: 19, z: 20 }, ya: 1, yb: 3, width: 3, blend: 0, square: true };
  const laid = fineUnder(rough, [ramp], 1.25);

  it("lays the ramp and leaves every cell none of whose points it moves", () => {
    for (let x = 12.5; x <= 17.5; x += 0.5) for (const z of [18.75, 20, 21.25]) expect(terrainHeightAt(laid, x, z)).toBeCloseTo(1 + ((x - 11) / 8) * 2, 9);
    for (let x = 0; x <= 40; x += 0.4) for (let z = 0; z <= 40; z += 0.4) if (x < 10 || x > 20 || z < 17.5 || z > 22.5) expect(terrainHeightAt(laid, x, z)).toBe(terrainHeightAt(rough, x, z));
    expect(laid.heights).toBe(rough.heights);
    expect([...laid.fine!.cells.keys()].sort((p, q) => p - q)).toEqual([116, 117, 118, 119, 132, 133, 134, 135]);
  });

  it("gives back the grid itself where no ramp reaches it", () => {
    expect(fineUnder(rough, [{ ...ramp, a: { x: 111, z: 20 }, b: { x: 119, z: 20 } }], 1.25)).toBe(rough);
    expect(fineUnder(rough, [], 1.25)).toBe(rough);
  });

  it("has no step anywhere: the cells it lays meet each other and the grid's own", () => {
    for (let x = 9; x < 21; x += 0.31)
      for (let z = 16; z < 24; z += 0.29)
        for (const [dx, dz] of [[1e-7, 0], [0, 1e-7]] as const) expect(Math.abs(terrainHeightAt(laid, x + dx, z + dz) - terrainHeightAt(laid, x, z))).toBeLessThan(1e-6);
    for (const [x, z, dx, dz] of [10, 12.5, 15, 17.5, 20].flatMap((l) => Array.from({ length: 60 }, (_, i) => [[l, 16 + i * 0.13, 1e-7, 0], [9 + i * 0.2, l + 2.5, 0, 1e-7]] as const).flat()))
      expect(Math.abs(terrainHeightAt(laid, x + dx, z + dz) - terrainHeightAt(laid, x - dx, z - dz))).toBeLessThan(1e-6);
  });
});
