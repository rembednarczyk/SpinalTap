import { describe, expect, it } from "vitest";
import type { StreetPropItem } from "../../../packages/core/src";
import { groundY } from "../../../packages/sim/src/content/lublin/terrain";
import { bikeWheelsFloating } from "./bike-wheels";
import { scanProps } from "./patrol-mesh";

/** A rack of two bikes `lift` over the ground; by default the one on flat ground at (245,9; −201,7). */
const rack = (lift: number, x = 245.9, z = -201.7, yaw = 0.79): StreetPropItem => ({ prop: "bike-rack", x, y: groundY(x, z) + lift, z, yaw, variant: 0 });

describe("bike-wheel-floating (G-1019)", () => {
  const props = scanProps();

  it("finds a rack standing 0.2 m over its ground, not one on it nor another kind", () => {
    expect(bikeWheelsFloating([rack(0.2), { ...rack(0.2), prop: "bench" }], props, groundY).map((f) => f.at)).toEqual(["245.9,-201.7"]);
    expect(bikeWheelsFloating([rack(0)], props, groundY)).toEqual([]);
  });

  it("keeps the bikes of the Fara's rack by Grodzka (665,5; 72,7), on a 17-21 % slope, on the ground", () => {
    expect(bikeWheelsFloating([rack(0, 665.5, 72.7, -1.18)], props, groundY)).toEqual([]);
  });
});
