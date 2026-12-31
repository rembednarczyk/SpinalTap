import { describe, expect, it } from "vitest";
import { terrainHeightAt } from "@seki/core";
import { FLIGHT_CELL, STEPS_CELL, STEP_RISE, fineUnder, flightGrid, flightRamps, flightRampsOf, refineGrid, shapeGrid } from "../src/content/lublin/shape";
import { CASTLE_CELL, CASTLE_RAMPS } from "../src/content/lublin/castle-stairs";
import { underDecks } from "../src/content/lublin/abutments";
import { breakGrid, nearBreakline } from "../src/content/lublin/breaklines";
import { inBuilding } from "../src/content/lublin/places";
import { stitchSeams } from "../src/content/lublin/seams";
import { bandReach, levelBands } from "../src/content/lublin/step-bands";
import { stepBandsOf } from "../src/content/lublin/terrain-items";
import { DIG_PADS, FLIGHT_RAMPS, MAP_CHUNKS, PADS, RAMPS } from "../src/content/lublin/sites";
import { SHAPED_TERRAIN, WAY_RAMPS, laidWith, siteGrid, w3Grid } from "../src/content/lublin/terrain";
import { shapeWays, waySegments } from "../src/content/lublin/steep-ways";
import type { LublinChunkData, LublinFlightData } from "../src/content/lublin/types";

/** The chunks' terrain after the flights' ramps and the building sites' digs (ADR-0087, on a grid refined under them), before the ground is kept under the decks (`terrain.ts`). */
// A plain copy of the lazy list (ADR-0115 B3b1): the loops below ask it about a million points.
const FLIGHTS = [...FLIGHT_RAMPS];
const FLIGHTS_SHAPED = new Map(MAP_CHUNKS.map((c) => [c.id, shapeGrid(flightGrid(siteGrid(shapeGrid(w3Grid(c.terrain), PADS, RAMPS)), FLIGHT_RAMPS, STEPS_CELL), DIG_PADS, FLIGHT_RAMPS)]));
/** Then the steps under the retaining walls (T-351, `breaklines.ts`). */
const BROKEN = new Map([...FLIGHTS_SHAPED].map(([id, g]) => [id, breakGrid(g)]));

/**
 * Flights of steps against their map `incline` (G-236): where the terrain falls from a flight's
 * foot to its top, it is ramped up the flight from the foot; a flight the terrain climbs keeps it.
 */

/** A 20 × 20 m chunk on a 1 m grid whose ground falls 0.1 m a metre along x. */
const chunk = (id: string, flights: readonly LublinFlightData[]): LublinChunkData => {
  const heights: number[] = [];
  for (let z = 0; z <= 20; z++) for (let x = 0; x <= 20; x++) heights.push(-x / 10);
  return {
    id,
    district: "shinsekai-7",
    bounds: { minX: 0, maxX: 20, minZ: 0, maxZ: 20 },
    terrain: { originX: 0, originZ: 0, cell: 1, cols: 21, rows: 21, heights },
    buildings: [],
    ground: [],
    streets: [],
    markings: [],
    pois: [],
    flights,
  };
};

describe("ramps along flights of steps against their incline (G-236)", () => {
  // Foot at x 4, top at x 10 by a turn at (7, 13): the ground falls 0.6 m foot to top.
  const against: LublinFlightData = { id: "w1", line: [4, 10, 7, 13, 10, 10] };

  it("raises the terrain from the foot up the flight, its step_count's risers or as far as it fell", () => {
    for (const [flight, rise] of [
      [against, 0.6],
      [{ ...against, steps: 7 }, 7 * STEP_RISE],
    ] as const) {
      const c = chunk("c", [flight]);
      const ramps = flightRamps([c]);
      expect(ramps).toHaveLength(3);
      const shaped = shapeGrid(c.terrain, [], ramps);
      const h = (x: number, z: number) => terrainHeightAt(shaped, x, z);
      expect(h(4, 10)).toBeCloseTo(-0.4, 6);
      expect(h(7, 13)).toBeCloseTo(-0.4 + rise / 2, 6);
      expect(h(10, 10)).toBeCloseTo(-0.4 + rise, 6);
      // Off the flight, past its corridor and blend, the ground stays.
      expect(h(7, 5)).toBeCloseTo(-0.7, 6);
    }
  });

  it("keeps the ground 2 m off a flight's band where a grid point at its edge climbs with it (G-1544)", () => {
    // The import's 5 m grid far off the city, flat; a flight north along x 11 m, 10 risers: its band of 3 m reaches the
    // points at x 12.5. On a 2.5 m grid they pulled the ground at x 14.5, 2 m off the band, up by a fifth of their rise.
    const [x0, z0] = [10_000, 10_000];
    const terrain = { originX: x0, originZ: z0, cell: 5, cols: 5, rows: 9, heights: Array<number>(45).fill(0) };
    const flights = flightRampsOf([{ id: "w1", line: [x0 + 11, z0 + 10, x0 + 11, z0 + 30], steps: 10 }], (_, z) => (z > z0 + 20 ? -0.5 : 0));
    const laid = laidWith({ terrain }, [], flights);
    expect(terrainHeightAt(laid, x0 + 11, z0 + 30)).toBeCloseTo(10 * STEP_RISE, 6);
    for (let z = z0 + 10; z <= z0 + 30; z += 0.5) expect(Math.abs(terrainHeightAt(laid, x0 + 14.5, z)), `z ${z - z0}`).toBeLessThanOrEqual(0.05);
  });

  it("leaves a flight the terrain climbs or about level, and takes one in two chunks once", () => {
    expect(flightRamps([chunk("c", [{ id: "w2", line: [10, 10, 4, 10] }])])).toEqual([]);
    expect(flightRamps([chunk("c", [{ id: "w3", line: [4, 10, 5, 10] }])])).toEqual([]);
    expect(flightRamps([chunk("a", [against]), chunk("b", [against])])).toHaveLength(3);
  });
});

describe("flights' ramps in the city (G-236)", () => {
  const chunkAt = (x: number, z: number) => MAP_CHUNKS.find((c) => x >= c.bounds.minX && x <= c.bounds.maxX && z >= c.bounds.minZ && z <= c.bounds.maxZ)!;
  const map = (x: number, z: number) => terrainHeightAt(chunkAt(x, z).terrain, x, z);
  const game = (x: number, z: number) => terrainHeightAt(SHAPED_TERRAIN.get(chunkAt(x, z).id)!, x, z);

  it("ramps the cathedral's portal steps w66335060 from their foot on the square up 7 risers", () => {
    // The flight and the landing past its top. The other two are Podwale's raw steps w1021530105 (778.3; -13.5), 0.47 m
    // up on the terrain falling the other way (ADR-0114, to the curator's review). Chopina's raw steps lie west of x -200 (18.12).
    const cathedral = FLIGHT_RAMPS.filter((r) => r.a.x > -200 && r.a.x < 700);
    expect(cathedral).toHaveLength(2);
    expect(FLIGHT_RAMPS.filter((r) => r.a.x >= 760).map((r) => r.a.x)).toEqual([780.4, 778.3]);
    const { a, b, ya, yb } = cathedral.find((r) => r.ya !== r.yb)!;
    expect([a.x, a.z, b.x, b.z]).toEqual([597.3, -185.3, 603.5, -184.6]);
    expect(yb - ya).toBeCloseTo(7 * STEP_RISE, 6);
    // The foot stays on the square's terrain; the top climbs 0.76 of 1.12 m: the grid row 2.1 m off
    // the axis, beside the band, keeps the map's height and pulls the top down bilinearly.
    expect(Math.abs(game(a.x, a.z) - map(a.x, a.z))).toBeLessThanOrEqual(0.05);
    expect(game(b.x, b.z) - game(a.x, a.z)).toBeGreaterThan(0.7);
  });

  it("leaves the ground 2 m or more off a flight's band as the map has it, but in the building it climbs into", () => {
    const off = (x: number, z: number, r: (typeof FLIGHT_RAMPS)[number]) => {
      const [dx, dz] = [r.b.x - r.a.x, r.b.z - r.a.z];
      const t = Math.max(0, Math.min(1, ((x - r.a.x) * dx + (z - r.a.z) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - r.a.x - t * dx, z - r.a.z - t * dz) - r.width / 2;
    };
    // The ground level across another flight is that one's own (G-2278, `step-bands.test.ts`).
    const bands = MAP_CHUNKS.flatMap((c) => stepBandsOf(c.id)).map(bandReach);
    const byBand = (x: number, z: number) => bands.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
    let checked = 0;
    for (const r of FLIGHT_RAMPS) {
      for (let x = Math.min(r.a.x, r.b.x) - 12; x <= Math.max(r.a.x, r.b.x) + 12; x += 0.5) {
        for (let z = Math.min(r.a.z, r.b.z) - 12; z <= Math.max(r.a.z, r.b.z) + 12; z += 0.5) {
          // The steps under the retaining walls shape their own ground (T-351, `breaklines.test.ts`).
          if (FLIGHTS.some((q) => off(x, z, q) < 2) || inBuilding(x, z) || nearBreakline(x, z) || byBand(x, z)) continue;
          checked++;
          expect(Math.abs(game(x, z) - map(x, z)), `(${x.toFixed(1)}, ${z.toFixed(1)})`).toBeLessThanOrEqual(0.05);
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
  });

  it("leaves every chunk's terrain a cell or more off a flight's band as the pads and the steps' ramps shape it on the import's grid (G-236 round 3)", () => {
    // A point of the finer grid is moved only within a band; bilinear, it moves the ground up to a cell's diagonal past it.
    const reach = (r: (typeof FLIGHT_RAMPS)[number]) => r.width / 2 + STEPS_CELL * Math.SQRT2 + 0.05;
    const near = (flights: typeof FLIGHTS, x: number, z: number) =>
      flights.some((r) => {
        const [dx, dz] = [r.b.x - r.a.x, r.b.z - r.a.z];
        const t = Math.max(0, Math.min(1, ((x - r.a.x) * dx + (z - r.a.z) * dz) / (dx * dx + dz * dz)));
        return Math.hypot(x - r.a.x - t * dx, z - r.a.z - t * dz) < reach(r);
      });
    // The building sites' digs (ADR-0087) shape their own ground, a cell's diagonal past their blend (`construction-sites.test.ts`).
    const dug = (x: number, z: number) =>
      DIG_PADS.some((p) => {
        const m = p.blend + FLIGHT_CELL * Math.SQRT2 + 0.05;
        return x > p.rect.minX - m && x < p.rect.maxX + m && z > p.rect.minZ - m && z < p.rect.maxZ + m;
      });
    let worst = 0;
    for (const c of MAP_CHUNKS) {
      const before = shapeGrid(w3Grid(c.terrain), PADS, RAMPS);
      const after = FLIGHTS_SHAPED.get(c.id)!;
      // Only the flights that reach into the chunk can be near a point of it (asked of all, the points took up to 88% of the limit in CI).
      const b = c.bounds;
      const here = FLIGHTS.filter((r) => {
        const m = reach(r);
        return Math.min(r.a.x, r.b.x) - m <= b.maxX && Math.max(r.a.x, r.b.x) + m >= b.minX && Math.min(r.a.z, r.b.z) - m <= b.maxZ && Math.max(r.a.z, r.b.z) + m >= b.minZ;
      });
      for (let x = c.bounds.minX; x <= c.bounds.maxX; x += 0.5) {
        for (let z = c.bounds.minZ; z <= c.bounds.maxZ; z += 0.5) {
          if (!near(here, x, z) && !dug(x, z)) worst = Math.max(worst, Math.abs(terrainHeightAt(after, x, z) - terrainHeightAt(before, x, z)));
        }
      }
    }
    expect(worst).toBeLessThan(1e-6);
  });

  it("are the city's terrain with the walls' steps (T-351), the steep ways (G-755) and the ground kept under the bridges' decks after them (G-736), the seams stitched last (G-748), the castle's stairs over them in cells of their own (G-849), and the ground level across the flights last (G-2278)", () => {
    const ways = new Map([...BROKEN].map(([id, g]) => [id, shapeWays(flightGrid(g, waySegments(WAY_RAMPS)), WAY_RAMPS)]));
    const stitched = stitchSeams(MAP_CHUNKS, underDecks(MAP_CHUNKS, ways));
    expect(new Map([...SHAPED_TERRAIN].map(([id, g]) => [id, g.heights]))).toEqual(new Map([...stitched].map(([id, g]) => [id, g.heights])));
    expect(new Map(SHAPED_TERRAIN)).toEqual(new Map([...stitched].map(([id, g]) => [id, levelBands(fineUnder(g, CASTLE_RAMPS, CASTLE_CELL), stepBandsOf(id))])));
  });

  it("refines a grid by a whole factor without moving its surface", () => {
    const g = { originX: 0, originZ: 0, cell: 5, cols: 3, rows: 2, heights: [0, 1, 3, 2, -1, 4] };
    const fine = refineGrid(g, 2.5);
    expect([fine.cols, fine.rows, fine.cell]).toEqual([5, 3, 2.5]);
    for (const [x, z] of [[1.3, 0.7], [6.2, 4.9], [10, 5], [3.75, 2.5]] as const) expect(terrainHeightAt(fine, x, z)).toBeCloseTo(terrainHeightAt(g, x, z), 9);
    expect(refineGrid(g, 2)).toBe(g);
    expect(refineGrid(fine, 2.5)).toBe(fine);
  });
});
