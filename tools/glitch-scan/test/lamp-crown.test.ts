import { describe, expect, it } from "vitest";
import type { StreetPropItem } from "../../../packages/core/src";
import { lampsInCrown } from "./lamp-crown";

/**
 * The glitch scan's check `lamp-in-crown` (G-267), on a pair of the city's table: the road lamp
 * (695,8; 475,5) under the tree (696,5; 477,5) by Podzamcze, moved to the origin; the same lamp 30 m
 * off; a wall lantern under the crown.
 */
const piece = (prop: StreetPropItem["prop"], x: number, z: number, yaw: number, variant: number): StreetPropItem => ({ prop, x, y: 0, z, yaw, variant });

describe("lamp-in-crown (G-267)", () => {
  it("finds a lamp whose lantern hangs in a crown, not one clear of it nor a lamp on the wall", () => {
    const found = lampsInCrown([
      piece("tree", 0.7, 2, -2, 61738),
      piece("lamp-road", 0, 0, 1.73, 38343),
      piece("lamp-road", 30, 0, 1.73, 38343),
      piece("lamp-wall-lantern", 0.7, 1, 0, 0),
    ]);
    expect(found.map((f) => f.at)).toEqual(["0.0,0.0"]);
  });
});
