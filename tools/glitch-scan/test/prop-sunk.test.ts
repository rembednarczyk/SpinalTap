import { describe, expect, it } from "vitest";
import type { StreetPropItem } from "../../../packages/core/src";
import { propsSunk } from "./prop-sunk";

/** The glitch scan's check `prop-sunk` (G-258): the paving 0.16 m over a flat terrain at 0. */
const piece = (prop: StreetPropItem["prop"], y: number, x = 0): StreetPropItem => ({ prop, x, y, z: 0, yaw: 0, variant: 0 });

describe("prop-sunk (G-258)", () => {
  it("finds a bench on the terrain under a raised sidewalk, not one on the paving nor a door", () => {
    const found = propsSunk([piece("bench", 0, 1), piece("bench", 0.16, 2), piece("door", 0, 3)], () => 0.16);
    expect(found.map((f) => f.at)).toEqual(["1.0,0.0"]);
  });
});
