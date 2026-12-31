import { describe, expect, it } from "vitest";
import type { StepFace } from "./steps-faces";
import { LEDGE, LONG, SHARE, SHOWS, stepsStripLedge, stepsUnderGround, treadOn } from "./steps-ground";

type Pt = { x: number; z: number };
const rect = (x0: number, z0: number, x1: number, z1: number): Pt[] => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
/** Two triangles over a rectangle, `y` at each of its corners. */
const tread = (r: readonly Pt[], y: (p: Pt) => number, up = true): StepFace[] => {
  const [a, b, c, d] = r.map((p) => ({ ...p, y: y(p) })) as [Pt & { y: number }, Pt & { y: number }, Pt & { y: number }, Pt & { y: number }];
  return [{ corners: [a, b, c], up }, { corners: [a, c, d], up }];
};
const band = (r: Pt[], y: (p: Pt) => number) => ({ ring: r, faces: tread(r, y) });

describe("a tread read on its own plane", () => {
  it("is as high as its plane there, the highest of two, and none off it or on a riser", () => {
    const slant = tread(rect(0, 0, 2, 1), (p) => p.x);
    expect(treadOn(slant, { x: 0.5, z: 0.3 })).toBeCloseTo(0.5, 9);
    expect(treadOn([...slant, ...tread(rect(0, 0, 1, 1), () => 0.8)], { x: 0.5, z: 0.3 })).toBeCloseTo(0.8, 9);
    for (const p of [{ x: 2.1, z: 0.5 }, { x: -0.1, z: 0.5 }, { x: 0.5, z: 1.1 }, { x: 0.5, z: -0.1 }]) expect(treadOn(slant, p)).toBeNull();
    expect(treadOn(tread(rect(0, 0, 2, 1), () => 0, false), { x: 0.5, z: 0.3 })).toBeNull();
  });
});

describe("the ground over a flight's treads (G-2278)", () => {
  // 10 m by 1 m, 1000 samples of 0.1 m: the ground over the first `w` metres of it.
  const over = (w: number, by: number) => stepsUnderGround([band(rect(0, 0, 10, 1), () => 1)], (x) => (x < w ? 1 + by : 0.9));

  it("is found over more than its share of the treads, with how deep they lie", () => {
    expect(over(3, 0.2)).toEqual([{ at: "5,1", what: "30% of the treads under the ground, up to 0.20 m" }]);
    expect(over(10 * SHARE + 0.1, 0.2)).toHaveLength(1);
    expect(over(10 * SHARE, 0.2)).toEqual([]);
  });

  it("is over a tread past the triangles' rounding", () => {
    expect(over(3, SHOWS + 0.001)).toHaveLength(1);
    expect(over(3, SHOWS - 0.001)).toEqual([]);
  });
});

describe("two strips of a flight side by side (G-2277)", () => {
  const run = { id: "w1/0", a: { x: 0, z: 0 }, b: { x: 4, z: 0 } };
  /** Strips to either side of the run's axis, the second `by` higher along its first `along` metres. */
  const strips = (by: number, along = 4) => stepsStripLedge([{ ...run, bands: [band(rect(0, -1, 4, 0), () => 1), band(rect(0, 0, along, 1), () => 1 + by), ...(along < 4 ? [band(rect(along, 0, 4, 1), () => 1)] : [])] }]);

  it("are a ledge where their treads stand over a centimetre apart", () => {
    expect(strips(LEDGE + 0.002)).toHaveLength(1);
    expect(strips(-LEDGE - 0.002)).toHaveLength(1);
    expect(strips(LEDGE - 0.002)).toEqual([]);
    expect(strips(0.3)[0]).toMatchObject({ at: "2,0" });
    expect(strips(0.3)[0]!.what).toBe("w1/0: strips up to 0.30 m apart along 3.95 m");
  });

  it("are one past a riser's own place: a ledge is a few reads long", () => {
    expect(strips(0.3, 0.05 * LONG + 0.02)).toHaveLength(1);
    expect(strips(0.3, 0.05 * LONG - 0.03)).toEqual([]);
  });

  it("have none past a lone strip's sides", () => {
    expect(stepsStripLedge([{ ...run, bands: [band(rect(0, -1, 4, 1), () => 1)] }])).toEqual([]);
  });
});
