import "../src";
import { expect, it } from "vitest";
import { WALL_DIAGONAL } from "../src/systems/ai/nav-raster";

/**
 * The navigation's constants are made of a step's height whatever the order the package's modules load in (G-2318): the
 * rasters took it from `movement-system`, and once the patrol car's crew asked the steering for its ways they were loaded
 * before it and `WALL_DIAGONAL` came out NaN. No diagonal was a wall then, and chasers stood on the steps from Zamkowa's
 * viaduct (G-255).
 */
it("a diagonal step is a wall from a step's height up, the package loaded from its index", () => {
  expect(WALL_DIAGONAL).toBeCloseTo(0.495, 3);
});
