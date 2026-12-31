import { describe, expect, it } from "vitest";
import { bandHeight, crossFall, stationsOf } from "../src/content/lublin/step-bands";
import { STEEPEST, type StepRun, bendGround, runHeight } from "../src/content/lublin/step-landings";
import { MAX_WALK_SLOPE } from "../src/world/ground";

/** A way of runs through the points, its steps 3 m wide. */
const way = (...p: readonly (readonly [number, number])[]): StepRun[] => p.slice(1).map(([x, z], i) => ({ a: { x: p[i]![0], z: p[i]![1] }, b: { x, z }, half: 1.5 }));
const levels = (runs: StepRun[], corners: number[]) => bendGround(runs, corners).map((g) => g.level.map((l) => +l.toFixed(3)));
const ends = (runs: StepRun[], corners: number[]) => bendGround(runs, corners).map((g) => g.ends);

describe("the landings of a steps way at its bends (G-2278)", () => {
  it("are as deep as the flights lie over each other there: half their width at a right angle, none straight on", () => {
    expect(levels(way([0, 0], [8, 0], [8, 8]), [0, 2, 4])).toEqual([[0, 1.5], [1.5, 0]]);
    expect(levels(way([0, 0], [8, 0], [8, -8]), [0, 2, 4])).toEqual([[0, 1.5], [1.5, 0]]);
    expect(levels(way([0, 0], [8, 0], [16, 0]), [0, 2, 4])).toEqual([[0, 0], [0, 0]]);
    const sharp = levels(way([0, 0], [8, 0], [14, 6]), [0, 1, 2]);
    expect(sharp[0]![1]).toBeCloseTo(1.5 * Math.tan(Math.PI / 8), 3);
    // The wider of the two flights tells.
    const wide = way([0, 0], [8, 0], [8, 8]).map((r, i) => (i === 1 ? { ...r, half: 2 } : r));
    expect(levels(wide, [0, 1, 2])).toEqual([[0, 2], [2, 0]]);
  });

  it("are no deeper by a bend sharper than 126 degrees", () => {
    const back = (deg: number) => levels(way([0, 0], [20, 0], [20 + 20 * Math.cos((deg * Math.PI) / 180), 20 * Math.sin((deg * Math.PI) / 180)]), [0, 1, 2])[0]![1]!;
    expect(back(120)).toBeCloseTo(1.5 * Math.tan(Math.PI / 3), 3);
    expect(back(125)).toBeGreaterThan(back(120) + 0.2);
    expect(back(179)).toBeCloseTo(back(130), 3);
    expect(back(179)).toBeLessThan(3);
  });

  it("give way to the climb where the rest of the run would be steeper than STEEPEST, under what a walker climbs", () => {
    expect(STEEPEST).toBeLessThan(MAX_WALK_SLOPE * 0.9);
    const rise = (y: number) => levels(way([0, 0], [8, 0], [8, 8]), [0, y, y])[0]![1]!;
    expect(rise(6.5 * STEEPEST - 0.01)).toBe(1.5);
    expect(rise(7 * STEEPEST)).toBeCloseTo(1, 3);
    expect(rise(8 * STEEPEST + 0.1)).toBe(0);
  });

  it("take a whole run between two bends as short as they are, at the end the runs by it climb to more gently", () => {
    const zigzag = way([0, 0], [10, 0], [10, 2.9], [20, 2.9]);
    expect(ends(zigzag, [0, 1.5, 2.8, 5.8])).toEqual([[0, 2.8], [2.8, 2.8], [2.8, 5.8]]);
    expect(ends(zigzag, [0, 3, 4.3, 5.8])).toEqual([[0, 3], [3, 3], [3, 5.8]]);
    // Told by the runs next to it, not the way's first.
    expect(ends([...way([-9, -9], [-9, 0], [0, 0]), ...zigzag], [-9, -8, 0, 1.5, 2.8, 5.8]).slice(2)).toEqual([[0, 2.8], [2.8, 2.8], [2.8, 5.8]]);
    // By the length and the height of the run before it: after one 100 m long the 10 m before the landing decide, wherever the ground's zero is.
    const after = way([-100, 0], [0, 0], [10, 0], [10, 2.9], [20, 2.9]);
    for (const zero of [0, 10]) {
      const at = (...ys: number[]) => ends(after, [0, ...ys].map((y) => y + zero))[2]!.map((y) => +(y - zero).toFixed(6));
      expect(at(0, 3, 4.3, 5.8), `${zero}`).toEqual([3, 3]);
      expect(at(0, 1.5, 2.8, 5.8), `${zero}`).toEqual([2.8, 2.8]);
    }
    // The longer run before it bears more of the climb than the one after it, 10 m long.
    expect(ends(way([0, 0], [30, 0], [30, 2.9], [40, 2.9]), [0, 2, 4, 5])).toEqual([[0, 4], [4, 4], [4, 5]]);
    // A longer one climbs.
    expect(ends(way([0, 0], [10, 0], [10, 3.1], [20, 3.1]), [0, 1.5, 2.8, 5.8])).toEqual([[0, 1.5], [1.5, 2.8], [2.8, 5.8]]);
  });

  it("take a way's first or last run as short as its bend's at its free end's ground, and leave a lone run", () => {
    expect(ends(way([0, 0], [1.4, 0], [1.4, 9]), [1, 0.3, -2])).toEqual([[1, 1], [1, -2]]);
    expect(ends(way([0, 0], [9, 0], [9, 1.4]), [-2, 0.3, 1])).toEqual([[-2, 1], [1, 1]]);
    expect(ends(way([0, 0], [1.6, 0], [1.6, 9]), [1, 0.3, -2])).toEqual([[1, 0.3], [0.3, -2]]);
    expect(ends(way([0, 0], [1, 0]), [1, 0.5])).toEqual([[1, 0.5]]);
  });
});

describe("a run's ground between its bends (G-2278)", () => {
  const on = (t: number) => 0.3 * t + (t > 4 ? 0.1 : 0);
  const g = { level: [1, 2], ends: [on(0), on(8)] } as const;

  it("is level by a bend and past it, and climbs between as the map's does, squeezed", () => {
    expect([-1, 0, 0.99].map((t) => runHeight(g, 8, on, t))).toEqual([0, 0, 0]);
    expect([6.01, 8, 9].map((t) => runHeight(g, 8, on, t))).toEqual([on(8), on(8), on(8)]);
    // Half way of the 5 m that climb: half way of the run.
    expect(runHeight(g, 8, on, 3.49)).toBeCloseTo(0.3 * 3.984, 6);
    expect(runHeight(g, 8, on, 3.51)).toBeCloseTo(0.3 * 4.016 + 0.1, 6);
  });

  it("goes on as the map's past a free end", () => {
    const free = { level: [0, 2], ends: [on(0), on(8)] } as const;
    expect(runHeight(free, 8, on, -1)).toBeCloseTo(-0.3, 9);
    expect(runHeight({ level: [2, 0], ends: [on(0), on(8)] }, 8, on, 9)).toBeCloseTo(on(9), 9);
  });

  it("climbs evenly to a bend moved off the map's ground", () => {
    expect(runHeight({ level: [1, 2], ends: [0, 5] }, 8, on, 3.5)).toBeCloseTo(2.5, 9);
    expect(runHeight({ level: [1, 2], ends: [1, on(8)] }, 8, on, 3.5)).toBeCloseTo((1 + on(8)) / 2, 9);
  });

  it("is level all along a landing as long as the run", () => {
    expect([-1, 0.5, 1, 2].map((t) => runHeight({ level: [1, 0], ends: [2, 2] }, 1, on, t))).toEqual([2, 2, 2, 2]);
  });

  it("leaves two flights round a bend no step between them, nor one over the other's treads", () => {
    const [p, q] = way([0, 0], [8, 0], [8, 8]) as [StepRun, StepRun];
    const slope = (x: number, z: number) => 0.3 * x + 0.3 * z;
    const ground = bendGround([p, q], [0, 2.4, 4.8]);
    const rings = [[[0, -1.5], [9.5, -1.5], [6.5, 1.5], [0, 1.5]], [[9.5, -1.5], [9.5, 8], [6.5, 8], [6.5, 1.5]]].map((r) => [r.map(([x, z]) => ({ x: x!, z: z! }))]);
    const bands = [p, q].map((r, i) => ({ a: r.a, b: r.b, ys: stationsOf(r.a, r.b, slope, ground[i]), rings: rings[i]! }));
    const at = (x: number, z: number) => bandHeight(x, z, slope(x, z), bands);
    for (const [x, z] of [[7, -1], [7, 1], [9, -1], [9, 1], [8, 0]] as const) expect(at(x, z), `${x} ${z}`).toBeCloseTo(2.4, 2);
    for (const v of [-1.2, 0, 1.2]) for (let t = 1; t < 7.9; t += 0.1) {
      expect(Math.abs(at(t + 0.1, v) - at(t, v)), `${t.toFixed(1)} ${v}`).toBeLessThan(0.07);
      expect(Math.abs(at(8 + v, t + 0.1) - at(8 + v, t)), `${v} ${t.toFixed(1)}`).toBeLessThan(0.07);
    }
    expect(crossFall({ a: p.a, b: p.b, rings: [[{ x: 1, z: -1.4 }, { x: 7.9, z: -1.4 }, { x: 7.9, z: 1.4 }, { x: 1, z: 1.4 }]] }, at)).toBeLessThan(0.03);
  });
});
