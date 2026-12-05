import { describe, expect, it } from "vitest";
import { MAP_CHUNKS } from "../../../packages/sim/src/content/lublin/map-chunks";
import { ROAD_CHAINS, trafficPiecesOf, wholeMapChains } from "../../../packages/sim/src/content/lublin/roads";
import { uncoveredPieces } from "./chain-piece-uncovered";

const chain = (name: string, points: [number, number][], use = "cars") => ({ name, use, points });
const piece = (name: string, pts: [number, number][], use = "cars") => ({ name, use, pts });

describe("pieces of streets with traffic no chain runs along (chain-piece-uncovered)", () => {
  it("finds a piece off its street's chains, one of another use or name, and none on them", () => {
    const chains = [chain("X", [[0, 0], [50, 0], [50, 40]])];
    const at = (pieces: ReturnType<typeof piece>[]) => uncoveredPieces(chains, [{ id: "a-0-0", pieces }]).map((f) => f.at);
    expect(at([piece("X", [[10, 0], [50, 0], [50, 20]]), piece("X", [[0, 0.04], [5, 0]])])).toEqual([]);
    // Its end past the chain's, a stretch cutting the corner, another use, another name.
    expect(at([piece("X", [[40, 0], [60, 0]])])).toEqual(["60,0"]);
    expect(at([piece("X", [[40, 0], [50, 10]])])).toEqual(["45,5"]);
    expect(at([piece("X", [[0, 0], [5, 0]], "deliveries"), piece("Y", [[0, 0], [5, 0]])])).toEqual(["0,0", "0,0"]);
  });

  it("finds none on the whole map's chains, and the pieces of a chunk left out of them", () => {
    const pieces = MAP_CHUNKS.map((c) => ({ id: c.id, pieces: trafficPiecesOf(c) }));
    expect(pieces.flatMap((p) => p.pieces).length).toBeGreaterThan(200);
    expect(uncoveredPieces(ROAD_CHAINS, pieces)).toEqual([]);
    // A chunk a stale `map` layer leaves out of its streets' reach: its pieces lie on no chain.
    const left = MAP_CHUNKS.find((c) => c.id === "krakowskie-1-1")!;
    const found = uncoveredPieces(wholeMapChains(MAP_CHUNKS.filter((c) => c !== left)), pieces);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((f) => f.what.endsWith(`in ${left.id} off its chains`))).toBe(true);
  });
});
