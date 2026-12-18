import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "../../../packages/sim/src/content/lublin/sites.ts";
import { type Pt, pointInRing, ringBounds } from "../src/geometry.ts";

/**
 * The islands the street graph's ground closes round (`graph-bands.ts`, `ISLAND_MAX`), laid whole.
 * The forecourt of Chopina 6 (w67884896), between its facade, Chopina's sidewalk and the footway
 * south of it, is one of 414 m²: G-1546's carriageway, no longer back on the map's line where the
 * street runs on, grew it past the 400 m² it had been laid under, and the cover's rule left 103 m²
 * of it bare where the orthophoto shows setts and asphalt (G-1591).
 */

const ring = (flat: readonly number[], ox = 0, oz = 0): Pt[] => Array.from({ length: flat.length / 2 }, (_, i) => ({ x: flat[2 * i]! + ox, z: flat[2 * i + 1]! + oz }));

/** The share of 0.5 m samples of a box lying on a ground piece or under a building. */
const laid = (x0: number, z0: number, x1: number, z1: number): number => {
  const near = (r: Pt[]) => {
    const b = ringBounds(r);
    return b.maxX >= x0 && b.minX <= x1 && b.maxZ >= z0 && b.minZ <= z1;
  };
  const chunks = MAP_CHUNKS.filter((c) => c.bounds.maxX >= x0 && c.bounds.minX <= x1 && c.bounds.maxZ >= z0 && c.bounds.minZ <= z1);
  const rings = chunks.flatMap((c) => [...c.ground.map((g) => ring(g.outline)), ...c.buildings.map((b) => ring(b.outline, b.x, b.z))]).filter(near);
  let [all, on] = [0, 0];
  for (let x = x0 + 0.25; x < x1; x += 0.5)
    for (let z = z0 + 0.25; z < z1; z += 0.5) {
      all++;
      if (rings.some((r) => pointInRing({ x, z }, r))) on++;
    }
  return on / all;
};

describe("the islands of the streets' ground laid whole (G-1591)", () => {
  // The curator's three bare stretches of the forecourt (18.12): 0.76, 0.79 and 0.58 of them laid before the fix.
  it.each([
    [-368, -246, -352, -240],
    [-372, -206, -364, -196],
    [-360, -190, -348, -184],
  ])("the forecourt of Chopina 6, x %d, z %d: laid", (x0, z0, x1, z1) => {
    expect(laid(x0, z0, x1, z1)).toBeGreaterThan(0.95);
  });
});
