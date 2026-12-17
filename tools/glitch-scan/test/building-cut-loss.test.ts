import { describe, expect, it } from "vitest";
import { buildingCutLoss } from "./building-cut-loss";

const box = (x0: number, x1: number, z0: number, z1: number) => [
  { x: x0, z: z0 },
  { x: x1, z: z0 },
  { x: x1, z: z1 },
  { x: x0, z: z1 },
];
const south = { minX: 760, minZ: -240, maxX: 1120, maxZ: 160 };
const north = { minX: 520, minZ: 160, maxX: 1120, maxZ: 790 };

describe("building-cut-loss (T-395)", () => {
  it("finds a building cut by one district at a seam, its piece in the next district lost", () => {
    // 40 x 170 m on the map, 40 x 90 m drawn: VIVO's case.
    const vivo = { id: "r1", ring: box(1080, 1200, 70, 240) };
    expect(buildingCutLoss([vivo], new Map([["r1", 40 * 90]]), [south, north])).toEqual([{ at: "1100,115", what: "r1: 3200 m² of 6800 m² on the map not drawn" }]);
  });

  it("leaves a building drawn with all its ground on the map, one losing under 20 m², and one the game leaves out", () => {
    const vivo = { id: "r1", ring: box(1080, 1200, 70, 240) };
    expect(buildingCutLoss([vivo], new Map([["r1", 40 * 170]]), [south, north])).toEqual([]);
    expect(buildingCutLoss([vivo], new Map([["r1", 40 * 170 - 19]]), [south, north])).toEqual([]);
    expect(buildingCutLoss([vivo], new Map(), [south, north])).toEqual([]);
    // Drawn as a piece in each district (T-395): r1 and r1/1.
    expect(buildingCutLoss([vivo], new Map([["r1", 40 * 90], ["r1/1", 40 * 80]]), [south, north])).toEqual([]);
  });
});
