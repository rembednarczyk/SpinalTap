import { describe, expect, it } from "vitest";
import { FULL_BONES, type FullBone, type Vec, holdOf, restOf, steadyHold } from "../src/full-math.ts";

/* What the import of every bone (G-2252) tells of a clip on its own: a limb's rest and a hand's weight. */

const none: Vec = [0, 0, 0];
const bind = (of: Partial<Record<FullBone, Vec>>) => ({ ...Object.fromEntries(FULL_BONES.map((b) => [b, none])), ...of }) as Record<FullBone, Vec>;
const LEANT = { elbow: [0, 0.35, 0], wrist: [0, 0.1, 0], knuckle: [0, 0.03, 0], speed: 0 } as const;

describe("the import of every bone", () => {
  it("a limb's rest goes by its way alone, not by how long it is", () => {
    const short = restOf("upperL", bind({ foreL: [-0.2, 0, 0] }));
    const long = restOf("upperL", bind({ foreL: [-30, 0, 0] }));
    short.forEach((v, i) => expect(v).toBeCloseTo(long[i]!, 6));
    expect(Math.abs(short[3])).toBeCloseTo(Math.SQRT1_2, 6);
  });

  it("a hand carries low, still and under its elbow, and nothing without one of these", () => {
    expect(holdOf(LEANT)).toBe(1);
    expect(holdOf({ ...LEANT, wrist: [0, 0.25, 0], elbow: [0, 0.5, 0] })).toBe(0);
    expect(holdOf({ ...LEANT, knuckle: [0, 0.14, 0] })).toBe(0);
    expect(holdOf({ ...LEANT, speed: 0.9 })).toBe(0);
    expect(holdOf({ ...LEANT, elbow: [0, 0.1, 0] })).toBe(0);
  });

  it("closes a gap of up to sixteen frames and comes down over four", () => {
    const leant = (gap: number): number[] => Array.from({ length: 100 }, (_, i) => (i >= 50 && i < 50 + gap ? 0 : 1));
    expect(Math.min(...steadyHold(leant(16)))).toBe(1);
    expect(Math.min(...steadyHold(leant(20)))).toBeLessThan(0.6);
    const step = steadyHold(Array.from({ length: 60 }, (_, i) => (i < 30 ? 1 : 0)));
    expect(step[25]).toBe(1);
    expect(step[26]).toBeLessThan(1);
    expect(step[33]).toBeGreaterThan(0);
    expect(step[34]).toBe(0);
  });
});
