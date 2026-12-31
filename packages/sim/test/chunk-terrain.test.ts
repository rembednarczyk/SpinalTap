import { describe, expect, it } from "vitest";
import { chunkTerrain } from "../src/content/lublin/chunk-terrain";
import { MAP_CHUNKS, STEEP_WAYS } from "../src/content/lublin/sites";
import { type SteepWay, laidWay } from "../src/content/lublin/steep-ways";
import { TERRAIN_BAKE } from "../src/content/lublin/terrain-bake.generated";
import { laidGrid } from "../src/content/lublin/terrain";
import { waysNear } from "../src/content/lublin/terrain-items";
import { wholeTerrain } from "./fixtures/terrain-bake";

/**
 * The terrain by chunk (ADR-0115): each chunk computed alone, from its own grid, the items near
 * it and what is baked with it (B3c6d1e), is to the bit the grid of the pass over the whole map
 * from the map's data alone, in any order the chunks are asked for.
 */

const WHOLE = wholeTerrain();
const bakedWay = (w: SteepWay) => {
  const at = TERRAIN_BAKE.ways[w.id];
  return at ? laidWay(w.line, at[0], at[1]) : null;
};
const fresh = () => chunkTerrain({ chunks: MAP_CHUNKS, laid: laidGrid, ways: (box) => (box ? waysNear(box) : STEEP_WAYS), laidWay: bakedWay, patch: (id) => TERRAIN_BAKE.patches[id] ?? [] });
const IDS = MAP_CHUNKS.map((c) => c.id);

describe("the terrain by chunk (ADR-0115)", () => {
  it("gives each chunk alone the whole map's grid, laying its own grid alone", () => {
    for (const id of IDS) {
      const terrain = fresh();
      expect(terrain.terrainOf(id), id).toEqual(WHOLE.stitched.get(id));
      // The decks' and the seams' points come with the chunk (B3c6d1e): no neighbour's grid is laid for them.
      expect(terrain.laidSoFar(), id).toEqual([id]);
    }
  });

  it("gives the same grids in the table's order, backwards and interleaved", () => {
    const interleaved = IDS.map((_, i) => IDS[(i * 7) % IDS.length]!);
    expect(new Set(interleaved).size).toBe(IDS.length);
    for (const order of [IDS, [...IDS].reverse(), interleaved]) {
      const terrain = fresh();
      for (const id of order) expect(terrain.terrainOf(id), id).toEqual(WHOLE.stitched.get(id));
    }
  });

  it("gives the steep ways' ramps of the whole map, in the ways' order", () => {
    const laid = [...WHOLE.ways.values()].flatMap((r) => r ?? []);
    expect(laid.length).toBeGreaterThan(0);
    expect(fresh().wayRamps()).toEqual(laid);
  });
});
