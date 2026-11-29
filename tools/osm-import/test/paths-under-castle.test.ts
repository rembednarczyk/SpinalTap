import { describe, expect, it } from "vitest";
import { LUBLIN_CHUNKS } from "../../../packages/sim/src/content/lublin";
import { pointInRing } from "../src/geometry.ts";

/**
 * The paths under the castle hill in OSM's works since 05.2026 (G-085, T-050): `highway=construction`
 * with no `construction=*` laid no band, grass ran over them. Back to `highway=path` (their previous
 * versions), they are paved ways on the map as before.
 */

/** A point on each of them, off their ends (world x, z). */
const ON_PATHS = [
  { id: "w65351909", x: 862.7, z: 171.2 },
  { id: "w56965507", x: 992.0, z: 232.0 },
  { id: "w65351903", x: 952.0, z: 164.3 },
] as const;

const surfaceAt = (x: number, z: number): string | null => {
  for (const c of LUBLIN_CHUNKS) {
    if (x < c.bounds.minX || x >= c.bounds.maxX || z < c.bounds.minZ || z >= c.bounds.maxZ) continue;
    for (const g of c.ground) {
      const ring = [];
      for (let i = 0; i + 1 < g.outline.length; i += 2) ring.push({ x: g.outline[i]!, z: g.outline[i + 1]! });
      if (pointInRing({ x, z }, ring)) return g.surface;
    }
  }
  return null;
};

describe("the paths under the castle hill (G-085)", () => {
  it("are paved, not grass", () => {
    for (const p of ON_PATHS) expect(surfaceAt(p.x, p.z), p.id).toBe("footway");
  });
});
