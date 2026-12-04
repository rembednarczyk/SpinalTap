import { describe, expect, it } from "vitest";
import { FIGURE_SEAT, type StreetPropItem, doorVariant, figureLayout, isSitting, seatAt } from "../../../packages/core/src";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { type FigureContext, addFigures, figuresOffChunks } from "../src/props-figures.ts";
import { Site } from "../src/props-site.ts";

/**
 * The still crowd of ADR-0058 stage 8 on a small map of its own: a square (paving 0.08 m over the
 * ground) at z < 20, a sidewalk (0.16 m) at z 20..26, a road at z 26..34, a house at x 40..60, z 0..10.
 * Every piece gets people (`share` 1), so each rule shows on its own.
 */

const chunk = (): LublinChunkData =>
  ({
    id: "t-0-0",
    district: "targ",
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 },
    buildings: [{ id: "w1", x: 50, z: 5, outline: [-10, -5, 10, -5, 10, 5, -10, 5] }],
    streets: [{ name: "S", kind: "residential", line: [-100, 30, 100, 30] }],
    markings: [],
    pois: [],
    terrain: { originX: -100, originZ: -100, cell: 200, cols: 2, rows: 2, heights: [0, 0, 0, 0] },
    ground: [
      { surface: "square", outline: [-100, -100, 100, -100, 100, 20, -100, 20] },
      { surface: "sidewalk", outline: [-100, 20, 100, 20, 100, 26, -100, 26] },
      { surface: "road", outline: [-100, 26, 100, 26, 100, 34, -100, 34] },
    ],
  }) as unknown as LublinChunkData;

const ALL = { share: 1, most: 3 } as const;
const SHARES = { bench: ALL, "bus-stop": ALL, "food-stall": ALL, door: ALL, "cafe-garden": ALL } as const;
const ctx = (over: Partial<FigureContext> = {}): FigureContext => ({
  groundY: () => 0,
  surfaceY: (p) => (p.z < 20 ? 0.08 : p.z < 26 ? 0.16 : 0.1),
  share: SHARES,
  ...over,
});

const piece = (prop: StreetPropItem["prop"], x: number, z: number, yaw = 0, variant = 0): StreetPropItem => ({ prop, x, y: 0, z, yaw, variant });

/** The figures added round the pieces. */
const figuresOf = (pieces: StreetPropItem[], over: Partial<FigureContext> = {}): StreetPropItem[] => {
  const table = new Map([["t-0-0", [...pieces]]]);
  addFigures(table, new Site([chunk()]), ctx(over));
  return table.get("t-0-0")!.filter((i) => i.prop === "figure");
};

describe("the still crowd (ADR-0058 stage 8)", () => {
  it("sits people on a bench's seats, on its foot, facing its front, the seat's top in the variant", () => {
    const bench = piece("bench", 0, 0, 0.5, 0);
    const got = figuresOf([bench]);
    expect(got.length).toBeGreaterThan(0);
    for (const f of got) {
      const l = figureLayout(f.variant);
      expect(isSitting(l.pose)).toBe(true);
      expect(seatAt(bench, f.x, f.z)).not.toBeNull();
      expect(f.y).toBe(0);
      expect(f.yaw).toBeCloseTo(0.5, 2);
      expect(l.seat).toBe(0.45);
      // The feet on the square's paving (0.08 m): within 8 cm over it, 3 cm in it.
      const drop = l.seat - FIGURE_SEAT[l.pose as "sit" | "perch"][l.body] - 0.08;
      expect(drop).toBeLessThanOrEqual(0.08);
      expect(drop).toBeGreaterThanOrEqual(-0.03);
    }
  });

  it("perches people on a bench sunk in a sidewalk's paving, which leaves too little under the seat to sit", () => {
    const got = figuresOf([piece("bench", 0, 22, 0, 0)]);
    expect(got.length).toBeGreaterThan(0);
    for (const f of got) expect(figureLayout(f.variant).pose).toBe("perch");
  });

  it("puts no one with the feet on the road or in a building", () => {
    // A bench facing the road from its kerb, and one with its back to the house.
    expect(figuresOf([piece("bench", 0, 25.75, 0, 0)])).toEqual([]);
    expect(figuresOf([piece("bench", 50, 9.95, Math.PI, 0)])).toEqual([]);
  });

  it("keeps clear of the moving crowd's spots and lanes", () => {
    const bench = piece("bench", 0, 0, 0, 0);
    const free = figuresOf([bench]);
    expect(free.length).toBeGreaterThan(0);
    const spot = { x: free[0]!.x, z: free[0]!.z + 0.6 };
    const near = figuresOf([bench], { crowd: { spots: [spot], lanes: [] } });
    expect(near.some((f) => Math.hypot(f.x - free[0]!.x, f.z - free[0]!.z) < 0.01)).toBe(false);
    expect(figuresOf([bench], { crowd: { spots: [], lanes: [[{ x: -5, z: 0.6 }, { x: 5, z: 0.6 }]] } })).toEqual([]);
  });

  it("queues people behind a booth's stools facing it, and keeps them off its solid and each other", () => {
    const booth = piece("food-stall", 0, 0, 0);
    const got = figuresOf([booth]);
    expect(got.length).toBeGreaterThan(0);
    for (const f of got) {
      expect(isSitting(figureLayout(f.variant).pose)).toBe(false);
      expect(f.z).toBeGreaterThan(1.2);
      expect(Math.cos(f.yaw)).toBeCloseTo(-1, 5);
      expect(f.y).toBe(0.08);
    }
    for (const f of got) for (const g of got) if (f !== g) expect(Math.hypot(f.x - g.x, f.z - g.z)).toBeGreaterThan(0.5);
  });

  it("stands nobody across a kerb: the paving under the soles even, the figure on the highest", () => {
    // The booth's queue at z 1.3 behind it: a kerb 0.12 m up at z 1.35 runs under their soles.
    expect(figuresOf([piece("food-stall", 0, 0, 0)], { surfaceY: (p) => (p.z > 1.35 ? 0.2 : 0.08) })).toEqual([]);
    // A step of 4 cm stays under `SOLE_STEP`: they stand on its top, no sole sunk.
    const got = figuresOf([piece("food-stall", 0, 0, 0)], { surfaceY: (p) => (p.z > 1.35 ? 0.12 : 0.08) });
    expect(got.length).toBeGreaterThan(0);
    for (const f of got) expect(f.y).toBe(0.12);
  });

  it("stands a smoker beside a shop's door and none by a garage's", () => {
    const shop = piece("door", 0, 10, 0, doorVariant({ model: "shop", width: 1.8, height: 2.2 }));
    const garage = piece("door", 20, 10, 0, doorVariant({ model: "shutter", width: 2.5, height: 2.2 }));
    const got = figuresOf([shop, garage]);
    expect(got.length).toBeGreaterThan(0);
    for (const f of got) {
      expect(figureLayout(f.variant).pose).toBe("smoke");
      // Beside the shop's door (0.9 m its half), out of its way.
      expect(Math.abs(f.x)).toBeGreaterThan(0.9 + 0.5);
      expect(Math.abs(f.x)).toBeLessThan(5);
    }
  });

  it("turns down a figure whose stored point lies off every chunk instead of failing the import (ADR-0115, #1345)", () => {
    // The square's paving runs 20 m past the chunk's east edge (x = 100): a bench astride the edge seats people over it.
    const wide = chunk();
    const ground = [{ surface: "square", outline: [-100, -100, 120, -100, 120, 20, -100, 20] }, ...(wide as unknown as { ground: unknown[] }).ground.slice(1)];
    const site = new Site([{ ...wide, ground } as unknown as LublinChunkData]);
    const table = new Map([["t-0-0", [piece("bench", 100, 0, Math.PI / 2, 0)]]]);
    const out = addFigures(table, site, ctx());
    const got = table.get("t-0-0")!.filter((i) => i.prop === "figure");
    expect(out.rejected["off every chunk"]).toBeGreaterThan(0);
    for (const f of got) expect(f.x).toBeLessThan(100);
    // Turned down, not lost unseen (#1365): `pnpm osm:props` and `pnpm tables:check` fail on it, and not on the map's own chunk.
    expect(figuresOffChunks(out)).toContain("off every chunk");
    expect(figuresOffChunks(addFigures(new Map([["t-0-0", [piece("bench", 0, 0, Math.PI / 2, 0)]]]), new Site([wide]), ctx()))).toBeNull();
  });

  it("adds nobody to a block of the renderer's furniture the furniture leaves empty", () => {
    // The bench with a back seats two, 0.45 m either side of its middle: both in the next block.
    expect(figuresOf([piece("bench", 0, 0, 0, 1)], { blockOf: (p) => (p.x === 0 && p.z === 0 ? "home" : "next") })).toEqual([]);
    expect(figuresOf([piece("bench", 0, 0, 0, 1)], { blockOf: () => "home" }).length).toBeGreaterThan(0);
  });
});
