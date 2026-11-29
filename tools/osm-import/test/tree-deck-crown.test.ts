import { describe, expect, it } from "vitest";
import { TREE_CROWN, measuredTreeVariant, treeHeight, treeScale, treeSpread } from "../../../packages/core/src/world/trees.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { Site } from "../src/props-site.ts";
import { DECK_DEPTH } from "../../../packages/sim/src/world/deck.ts";
import { DECK_UNDERSIDE, treeVariant } from "../src/tree-heights.ts";

/**
 * A crown clear of a bridge's deck over it (G-070): the lime by Zamkowa's viaduct (n4548010652,
 * 11.6 m from the surface model) stood 5.7 m under the deck and grew its crown 3.6 m up through the
 * deck. Here a valley 100 x 60 m, 6 m high at its sides and 0 in its middle, and a footbridge over
 * it from side to side along z 20..24, its walk at 6 m and its underside at 5.1 m.
 */
const site = new Site([
  {
    id: "test-0-0",
    district: "kanal",
    bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 60 },
    terrain: { originX: 0, originZ: 0, cell: 50, cols: 3, rows: 2, heights: [6, 0, 6, 6, 0, 6] },
    buildings: [],
    ground: [{ surface: "footway", bridge: true, outline: [0, 20, 100, 20, 100, 24, 0, 24], deck: [0, 22, 100, 22] }],
    streets: [],
    markings: [],
    pois: [],
  } satisfies LublinChunkData,
]);

const seeds = [0x70, 0x71, 0x72];
const reachOf = (v: number): number => TREE_CROWN[v % 3]! * treeScale(v) * treeSpread(v);

describe("a crown under a bridge's deck (G-070)", () => {
  it("narrows a tree 4 m off a deck lower than its top short of the deck, at its measured height", () => {
    for (const seed of seeds) {
      const v = treeVariant(site, { x: 50, z: 16 }, seed, undefined, 12);
      expect(reachOf(v), `seed ${seed}`).toBeLessThan(4);
      expect(Math.abs(treeHeight(v) - 12)).toBeLessThan(0.2);
    }
  });

  it("takes the deck's underside where the sim draws it", () => {
    expect(DECK_UNDERSIDE).toBe(DECK_DEPTH);
  });

  it("leaves a tree under the deck's underside its full crown", () => {
    for (const seed of seeds) expect(treeVariant(site, { x: 50, z: 16 }, seed, undefined, 4)).toBe(measuredTreeVariant(seed, 4));
  });
});
