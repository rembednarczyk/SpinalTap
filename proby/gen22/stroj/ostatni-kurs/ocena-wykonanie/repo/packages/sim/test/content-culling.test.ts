import { describe, expect, it } from "vitest";
import { type Pad, type Ramp, rectOverlap, shapeGrid, shapeHeight } from "../src/content/lublin/shape";
import { CLEARED_BUILDINGS, FLIGHT_RAMPS, MAP_CHUNKS, PADS, RAMPS } from "../src/content/lublin/sites";

/**
 * ADR-0114 E1b: `shapeGrid` shapes each block of points with only the pads and ramps that reach
 * it, and `clearedBuilding` clips a building's outline only to the rectangles meeting its box.
 * Every height must be the one `shapeHeight` gives with all of them, in their order, and every
 * rectangle left out must overlap the building by 0.
 */

/** A small deterministic generator (an LCG), so the case is the same on every run. */
const rng = (seed: number) => {
  let s = seed >>> 0;
  return (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
};

const grid = { originX: -40, originZ: -30, cell: 1.5, cols: 120, rows: 90 };

/** Pads and ramps of every kind over the grid and past its edge: rings, square ends, fills, ceilings, one of no length. */
const features = (seed: number): { pads: Pad[]; ramps: Ramp[] } => {
  const r = rng(seed);
  const at = (span: number, from: number) => from + r() * span;
  const pads: Pad[] = Array.from({ length: 30 }, (_, k) => {
    const [x, z] = [at(260, -80), at(200, -70)];
    const [w, d] = [at(20, 1), at(20, 1)];
    const rect = { minX: x, maxX: x + w, minZ: z, maxZ: z + d };
    const ring = k % 3 === 0 ? [{ x: x + w / 2, z }, { x: x + w, z: z + d / 2 }, { x: x + w / 2, z: z + d }, { x, z: z + d / 2 }] : undefined;
    return { rect, ring, y: at(10, -5), blend: k % 7 === 0 ? 0 : at(8, 0) };
  });
  const ramps: Ramp[] = Array.from({ length: 30 }, (_, k) => {
    const a = { x: at(260, -80), z: at(200, -70) };
    const b = k === 0 ? a : { x: a.x + at(40, -20), z: a.z + at(40, -20) };
    return {
      a,
      b,
      ya: at(10, -5),
      yb: at(10, -5),
      width: at(12, 1),
      blend: at(5, 0),
      square: k % 2 === 0 || undefined,
      over: k % 3 === 0 || undefined,
      fill: k % 5 === 0 || undefined,
      ceiling: k % 4 === 0 ? (x: number, z: number) => Math.sin(x / 7) + Math.cos(z / 5) : undefined,
    };
  });
  return { pads, ramps };
};

const shapedByPoint = (g: typeof grid & { heights: number[] }, pads: readonly Pad[], ramps: readonly Ramp[]): number[] =>
  g.heights.map((h, i) => shapeHeight(g.originX + (i % g.cols) * g.cell, g.originZ + Math.floor(i / g.cols) * g.cell, h, pads, ramps));

describe("content culled by boxes as without (ADR-0114 E1b)", () => {
  it("gives every point the height shapeHeight gives with all the pads and ramps", () => {
    for (const seed of [1, 7, 42]) {
      const r = rng(seed * 31);
      const g = { ...grid, heights: Array.from({ length: grid.cols * grid.rows }, () => r() * 4) };
      const { pads, ramps } = features(seed);
      expect(shapeGrid(g, pads, ramps).heights, `seed ${seed}`).toEqual(shapedByPoint(g, pads, ramps));
    }
  });

  it("shapes every map chunk's grid as point by point", () => {
    const ramps = [...RAMPS, ...FLIGHT_RAMPS];
    for (const c of MAP_CHUNKS) {
      const g = { ...c.terrain, heights: [...c.terrain.heights] };
      expect(shapeGrid(g, PADS, ramps).heights, c.id).toEqual(shapedByPoint(g, PADS, ramps));
    }
  });

  it("overlaps no building with a rectangle off its outline's box (clearedBuilding clips only those meeting it)", () => {
    const r = rng(5);
    for (const c of MAP_CHUNKS) {
      for (const b of c.buildings) {
        const xs = b.outline.filter((_, i) => i % 2 === 0).map((x) => x + b.x);
        const zs = b.outline.filter((_, i) => i % 2 === 1).map((z) => z + b.z);
        const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
        // Rectangles just off each side of the box, and the cleared ones that miss it.
        const off = 1e-6 + r() * 3;
        const beside = [
          { minX: box.maxX + off, maxX: box.maxX + 50, minZ: box.minZ - 50, maxZ: box.maxZ + 50 },
          { minX: box.minX - 50, maxX: box.minX - off, minZ: box.minZ - 50, maxZ: box.maxZ + 50 },
          { minX: box.minX - 50, maxX: box.maxX + 50, minZ: box.maxZ + off, maxZ: box.maxZ + 50 },
          { minX: box.minX - 50, maxX: box.maxX + 50, minZ: box.minZ - 50, maxZ: box.minZ - off },
        ];
        const missing = CLEARED_BUILDINGS.filter((q) => q.maxX < box.minX || q.minX > box.maxX || q.maxZ < box.minZ || q.minZ > box.maxZ);
        for (const q of [...beside, ...missing]) expect(rectOverlap(q, b.outline, b.x, b.z)).toBe(0);
      }
    }
  });
});
