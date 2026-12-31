import { type TerrainGrid, terrainHeightAt } from "@seki/core";
import { describe, expect, it } from "vitest";
import { BAND_CELL, LEVEL, PAST, type StepBand, bandHeight, crossFall, levelBands, stationsOf } from "../src/content/lublin/step-bands";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { stepBandsOf } from "../src/content/lublin/terrain-items";
import { groundY } from "../src/content/lublin/terrain";

/** A hillside climbing 0.2 along x and 0.4 across it along z, and a flight 6 m long and 3 m wide up x on it. */
const slope = (x: number, z: number) => 0.2 * x + 0.4 * z;
const rect = (x0: number, z0: number, x1: number, z1: number) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
const [a, b] = [{ x: 10, z: 20 }, { x: 16, z: 20 }];
const band: StepBand = { a, b, ys: stationsOf(a, b, slope), rings: [rect(10, 18.5, 13, 21.5), rect(13, 18.5, 16, 21.5)] };
const COLS = 17;
const hill: TerrainGrid = { originX: 0, originZ: 0, cell: 2.5, cols: COLS, rows: COLS, heights: Array.from({ length: COLS * COLS }, (_, i) => slope((i % COLS) * 2.5, Math.floor(i / COLS) * 2.5)) };
const at = (x: number, z: number) => bandHeight(x, z, slope(x, z), [band]);

describe("the ground level across a flight of steps (G-2278)", () => {
  it("is as high as on the flight's axis from side to side, and climbs along it as the map's", () => {
    for (const x of [10, 11.7, 13, 15.9]) for (const z of [18.5, 19, 20, 21.5]) expect(at(x, z), `${x} ${z}`).toBeCloseTo(slope(x, 20), 2);
  });

  it("keeps level a hand off its side, and is the map's from 0.55 m off it", () => {
    expect(at(13, 21.69)).toBeCloseTo(slope(13, 20), 2);
    const bank = at(13, 21.85);
    expect(bank).toBeGreaterThan(slope(13, 20) + 0.1);
    expect(bank).toBeLessThan(slope(13, 21.85) - 0.1);
    expect(at(13, 22.04)).not.toBe(slope(13, 22.04));
    expect(at(13, 22.06)).toBe(slope(13, 22.06));
  });

  it("eases into the slope over a metre past its ends, no steeper than a walker climbs", () => {
    expect(at(16.98, 21)).not.toBe(slope(16.98, 21));
    expect(at(17.02, 21)).toBe(slope(17.02, 21));
    for (let x = 15.5; x < 17.5; x += 0.1) for (const z of [19.5, 20, 20.5]) expect(Math.abs(at(x + 0.1, z) - at(x, z)), `${x.toFixed(1)} ${z}`).toBeLessThan(0.07);
  });

  it("is the lower of two flights' where they meet, so neither's treads are under it", () => {
    const over: StepBand = { ...band, ys: band.ys.map((y) => y + 0.5) };
    for (const bands of [[band, over], [over, band]]) expect(bandHeight(13, 19, 0, bands)).toBeCloseTo(slope(13, 20), 2);
  });

  it("reads its run's ground to PAST beyond its ends, past the map's edge as at the edge", () => {
    const len = (band.ys.length - 1) * ((6 + 2 * PAST) / (band.ys.length - 1));
    expect(len).toBeCloseTo(9, 9);
    expect(band.ys[0]).toBeCloseTo(slope(8.5, 20), 3);
    expect(band.ys.at(-1)).toBeCloseTo(slope(17.5, 20), 3);
    const cut = stationsOf(a, b, (x, z) => (x > 14.1 ? null : slope(x, z)));
    // Its stations are 0.6 m apart from 8.5: the last on the map at 13.9.
    expect(cut.at(-1)).toBeCloseTo(slope(13.9, 20), 3);
    expect(stationsOf(b, a, (x, z) => (x > 14.1 ? null : slope(x, z)))[0]).toBeCloseTo(slope(13.9, 20), 3);
  });

  it("tells how far the ground falls across a flight", () => {
    expect(crossFall(band, slope)).toBeCloseTo(0.6, 9);
    expect(crossFall(band, (x) => 0.2 * x)).toBeCloseTo(0, 9);
  });

  it("is laid in finer cells by the flight alone: the map's to the bit past a metre off it", () => {
    const laid = levelBands(hill, [band]);
    expect(laid.cell / laid.fine!.parts).toBe(BAND_CELL);
    expect(laid.heights).toBe(hill.heights);
    for (let x = 10.05; x < 16; x += 0.23) for (let z = 18.55; z < 21.5; z += 0.17) expect(terrainHeightAt(laid, x, z), `${x} ${z}`).toBeLessThan(slope(x, 20) + 0.03);
    for (let x = 0; x < 40; x += 0.37) for (const z of [17.4, 22.6]) expect(terrainHeightAt(laid, x, z), `${x} ${z}`).toBeCloseTo(slope(x, z), 9);
    expect(levelBands(hill, [])).toBe(hill);
    expect(levelBands(hill, [{ ...band, rings: [rect(100, 100, 103, 103)] }])).toBe(hill);
  });

  it("leaves a cell a wall's breakline crosses with its step", () => {
    const walled: TerrainGrid = { ...hill, breaks: [[{ x: 11, z: 12 }, { x: 11, z: 28 }]] };
    const laid = levelBands(walled, [band]);
    const cells = [...laid.fine!.cells.keys()].map((k) => k % (COLS - 1));
    expect(cells).not.toContain(4);
    expect(cells).toContain(5);
  });
});

describe("the ground under the map's flights (G-2278)", () => {
  it("falls across no flight it is laid under by more than a tread bears, but at bends", () => {
    const bands = MAP_CHUNKS.flatMap((c) => stepBandsOf(c.id));
    expect(bands.length).toBeGreaterThan(100);
    // The two worst on Podzamcze: a third of their steps lay under the ground, up to 0.67 m deep.
    for (const [x, z] of [[673.6, -197.7], [687, -184.3]] as const) {
      const s = bands.find((q) => Math.hypot((q.a.x + q.b.x) / 2 - x, (q.a.z + q.b.z) / 2 - z) < 1)!;
      expect(crossFall({ ...s, rings: s.rings.map((r) => r.map((p) => ({ x: p.x * 0.8 + x * 0.2, z: p.z * 0.8 + z * 0.2 }))) }, groundY)).toBeLessThan(LEVEL);
    }
  });
});
