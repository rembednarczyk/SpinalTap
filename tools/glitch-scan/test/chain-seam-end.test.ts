import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "../../../packages/sim/src/content/lublin/map-chunks";
import { ROAD_CHAINS, wholeMapChains } from "../../../packages/sim/src/content/lublin/roads";
import { tileOfChunk } from "../../osm-import/src/tile-files";
import { chainSeamEnds } from "./chain-seam-end";

/** Two chunks side by side at x = 100, the west one in tile A, the east one in tile B (or both in A). */
const chunks = [
  { id: "a-0-0", bounds: { minX: 0, maxX: 100, minZ: 0, maxZ: 100 } },
  { id: "b-0-0", bounds: { minX: 100, maxX: 200, minZ: 0, maxZ: 100 } },
];
const twoTiles = (c: { id: string }) => c.id[0]!;
const oneTile = () => "a";
const chain = (name: string, points: [number, number][], use = "cars") => ({ name, use, points });

describe("car streets ending blind on a tile's seam (chain-seam-end)", () => {
  it("finds a street cut at a tile's seam, and none joined across it, ending there for good, on a seam inside a tile or going on as another street", () => {
    const cut = [chain("X", [[20, 50], [100, 50.3]]), chain("X", [[100, 50.3], [180, 50]])];
    expect(chainSeamEnds(cut, chunks, twoTiles).map((f) => f.at)).toEqual(["100,50", "100,50"]);
    expect(chainSeamEnds([chain("X", [[20, 50], [100, 50.3], [180, 50]])], chunks, twoTiles)).toEqual([]);
    expect(chainSeamEnds([chain("X", [[20, 50], [100, 50.3]])], chunks, twoTiles)).toEqual([]);
    expect(chainSeamEnds(cut, chunks, oneTile)).toEqual([]);
    expect(chainSeamEnds([chain("X", [[20, 50], [100, 50.3]]), chain("Y", [[100, 50.3], [180, 50]])], chunks, twoTiles)).toEqual([]);
    // A deliveries street is not a car street; a car street 1.2 m short of the seam is not on it.
    expect(chainSeamEnds(cut.map((c) => ({ ...c, use: "deliveries" })), chunks, twoTiles)).toEqual([]);
    expect(chainSeamEnds([chain("X", [[20, 50], [98.8, 50]]), chain("X", [[98.8, 50], [180, 50]])], chunks, twoTiles)).toEqual([]);
  });

  it("finds the car chains cut where each tile's pieces are joined alone, and none of the whole map's", () => {
    expect(chainSeamEnds(ROAD_CHAINS, MAP_CHUNKS, (c) => tileOfChunk(c.bounds))).toEqual([]);
    const tiles = new Map<string, (typeof MAP_CHUNKS)[number][]>();
    for (const c of MAP_CHUNKS) tiles.set(tileOfChunk(c.bounds), [...(tiles.get(tileOfChunk(c.bounds)) ?? []), c]);
    const byTile = [...tiles.values()].flatMap((cs) => wholeMapChains(cs));
    // 28 car chains cross a tile's edge on the map of 5.12 (the curator's count): each cut leaves two ends on a seam.
    expect(chainSeamEnds(byTile, MAP_CHUNKS, (c) => tileOfChunk(c.bounds)).length).toBeGreaterThanOrEqual(28);
  });

  it("finds on the chunks' seams (K1, ADR-0115 B3b3) none of the whole map's car chains, and those joined chunk by chunk alone", () => {
    expect(chainSeamEnds(ROAD_CHAINS, MAP_CHUNKS, (c) => c.id)).toEqual([]);
    const byChunk = MAP_CHUNKS.flatMap((c) => wholeMapChains([c]));
    // More than the tiles' seams: the chunks inside a tile meet too.
    expect(chainSeamEnds(byChunk, MAP_CHUNKS, (c) => c.id).length).toBeGreaterThan(chainSeamEnds(byChunk, MAP_CHUNKS, (c) => tileOfChunk(c.bounds)).length);
  });
});
