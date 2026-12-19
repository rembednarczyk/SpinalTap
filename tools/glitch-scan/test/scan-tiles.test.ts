import { describe, expect, it } from "vitest";
import { CONTENT_REACH } from "../../../packages/sim/src/content/lublin/content-reach.generated";
import { GROUND_PLAN_TABLE } from "../../../packages/sim/src/content/lublin/ground-plan.generated";
import { readIndex } from "../../osm-import/src/tile-files.ts";
import { CORE_DISTRICTS, type TileIndex, districtOf, idList, keyTile, chunkTiles, loadTiles, resolveTiles, ringOf, scanScope } from "../src/scan-tiles.ts";

/**
 * The scan of some tiles (ADR-0114 E4, `scan-tiles.ts`): what it loads and which keys it holds to
 * the base. That its keys equal the whole scan's on its targets was measured on the city (ADR-0114 E4).
 */

/** A curated district `stare` on two tiles and a raw one `wies` on three, one far off. */
const INDEX: TileIndex = {
  tiles: [
    { id: "0_0", chunks: [{ id: "stare-0-0" }] },
    { id: "1_0", chunks: [{ id: "stare-1-0" }, { id: "stare-1-1" }] },
    { id: "5_5", chunks: [{ id: "wies-0-0" }] },
    { id: "6_5", chunks: [{ id: "wies-1-0" }] },
    { id: "9_9", chunks: [{ id: "wies-4-4" }] },
  ],
};
const REACH = { "5_5": ["6_5"], "6_5": ["5_5"], "9_9": [] };
const CORE = ["stare"];

describe("the scan of some tiles (ADR-0114 E4)", () => {
  it("reads lists, districts and the ring of a tile", () => {
    expect(idList(" 5_5, 6_5 ,,")).toEqual(["5_5", "6_5"]);
    expect(idList(undefined)).toEqual([]);
    expect(districtOf("stare-miasto-1-0")).toBe("stare-miasto");
    expect(ringOf("0_-1")).toEqual(["-1_-2", "0_-2", "1_-2", "-1_-1", "1_-1", "-1_0", "0_0", "1_0"]);
  });

  it("takes a district's name for its tiles, in the index's order, and throws on what is neither", () => {
    expect(resolveTiles(["9_9", "wies"], INDEX)).toEqual(["5_5", "6_5", "9_9"]);
    expect(resolveTiles(["1_0"], INDEX)).toEqual(["1_0"]);
    expect(() => resolveTiles(["miasto"], INDEX)).toThrow(/no tile nor district/);
  });

  it("loads the targets, their reach and ring and the curated districts, not a raw tile far off", () => {
    expect(loadTiles(["5_5"], INDEX, REACH, CORE)).toEqual(["0_0", "1_0", "5_5", "6_5"]);
    expect(loadTiles(["9_9"], INDEX, REACH, CORE)).toEqual(["0_0", "1_0", "9_9"]);
    expect(() => loadTiles(["7_7"], INDEX, REACH, CORE)).toThrow(/no tile 7_7/);
  });

  it("loads the curated map for every tile, and the raw Czechówka valley's tiles but its deck's only with a target they are read by (ADR-0114 E5, G-1609)", () => {
    const index = readIndex();
    const curated = index.tiles.filter((t) => t.chunks.some((c) => CORE_DISTRICTS.includes(districtOf(c.id)))).map((t) => t.id);
    expect(index.tiles.filter((t) => !curated.includes(t.id)).flatMap((t) => t.chunks.map((c) => districtOf(c.id)))).toEqual(expect.arrayContaining(["czechowka"]));
    for (const t of index.tiles) expect(loadTiles([t.id], index, CONTENT_REACH)).toEqual(expect.arrayContaining(curated));
    // The quay's content reads no tile of the valley; the simulation's ground plan reads the tile of the valley's deck (G-1609).
    const tileOf = chunkTiles(index);
    const planned = new Set(GROUND_PLAN_TABLE.decks.map(([id]) => tileOf.get(id)));
    expect(loadTiles(["10_1"], index, CONTENT_REACH)).toEqual(index.tiles.map((t) => t.id).filter((id) => curated.includes(id) || planned.has(id)));
    expect(loadTiles(["10_1"], index, CONTENT_REACH)).not.toEqual(expect.arrayContaining(["1_1", "0_2", "1_2"]));
  });

  it("loads the tile of every chunk the simulation's ground plan names, whatever the targets (G-1609)", () => {
    // A world set up over the loaded chunks throws on a deck whose chunk is not among them (`ground-plan.ts`).
    const index = readIndex();
    const tileOf = chunkTiles(index);
    const planned = [...new Set(GROUND_PLAN_TABLE.decks.map(([id]) => tileOf.get(id)))];
    expect(planned).not.toContain(undefined);
    for (const t of index.tiles) expect(loadTiles([t.id], index, CONTENT_REACH)).toEqual(expect.arrayContaining(planned));
    expect(loadTiles(["9_9"], INDEX, REACH, CORE, ["wies-1-0"])).toEqual(["0_0", "1_0", "6_5", "9_9"]);
  });

  it("holds the targets' keys to the base and keeps the rest of it, the keys with no tile too", () => {
    const tileOf = chunkTiles(INDEX);
    expect(keyTile("wies-1-0 3,4", tileOf)).toBe("6_5");
    expect(keyTile("poza 3,4", tileOf)).toBeUndefined();
    expect(keyTile("? a building", tileOf)).toBeUndefined();
    const scope = scanScope(["5_5"], ["0_0", "1_0", "5_5", "6_5"], INDEX, REACH);
    const base = new Map([
      ["stare-0-0 1,1", 1],
      ["wies-0-0 2,2", 2],
      ["wies-1-0 3,3", 1],
      ["poza 4,4", 1],
      ["? a building", 1],
    ]);
    expect([...scope.within(base).keys()]).toEqual(["wies-0-0 2,2"]);
    expect(scope.tiles).toEqual(["5_5"]);
    // `accept` wrote one key of the target, gone its old one, and a key of another tile it may not write.
    const after = scope.baseAfter(base, new Map([["wies-0-0 7,7", 1], ["wies-1-0 9,9", 1]]));
    expect([...after.keys()].sort()).toEqual(["? a building", "poza 4,4", "stare-0-0 1,1", "wies-0-0 7,7", "wies-1-0 3,3"]);
  });

  it("is the whole scan without targets, and throws when its process loaded too few tiles", () => {
    const whole = scanScope([], [], INDEX, REACH);
    expect(whole.tiles).toBeUndefined();
    expect(whole.baseAfter(new Map([["a 1,1", 1]]), new Map([["b 2,2", 1]]))).toEqual(new Map([["b 2,2", 1]]));
    expect(scanScope(["5_5"], [], INDEX, REACH).tiles).toEqual(["5_5"]);
    expect(() => scanScope(["5_5"], ["0_0", "1_0", "5_5"], INDEX, REACH)).toThrow(/tiles 6_5 not loaded/);
    expect(scanScope(["5_5"], ["5_5", "6_5"], INDEX, REACH).tiles).toEqual(["5_5"]);
  });
});
