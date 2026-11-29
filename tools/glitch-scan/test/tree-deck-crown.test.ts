import { describe, expect, it } from "vitest";
import type { StreetPropItem } from "../../../packages/core/src";
import { makeDeck } from "../../../packages/sim/src/world/deck";
import { treesThroughDeck } from "./tree-deck-crown";

/** The glitch scan's check `tree-crown-through-deck` (G-070): a deck 6 m over flat ground along z 20..24. */
const deck = makeDeck([0, 20, 100, 20, 100, 24, 0, 24], [0, 22, 100, 22], () => 6);
const piece = (z: number, y = 0): StreetPropItem => ({ prop: "tree", x: 50, y, z, yaw: 0, variant: 0x172 });

describe("tree-crown-through-deck (G-070)", () => {
  it("finds a tree whose crown reaches into the deck over it, not one far off it nor one on it", () => {
    expect(treesThroughDeck([deck], [piece(19), piece(40), piece(22, 6)]).map((f) => f.at)).toEqual(["50.0,19.0"]);
  });
});
