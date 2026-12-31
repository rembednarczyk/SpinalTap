import { describe, expect, it } from "vitest";
import type { Pt } from "../src/geometry.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { Site } from "../src/props-site.ts";
import { LANE_PAST, inStepsLane, stepRunsNear, stepsRule } from "../src/props-steps.ts";

describe("the runs of steps near a point", () => {
  const chunk = { id: "c", bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, buildings: [], streets: [], ground: [], stepRuns: [{ id: "w1/0", run: [0, 0, 0, 10] }, { id: "w1/0", run: [0, 0, 0, 10] }] } as unknown as LublinChunkData;
  const near = (x: number, z: number, r = 2) => stepRunsNear(new Site([chunk]), { x, z }, r).length;

  it("are those within reach of an end along them, and 8 m across: farther than the widest flight's side", () => {
    expect([near(0, 5), near(0, -1.9), near(0, -2.1), near(0, 11.9), near(0, 12.1)]).toEqual([1, 1, 0, 1, 0]);
    expect([near(7.9, 5), near(-7.9, 5), near(8.1, 5), near(-8.1, 5)]).toEqual([1, 1, 0, 0]);
    expect(stepRunsNear(new Site([chunk]), { x: 0, z: 5 }, 2)[0]).toMatchObject({ ux: 0, uz: 1 });
  });
});

/** A flight 4 m long and 10 m wide up x from the origin, on paving 12 m wide with a lawn past it and a road past x = 20. */
const site = {
  onSteps: (p: Pt) => p.x >= 0 && p.x <= 4 && Math.abs(p.z) <= 5,
  surfaceAt: (p: Pt) => (p.x > 20 ? "road" : Math.abs(p.z) <= 6 ? "walk" : "green"),
  chunks: [{ stepRuns: [{ id: "w1/0", run: [0, 0, 4, 0] }] }],
} as unknown as Site;

describe("a lamp by a flight of steps (G-2279)", () => {
  it("stands in its lane on it and straight on past its ends, not beside it", () => {
    expect(LANE_PAST).toBe(2.5);
    for (const [x, z, lane] of [[2, 0, true], [6.4, 4, true], [-2.4, -4, true], [6.6, 4, false], [-2.6, -4, false], [6, 5.2, true], [6, 5.4, false], [6, -5.4, false], [2, 5.2, true], [2, 5.4, false]] as const) expect(inStepsLane(site, { x, z }), `${x} ${z}`).toBe(lane);
  });

  it("stands in the lane of a flight that climbs across the map's x and away from its origin", () => {
    const north = { ...site, onSteps: (p: Pt) => Math.abs(p.x - 30) <= 5 && p.z >= 40 && p.z <= 44, chunks: [{ stepRuns: [{ id: "w1/0", run: [30, 40, 30, 44] }] }] } as unknown as Site;
    for (const [x, z, lane] of [[34, 46.4, true], [26, 37.6, true], [34, 46.6, false], [35.4, 46, false], [35.2, 46, true]] as const) expect(inStepsLane(north, { x, z }), `${x} ${z}`).toBe(lane);
  });

  it("keeps its foot off steps no run is known of", () => {
    const bare = { ...site, chunks: [] } as unknown as Site;
    expect([5.2, 5.4].map((z) => inStepsLane(bare, { x: 2, z }))).toEqual([true, false]);
  });

  it("is a lamp's rule: another piece in the lane stays on its own surface", () => {
    const rule = stepsRule(site, "bench", "walk", { x: 6, z: 4 });
    expect([rule.move({ x: 6, z: 4 }), rule.bad({ x: 6, z: 4 }), rule.ground({ x: 6, z: 4 }), rule.ground({ x: 6, z: 7 })]).toEqual([false, false, true, false]);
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
