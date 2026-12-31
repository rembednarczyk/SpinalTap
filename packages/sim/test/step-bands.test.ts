import { type TerrainGrid, terrainHeightAt } from "@seki/core";
import { describe, expect, it } from "vitest";
import { BAND_CELL, FILL, LEVEL, PAST, type StepBand, bandHeight, bandReach, crossFall, levelBands, stationsOf } from "../src/content/lublin/step-bands";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { stepBandsOf } from "../src/content/lublin/terrain-items";
import { groundY } from "../src/content/lublin/terrain";
import { MAX_WALK_SLOPE } from "../src/world/ground";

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
    expect(at(16.1, 20)).toBeCloseTo(slope(16.1, 20), 2);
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

  describe("at an open end, a path going off round its corner", () => {
    const y = (x: number, z: number, open?: readonly [boolean, boolean]) => bandHeight(x, z, slope(x, z), [{ ...band, ...(open ? { open } : {}) }]);

    it("is raised no more than FILL over the slope at its lower side, and is level again a metre in", () => {
      expect(FILL).toBe(0.05);
      // 1.4 m down the slope from the axis: 0.56 m under it.
      for (const [open, at, inward] of [[[false, true], 16, -1], [[true, false], 10, 1]] as const) {
        expect(y(at, 18.6, open)).toBeCloseTo(slope(at, 18.6) + 0.05, 6);
        expect(y(at - 0.1 * inward, 18.6, open)).toBeCloseTo(slope(at - 0.1 * inward, 18.6) + 0.05, 6);
        expect(y(at + 0.5 * inward, 18.6, open)).toBeCloseTo(slope(at + 0.5 * inward, 18.6) + 0.3, 6);
        expect(y(at + 0.84 * inward, 18.6, open)).toBeCloseTo(slope(at + 0.84 * inward, 18.6) + 0.47, 6);
        expect(y(at + 1.04 * inward, 18.6, open)).toBeCloseTo(slope(at + 1.04 * inward, 20), 2);
      }
    });

    it("is level as ever at its upper side, at the other end and where no path goes off", () => {
      expect(y(16, 21.4, [false, true])).toBeCloseTo(slope(16, 20), 2);
      expect(y(10, 18.6, [false, true])).toBeCloseTo(slope(10, 20), 2);
      expect(y(16, 18.6, [true, false])).toBeCloseTo(slope(16, 20), 2);
      for (const x of [10, 16]) expect(y(x, 18.6)).toBeCloseTo(slope(x, 20), 2);
    });

    it("lets a walker along the slope past its foot, where a level end stopped them", () => {
      const steepest = (open?: readonly [boolean, boolean]) => Math.max(...Array.from({ length: 30 }, (_, i) => Math.abs(y(16.15, 17 + i * 0.1 + 0.5, open) - y(16.15, 17 + i * 0.1, open)) / 0.5));
      expect(steepest([false, true])).toBeLessThan(MAX_WALK_SLOPE);
      expect(steepest()).toBeGreaterThan(MAX_WALK_SLOPE);
    });
  });

  it("is the lower of two flights' where they meet, so neither's treads are under it", () => {
    const over: StepBand = { ...band, a: { x: 10, z: 20.5 }, b: { x: 16, z: 20.5 }, ys: band.ys.map((y) => y + 0.5) };
    for (const bands of [[band, over], [over, band]]) expect(bandHeight(13, 19, 0, bands)).toBeCloseTo(slope(13, 20), 2);
  });

  it("falls to a lower flight beside it as a slope a walker climbs, no step between them, and is its own farther off", () => {
    // Side by side, 0.8 m apart in height: the higher from z 21.5 to 24.5.
    const higher: StepBand = { a: { x: 10, z: 23 }, b: { x: 16, z: 23 }, ys: band.ys.map((y) => y + 0.8), rings: [rect(10, 21.5, 16, 24.5)] };
    const y = (z: number) => bandHeight(13, z, 0, [band, higher]);
    const low = slope(13, 20);
    expect(y(21.4)).toBeCloseTo(low, 2);
    for (let z = 20; z < 24.4; z += 0.1) expect(Math.abs(y(z + 0.1) - y(z)) / 0.1, z.toFixed(1)).toBeLessThan(0.51);
    expect(y(22.7)).toBeCloseTo(low + 0.5, 2);
    expect(y(23.2)).toBeLessThan(low + 0.79);
    expect(y(23.4)).toBeCloseTo(low + 0.8, 2);
    // The lower flight has the farther one's slope nowhere on it, and off both the bank is as beside one.
    expect(bandHeight(13, 17.9, 0, [band, higher])).toBe(0);
  });

  it("falls to a flight up to 2.5 m off, whose box reaches as far", () => {
    const deep: StepBand = { a: { x: 10, z: 23 }, b: { x: 16, z: 23 }, ys: band.ys.map((y) => y + 3), rings: [rect(10, 21.5, 16, 25.5)] };
    const y = (z: number) => bandHeight(13, z, 0, [band, deep]);
    expect(y(23.95)).toBeLessThan(slope(13, 20) + 1.2);
    expect(y(24.05)).toBeCloseTo(slope(13, 20) + 3, 2);
    expect(bandReach(band)).toEqual({ minX: 7.5, maxX: 18.5, minZ: 16, maxZ: 24 });
  });

  it("does not fall to a flight whose end it is past: they meet at a bend, level there", () => {
    // The lower one ends at x 16, the higher runs across the way it goes on, 0.5 m off its end.
    const across: StepBand = { a: { x: 18, z: 14 }, b: { x: 18, z: 26 }, ys: Array.from({ length: 21 }, () => 20), rings: [rect(16.5, 14, 19.5, 26)] };
    const y = (x: number, z: number) => bandHeight(x, z, 0, [band, across]);
    expect(y(17, 20)).toBeCloseTo(20, 6);
    expect(y(16.6, 20)).toBeCloseTo(20, 6);
    // Nor before its start: the same flight told from its top.
    const back: StepBand = { ...band, a: b, b: a, ys: stationsOf(b, a, slope) };
    expect(bandHeight(17, 20, 0, [back, across])).toBeCloseTo(20, 6);
    // Beside it, short of its end, it does.
    const beside: StepBand = { ...across, a: { x: 14, z: 22 }, b: { x: 14, z: 30 }, rings: [rect(12.5, 21.8, 15.5, 30)] };
    expect(bandHeight(15, 22.5, 0, [band, beside])).toBeCloseTo(slope(15, 20) + 0.4, 2);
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
    // A ridge halfway from the axis to the side, level with both at the side: read inside the flight too.
    expect(crossFall(band, (x, z) => 0.2 * x + Math.max(0, 0.2 - Math.abs(z - 20.75)))).toBeCloseTo(0.2, 9);
  });

  it("is laid in finer cells by the flight alone: the map's to the bit past a metre off it", () => {
    const laid = levelBands(hill, [band]);
    expect(laid.cell / laid.fine!.parts).toBe(BAND_CELL);
    expect(laid.heights).toBe(hill.heights);
    for (let x = 10.05; x < 16; x += 0.23) for (let z = 18.55; z < 21.5; z += 0.17) expect(terrainHeightAt(laid, x, z), `${x} ${z}`).toBeLessThan(slope(x, 20) + 0.03);
    for (let x = 0; x < 40; x += 0.37) for (const z of [17.4, 22.6]) expect(terrainHeightAt(laid, x, z), `${x} ${z}`).toBeCloseTo(slope(x, z), 9);
    // The cells it moves alone, of those in its reach: 2.5 m ones from 1 m before its foot to 1 m past its top.
    expect([...laid.fine!.cells.keys()].map((k) => `${k % (COLS - 1)},${Math.floor(k / (COLS - 1))}`).sort()).toEqual(["3,7", "3,8", "4,7", "4,8", "5,7", "5,8", "6,7", "6,8"]);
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
    expect(bands.filter((s) => s.rings.length === 0 || s.rings.some((r) => r.length < 3))).toEqual([]);
    expect(LEVEL).toBe(0.005);
    // The treads' 5 cm over the ground, less the 2 cm a level tread may lie into it.
    const borne = 0.05 - 0.02;
    // The two worst on Podzamcze: a third of their steps lay under the ground, up to 0.67 m deep.
    for (const [x, z] of [[673.6, -197.7], [687, -184.3]] as const) {
      const s = bands.find((q) => Math.hypot((q.a.x + q.b.x) / 2 - x, (q.a.z + q.b.z) / 2 - z) < 1)!;
      expect(crossFall({ ...s, rings: s.rings.map((r) => r.map((p) => ({ x: p.x * 0.8 + x * 0.2, z: p.z * 0.8 + z * 0.2 }))) }, groundY)).toBeLessThan(borne);
    }
  });

  it("stops nobody on the path along the foot of the flight w1306444444, or on the one over the castle's upper landing", () => {
    // 0.5 m of ground is what a walker's slope is read over.
    const steepest = (x0: number, z0: number, x1: number, z1: number) => {
      const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.1);
      const at = (i: number) => groundY(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
      return Math.max(...Array.from({ length: n - 5 }, (_, i) => Math.abs(at(i + 5) - at(i)) / 0.5));
    };
    expect(steepest(-231.7, -20.6, -231.95, -16)).toBeLessThan(MAX_WALK_SLOPE);
    expect(steepest(802.45, 252, 802.3, 246)).toBeLessThan(MAX_WALK_SLOPE);
    expect(steepest(801.9, 237.3, 800.8, 232)).toBeLessThan(MAX_WALK_SLOPE);
  });
});
