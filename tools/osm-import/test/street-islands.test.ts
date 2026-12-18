import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "../../../packages/sim/src/content/lublin/sites.ts";
import { type Pt, pointInRing, ringBounds } from "../src/geometry.ts";
import { COVER } from "../../orto/src/classify.ts";
import { coverAt, readCover } from "../../orto/src/cover.ts";

/**
 * The islands the street graph's ground closes round (`graph-bands.ts`, `ISLAND_MAX`), laid whole.
 * The forecourt of Chopina 6 (w67884896), between its facade, Chopina's sidewalk and the footway
 * south of it, is one of 414 m²: G-1546's carriageway, no longer back on the map's line where the
 * street runs on, grew it past the 400 m² it had been laid under, and the cover's rule left 103 m²
 * of it bare where the orthophoto shows setts and asphalt (G-1591). Laid whole as sidewalk, its two
 * lawns by the facade (122 m² the orthophoto shows green) were lost under the paving (G-1605).
 */

const ring = (flat: readonly number[], ox = 0, oz = 0): Pt[] => Array.from({ length: flat.length / 2 }, (_, i) => ({ x: flat[2 * i]! + ox, z: flat[2 * i + 1]! + oz }));

/** The ground pieces (by surface) and the buildings (`#`) of the map over a box, each as a ring. */
const piecesOver = (x0: number, z0: number, x1: number, z1: number): { surface: string; ring: Pt[] }[] => {
  const near = (r: Pt[]) => {
    const b = ringBounds(r);
    return b.maxX >= x0 && b.minX <= x1 && b.maxZ >= z0 && b.minZ <= z1;
  };
  const chunks = MAP_CHUNKS.filter((c) => c.bounds.maxX >= x0 && c.bounds.minX <= x1 && c.bounds.maxZ >= z0 && c.bounds.minZ <= z1);
  const all = chunks.flatMap((c) => [...c.ground.map((g) => ({ surface: g.surface as string, ring: ring(g.outline) })), ...c.buildings.map((b) => ({ surface: "#", ring: ring(b.outline, b.x, b.z) }))]);
  return all.filter((p) => near(p.ring));
};

/** The share of 0.5 m samples of a box lying on a ground piece or under a building. */
const laid = (x0: number, z0: number, x1: number, z1: number): number => {
  const pieces = piecesOver(x0, z0, x1, z1);
  let [all, on] = [0, 0];
  for (let x = x0 + 0.25; x < x1; x += 0.5)
    for (let z = z0 + 0.25; z < z1; z += 0.5) {
      all++;
      if (pieces.some((p) => pointInRing({ x, z }, p.ring))) on++;
    }
  return on / all;
};

/**
 * The orthophoto's cells (0.5 m) of Chopina 6's forecourt, x −378..−361 by the facade, z −241..−183,
 * that lie on the ground (no building), green or paved, by the surface of the ground piece over them.
 */
const forecourt = (): Record<"green" | "paved", Record<string, number>> => {
  const cover = readCover("chopina")!;
  const [x0, z0, x1, z1] = [-378, -241, -361, -183];
  const pieces = piecesOver(x0, z0, x1 + 5, z1);
  const buildings = pieces.filter((p) => p.surface === "#").map((p) => p.ring);
  const out = { green: {} as Record<string, number>, paved: {} as Record<string, number> };
  for (let x = x0 + 0.25; x < x1; x += 0.5)
    for (let z = z0 + 0.25; z < z1; z += 0.5) {
      const c = coverAt(cover, x, z);
      const kind = c === COVER.green ? "green" : c === COVER.paving || c === COVER.asphalt ? "paved" : null;
      const on = pieces.filter((p) => pointInRing({ x, z }, p.ring)).map((p) => p.surface);
      if (!kind || on.length === 0 || on.includes("#")) continue;
      // By the facade: Chopina's own sidewalk and verge lie farther out.
      const facade = [1, 2, 3, 4, 5].some((d) => buildings.some((b) => pointInRing({ x: x + d, z }, b)));
      if (!facade) continue;
      const surface = on.includes("grass") ? "grass" : on[0]!;
      out[kind][surface] = (out[kind][surface] ?? 0) + 0.25;
    }
  return out;
};
const share = (by: Record<string, number>, surface: string): number => (by[surface] ?? 0) / Object.values(by).reduce((a, b) => a + b, 0);

describe("the islands of the streets' ground laid whole (G-1591)", () => {
  // The curator's three bare stretches of the forecourt (18.12): 0.76, 0.79 and 0.58 of them laid before the fix.
  it.each([
    [-368, -246, -352, -240],
    [-372, -206, -364, -196],
    [-360, -190, -348, -184],
  ])("the forecourt of Chopina 6, x %d, z %d: laid", (x0, z0, x1, z1) => {
    expect(laid(x0, z0, x1, z1)).toBeGreaterThan(0.95);
  });

  // The two lawns by the facade (z −184..−199 and −218..−241): before, none of the 93.5 m² of their
  // green cells within 5 m of it was lawn, all of it the forecourt's sidewalk. Its setts and asphalt
  // stay sidewalk (G-1591): 0.87 of them before, 0.83 after (lawns' edges), 0.05 and 0.10 under grass
  // (Chopina's verge, and the lawns' edges).
  it("the lawns of the forecourt of Chopina 6 lie as lawn, its setts and asphalt as sidewalk (G-1605)", () => {
    const { green, paved } = forecourt();
    expect(share(green, "grass")).toBeGreaterThan(0.8);
    expect(share(paved, "grass")).toBeLessThan(0.15);
    expect(share(paved, "sidewalk")).toBeGreaterThan(0.75);
  });
});
