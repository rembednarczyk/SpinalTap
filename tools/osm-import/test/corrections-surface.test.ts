import { describe, expect, it } from "vitest";
import { STARE_MIASTO_CHUNKS } from "../src/tile-tables.ts";
import { groundY } from "../../../packages/sim/src/content/lublin/terrain";
import { SURFACE_TOPS, withSurfaceTop } from "../src/corrections-surface.ts";
import { pointInRing } from "../src/geometry.ts";
import { HAND_HEIGHTS, worldRing } from "../src/lod1-heights.ts";
import { type BuildingOut } from "../src/model.ts";
import { worldToPuwg } from "../src/project.ts";
import { LUBLIN_ANCHOR } from "../../../packages/core/src/world/city-geo.ts";
import { chmAt, dtmAt, loadChms, loadDistrictDtm } from "../../gugik/src/nmpt.ts";

/** Tops from the surface model where LoD1 or the map's storeys stand far over it (G-708, T-269). */

const house: BuildingOut = { id: "w232362965", x: 0, z: 0, y: -15.6, outline: [], parts: [], height: 16.7, plinth: 7.1, levels: 3, use: "residential", look: 1, source: "default" };

/** The storeys under the tops: one over a buried plinth, two from the foot by Podwale. */
const STOREYS: Readonly<Record<string, number>> = { w232362965: 1, w364575978: 2 };

/** How far a top may stand off the median of the surface model in its outline, metres (G-1565). */
const NMPT_TOP_OFF = 1.5;

/**
 * The median world y of the surface (NMT plus the extract's height over it, `data/gugik/nmpt`, the
 * later EVRF scan) over the extract's 1 m cells whose centres lie in the building's outline.
 */
const surfaceMedian = (b: BuildingOut): number => {
  const chms = loadChms();
  const nmt = dtmAt(loadDistrictDtm("stare-miasto")!);
  const ring = worldRing(b).map((p) => {
    const g = worldToPuwg(p);
    return { x: g.e, z: g.n };
  });
  const xs = ring.map((p) => p.x);
  const zs = ring.map((p) => p.z);
  const cells: number[] = [];
  for (let n = Math.floor(Math.min(...zs)); n < Math.max(...zs); n++)
    for (let e = Math.floor(Math.min(...xs)); e < Math.max(...xs); e++) {
      if (!pointInRing({ x: e + 0.5, z: n + 0.5 }, ring)) continue;
      const y = nmt(e + 0.5, n + 0.5) + chmAt(chms, e + 0.5, n + 0.5) - LUBLIN_ANCHOR.altitude;
      if (!Number.isNaN(y)) cells.push(y);
    }
  cells.sort((a, c) => a - c);
  return cells[Math.floor(cells.length / 2)]!;
};

describe("tops from the surface model (G-708)", () => {
  it("names each top's reason and its entry in the topography register, and keeps LoD1 off it", () => {
    for (const s of SURFACE_TOPS) {
      expect(s.id).toMatch(/^[wr]\d+$/);
      expect(s.reason.length).toBeGreaterThan(10);
      expect(s.ref).toMatch(/^T-\d{3}$/);
      expect(HAND_HEIGHTS.has(s.id)).toBe(true);
    }
  });

  it("puts the walls up to the top, the plinth cut to leave a storey over it", () => {
    // The terrace on the scarp: its top level with Grodzka's yards, a storey over the buried plinth.
    expect(withSurfaceTop(house)).toEqual({ ...house, height: 7.2, plinth: 4, levels: 1, source: "height" });
    // A top under a storey over the foot: a storey all the same.
    expect(withSurfaceTop({ ...house, y: -5 })).toMatchObject({ height: 3.2, plinth: 0, levels: 1 });
    // The map's storeys that fit from the foot stay, the plinth cut under them; those that do not, go.
    const tagged = { ...house, id: "w364575978", y: -13.2, plinth: 5, levels: 2, source: "levels" as const };
    expect(withSurfaceTop(tagged)).toEqual({ ...tagged, height: 6, plinth: 0, source: "height" });
    expect(withSurfaceTop({ ...tagged, levels: 3 })).toMatchObject({ height: 6, plinth: 2.8, levels: 1 });
    expect(withSurfaceTop({ ...house, id: "w1" })).toEqual({ ...house, id: "w1" });
  });

  it("stands the measured buildings of the tables at their tops", () => {
    const buildings = STARE_MIASTO_CHUNKS.flatMap((c) => c.buildings);
    for (const s of SURFACE_TOPS) {
      const b = buildings.find((o) => o.id === s.id);
      expect(b, s.id).toBeDefined();
      expect(b!.y + b!.height + (b!.roof ?? 0) / 2, s.id).toBeCloseTo(s.top, 0);
      expect(b!.levels, s.id).toBe(STOREYS[s.id]);
    }
  });

  it("keeps each top within 1.5 m of the median of the later surface model in its outline (G-1565)", () => {
    // Rybna 13 took its top from the older KRON86 scan (T-269, 12.11): low roofs at y 0.5 where the
    // EVRF scan, LoD1 2024 and the photograph of 2025-04 have one roof at y 11.5.
    const buildings = STARE_MIASTO_CHUNKS.flatMap((c) => c.buildings);
    const off = SURFACE_TOPS.flatMap((s) => {
      const median = surfaceMedian(buildings.find((o) => o.id === s.id)!);
      return Math.abs(median - s.top) <= NMPT_TOP_OFF ? [] : [`${s.id}: top ${s.top}, NMPT ${median.toFixed(1)}`];
    });
    expect(off).toEqual([]);
  });

  it("keeps the game's ground in each outline under the top, as on the terrace by Podwale", () => {
    // The game's terrain at the terrace's west corner stands 0.2-0.4 m over its floor in NMPT, so
    // a top at NMPT's -8.7 left the ground through the roof (51 samples, the curator's pass 12.11).
    const buildings = STARE_MIASTO_CHUNKS.flatMap((c) => c.buildings);
    for (const s of SURFACE_TOPS) {
      const b = buildings.find((o) => o.id === s.id)!;
      const ring = Array.from({ length: b.outline.length / 2 }, (_, i) => ({ x: b.x + b.outline[2 * i]!, z: b.z + b.outline[2 * i + 1]! }));
      const xs = ring.map((p) => p.x);
      const zs = ring.map((p) => p.z);
      let ground = -Infinity;
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.25)
        for (let z = Math.min(...zs); z <= Math.max(...zs); z += 0.25) if (pointInRing({ x, z }, ring)) ground = Math.max(ground, groundY(x, z));
      expect(b.y + b.height + (b.roof ?? 0) / 2, s.id).toBeGreaterThanOrEqual(ground + 0.05);
    }
  });
});
