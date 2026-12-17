import { describe, expect, it } from "vitest";
import { NMT_FILLS, type NmtFill, filledSource } from "../src/corrections-nmt.ts";

/** A slope down along z with a trench 4 m deep at x 4..6 and a mound at x 8. */
const src = (p: { x: number; z: number }): number => -0.1 * p.z - (p.x >= 4 && p.x <= 6 ? 4 : 0) + (p.x === 8 ? 1 : 0);
const fill: NmtFill = { id: "t", box: { minX: 0, maxX: 10, minZ: 0, maxZ: 20 }, reason: "test", ref: "T-000" };

describe("NMT fills (T-402)", () => {
  it("raises a trench to the level across its banks, keeping the slope along it", () => {
    const h = filledSource(src, [fill]);
    expect(h({ x: 5, z: 10 })).toBeCloseTo(-1);
    expect(h({ x: 5, z: 20 })).toBeCloseTo(-2);
  });

  it("never lowers the terrain and leaves it past the box", () => {
    const h = filledSource(src, [fill]);
    expect(h({ x: 8, z: 10 })).toBeCloseTo(0);
    expect(h({ x: 5, z: 21 })).toBeCloseTo(src({ x: 5, z: 21 }));
  });

  it("writes each fill down in the topography register", () => {
    for (const f of NMT_FILLS) expect(f.ref).toMatch(/^T-\d{3}$/);
  });
});
