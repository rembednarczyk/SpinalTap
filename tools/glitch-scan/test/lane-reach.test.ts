import { describe, expect, it } from "vitest";
import { projectOn } from "../../../packages/sim/src/content/traffic";
import { withinReach } from "./lane-reach";

type Pt = readonly [number, number];

/** A fixed sequence in [0, 1): the same points every run. */
const sequence = (seed: number) => {
  let s = seed >>> 0;
  return (): number => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
};

describe("a point within reach of polylines (G-1831)", () => {
  const lines: Pt[][] = [
    [[0, 0], [40, 0], [40, 35], [-20, 60]],
    [[-100, -100], [-100, -100], [-60, -140]],
    [[200, 10], [10, 200]],
    [[5, 5]],
  ];
  const near = withinReach(lines, 2.5);
  const brute = (x: number, z: number) => lines.some((l) => projectOn(l, x, z).d < 2.5);

  it("answers as projectOn over every line, at random points and at the reach's very edge", () => {
    const rnd = sequence(1831);
    const points: [number, number][] = Array.from({ length: 20_000 }, () => [-150 + rnd() * 400, -180 + rnd() * 420]);
    for (const [x, z] of points) expect(near(x, z), `${x}, ${z}`).toBe(brute(x, z));
    let inside = 0;
    for (const [x, z] of [[20, 2.4999], [20, 2.5], [20, -2.5001], [42.4999, 17], [42.5, 17], [-102.4999, -100], [105, 105 + 2.5 * Math.SQRT2 - 1e-9], [16, 16], [32, -2.49]] as const) {
      expect(near(x, z), `${x}, ${z}`).toBe(brute(x, z));
      if (brute(x, z)) inside++;
    }
    expect(inside).toBeGreaterThan(3);
    expect(points.filter(([x, z]) => brute(x, z)).length).toBeGreaterThan(200);
  });

  it("answers for a nearer reach as projectOn, and refuses one past the grid's", () => {
    const rnd = sequence(1668);
    let inside = 0;
    for (let k = 0; k < 5000; k++) {
      const [x, z, within] = [-150 + rnd() * 400, -180 + rnd() * 420, rnd() * 2.5];
      const want = lines.some((l) => projectOn(l, x, z).d < within);
      expect(near(x, z, within), `${x}, ${z}, ${within}`).toBe(want);
      if (want) inside++;
    }
    expect(inside).toBeGreaterThan(20);
    expect(near(20, 1.5, 1.6)).toBe(true);
    expect(near(20, 1.5, 1.4)).toBe(false);
    expect(() => near(20, 1.5, 2.6)).toThrow();
  });

  it("finds a point across a cell's border from its segment, and none of a lone point's line", () => {
    expect(near(10, -2.4)).toBe(true);
    expect(near(15.9, 1)).toBe(true);
    expect(near(16.1, 1)).toBe(true);
    expect(near(5, 5)).toBe(false);
    expect(withinReach([[[5, 5]]], 2.5)(5, 5)).toBe(false);
    // A segment 2 m past a border of the 16 m cells, the point 2 m before it: in the point's cell all the same, on each side.
    expect(withinReach([[[17.5, 5], [17.5, 12]]], 2.5)(15.5, 8)).toBe(true);
    expect(withinReach([[[14.5, 5], [14.5, 12]]], 2.5)(16.5, 8)).toBe(true);
    expect(withinReach([[[5, 17.5], [12, 17.5]]], 2.5)(8, 15.5)).toBe(true);
    expect(withinReach([[[5, 14.5], [12, 14.5]]], 2.5)(8, 16.5)).toBe(true);
  });
});
