import { describe, expect, it } from "vitest";
import { type TerrainGrid, terrainHeightAt } from "@seki/core";
import { underDecks } from "../src/content/lublin/abutments";
import { chunkTerrain } from "../src/content/lublin/chunk-terrain";
import { deckGroundAt } from "../src/content/lublin/decks";
import { type SeamSource, stitchSeams, stitchedChunk } from "../src/content/lublin/seams";
import { flightGrid } from "../src/content/lublin/shape";
import { FLIGHT_RAMPS, MAP_CHUNKS, RAMPS, STEEP_WAYS } from "../src/content/lublin/sites";
import { shapeWays, wayRamps, waySegments } from "../src/content/lublin/steep-ways";
import { laidGrid, laidWith } from "../src/content/lublin/terrain";
import { decksNear, waysNear } from "../src/content/lublin/terrain-items";

/**
 * The terrain by chunk (ADR-0115): each chunk computed alone, from its neighbours, is to the bit
 * the grid of the pass over the whole map, in any order the chunks are asked for.
 */

/** The pass over the whole map, as `terrain.ts` laid it before ADR-0115: every grid with the whole map's ramps. */
const whole = (): Map<string, TerrainGrid> => {
  const laid = new Map(MAP_CHUNKS.map((c) => [c.id, laidWith(c, RAMPS, FLIGHT_RAMPS)]));
  const height = (x: number, z: number) => {
    const c = MAP_CHUNKS.find((k) => x >= k.bounds.minX && x <= k.bounds.maxX && z >= k.bounds.minZ && z <= k.bounds.maxZ);
    return c ? terrainHeightAt(laid.get(c.id)!, x, z) : 0;
  };
  const ramps = wayRamps(STEEP_WAYS, height, deckGroundAt);
  const shaped = new Map([...laid].map(([id, g]) => [id, shapeWays(flightGrid(g, waySegments(ramps)), ramps)]));
  return stitchSeams(MAP_CHUNKS, underDecks(MAP_CHUNKS, shaped));
};
const WHOLE = whole();
const fresh = () => chunkTerrain({ chunks: MAP_CHUNKS, laid: laidGrid, ways: (box) => (box ? waysNear(box) : STEEP_WAYS), decks: (box) => decksNear(box), ground: deckGroundAt });
const IDS = MAP_CHUNKS.map((c) => c.id);

describe("the terrain by chunk (ADR-0115)", () => {
  it("gives each chunk alone the whole map's grid, from its neighbourhood only", () => {
    const touch = (a: (typeof MAP_CHUNKS)[number]["bounds"], b: (typeof MAP_CHUNKS)[number]["bounds"]) => a.minX <= b.maxX && b.minX <= a.maxX && a.minZ <= b.maxZ && b.minZ <= a.maxZ;
    const ring = (ids: ReadonlySet<string>) => new Set(MAP_CHUNKS.filter((c) => MAP_CHUNKS.some((k) => ids.has(k.id) && touch(k.bounds, c.bounds))).map((c) => c.id));
    let most = 0;
    for (const id of IDS) {
      const terrain = fresh();
      expect(terrain.terrainOf(id), id).toEqual(WHOLE.get(id));
      most = Math.max(most, terrain.laidSoFar().length);
      // Its seams' owners touch it, and their cells are read off the chunks touching them: two rings.
      const near = ring(ring(new Set([id])));
      expect(terrain.laidSoFar().filter((k) => !near.has(k)), id).toEqual([]);
    }
    expect(most).toBeLessThan(IDS.length);
  }, 120_000);

  it("gives the same grids in the table's order, backwards and interleaved", () => {
    const interleaved = IDS.map((_, i) => IDS[(i * 7) % IDS.length]!);
    expect(new Set(interleaved).size).toBe(IDS.length);
    for (const order of [IDS, [...IDS].reverse(), interleaved]) {
      const terrain = fresh();
      for (const id of order) expect(terrain.terrainOf(id), id).toEqual(WHOLE.get(id));
    }
  }, 120_000);

  it("gives the steep ways' ramps of the whole map, in the ways' order", () => {
    const laid = new Map(MAP_CHUNKS.map((c) => [c.id, laidGrid(c)]));
    const height = (x: number, z: number) => {
      const c = MAP_CHUNKS.find((k) => x >= k.bounds.minX && x <= k.bounds.maxX && z >= k.bounds.minZ && z <= k.bounds.maxZ);
      return c ? terrainHeightAt(laid.get(c.id)!, x, z) : 0;
    };
    expect(fresh().wayRamps()).toEqual(wayRamps(STEEP_WAYS, height, deckGroundAt));
  });
});

describe("a chunk's seams from its neighbourhood (`stitchedChunk`)", () => {
  it("are what `stitchSeams` gives over the whole map, on random layouts of 10, 5, 2.5 and 1.25 m grids", () => {
    // The city has few chains of seams; these layouts have many: every cell beside every other, in shuffled table orders.
    let seed = 7;
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const SIZE = 20;
    for (let layout = 0; layout < 40; layout++) {
      // Odd layouts shift every other row half a chunk: the seams meet at T-junctions, not only at corners.
      const shift = layout % 2 === 0 ? 0 : SIZE / 2;
      const chunks: { id: string; bounds: { minX: number; maxX: number; minZ: number; maxZ: number } }[] = [];
      const grids = new Map<string, TerrainGrid>();
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const [minX, minZ] = [c * SIZE + (r % 2) * shift, r * SIZE];
          const cell = [10, 5, 2.5, 1.25][Math.floor(random() * 4)]!;
          const n = SIZE / cell + 1;
          const id = `${r}-${c}`;
          chunks.push({ id, bounds: { minX, maxX: minX + SIZE, minZ, maxZ: minZ + SIZE } });
          grids.set(id, { originX: minX, originZ: minZ, cell, cols: n, rows: n, heights: Array.from({ length: n * n }, () => random() * 3) });
        }
      }
      const order = chunks.map((c) => ({ c, k: random() })).sort((p, q) => p.k - q.k).map(({ c }) => c);
      const whole = stitchSeams(order, grids);
      const touch = (a: (typeof chunks)[number]["bounds"], b: (typeof chunks)[number]["bounds"]) => a.minX <= b.maxX && b.minX <= a.maxX && a.minZ <= b.maxZ && b.minZ <= a.maxZ;
      const src: SeamSource = {
        index: new Map(order.map((c, i) => [c.id, i])),
        chunk: (id) => chunks.find((c) => c.id === id)!,
        touching: (id) => order.filter((c) => c.id !== id && touch(c.bounds, chunks.find((k) => k.id === id)!.bounds)).map((c) => c.id),
        cell: (id) => grids.get(id)!.cell,
        grid: (id) => grids.get(id)!,
      };
      for (const { id } of chunks) expect(stitchedChunk(src, id), `layout ${layout}, ${id}`).toEqual(whole.get(id));
    }
  });
});
