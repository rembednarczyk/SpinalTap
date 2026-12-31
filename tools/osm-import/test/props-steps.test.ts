import { describe, expect, it } from "vitest";
import type { Pt } from "../src/geometry.ts";
import type { Site } from "../src/props-site.ts";
import { LANE_PAST, inStepsLane, stepsRule } from "../src/props-steps.ts";

/** A flight 4 m long and 10 m wide up x from the origin, on paving 12 m wide with a lawn past it and a road past x = 20. */
const site = {
  onSteps: (p: Pt) => p.x >= 0 && p.x <= 4 && Math.abs(p.z) <= 5,
  surfaceAt: (p: Pt) => (p.x > 20 ? "road" : Math.abs(p.z) <= 6 ? "walk" : "green"),
  stepRunsNear: () => [{ ux: 1, uz: 0 }],
} as unknown as Site;

describe("a lamp by a flight of steps (G-2279)", () => {
  it("stands in its lane on it and straight on past its ends, not beside it", () => {
    expect(LANE_PAST).toBe(2.5);
    for (const [x, z, lane] of [[2, 0, true], [6.4, 4, true], [-2.4, -4, true], [6.6, 4, false], [-2.6, -4, false], [6, 5.2, true], [6, 5.4, false], [2, 5.2, true], [2, 5.4, false]] as const) expect(inStepsLane(site, { x, z }), `${x} ${z}`).toBe(lane);
  });

  it("steps out of the lane onto the paving or the green beside it, and goes rather than stand in one", () => {
    const rule = stepsRule(site, "lamp-candelabra", "walk", { x: 6, z: 4 });
    expect(rule.move({ x: 6, z: 4 })).toBe(true);
    expect([{ x: 6, z: 4.8 }, { x: 6, z: 5.6 }, { x: 6, z: 6.4 }, { x: 21, z: 0 }].map(rule.ground)).toEqual([false, true, true, false]);
    expect([{ x: 6, z: 4.8 }, { x: 6, z: 5.6 }].map(rule.bad)).toEqual([true, false]);
  });

  it("keeps to its own surface where it stands in no lane", () => {
    const rule = stepsRule(site, "lamp-candelabra", "walk", { x: 10, z: 0 });
    expect(rule.move({ x: 10, z: 0 })).toBe(false);
    expect([{ x: 10, z: 5 }, { x: 10, z: 7 }].map(rule.ground)).toEqual([true, false]);
    expect(rule.bad({ x: 6, z: 0 })).toBe(true);
  });
});
