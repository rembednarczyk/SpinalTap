import { describe, expect, it } from "vitest";
import { bandHeight, crossFall, stationsOf } from "../src/content/lublin/step-bands";
import { STEEPEST, type StepRun, bendGround, outerCorner, runHeight } from "../src/content/lublin/step-landings";
import { groundY } from "../src/content/lublin/terrain";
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
    // The run past the bend as steep: it has no room to give.
    const rise = (y: number) => levels(way([0, 0], [8, 0], [8, 8]), [0, y, 2 * y])[0]![1]!;
    expect(rise(6.5 * STEEPEST - 0.01)).toBe(1.5);
    expect(rise(7 * STEEPEST)).toBeCloseTo(1, 3);
    expect(rise(8 * STEEPEST + 0.1)).toBe(0);
  });

  it("take room from the next run by moving the bend up to 5 cm, towards the end of the one that is short of it", () => {
    const steep = 7 * STEEPEST;
    // 0.5 m short: the bend goes 5 cm, not the 0.275 m that would do.
    const bend = (y: readonly number[]) => +ends(way([0, 0], [8, 0], [8, 8]), [...y])[0]![1].toFixed(4);
    expect(bend([0, steep, steep])).toBeCloseTo(steep - 0.05, 4);
    expect(bend([0, -steep, -steep])).toBeCloseTo(0.05 - steep, 4);
    expect(bend([steep, steep, 0])).toBeCloseTo(steep - 0.05, 4);
    expect(levels(way([0, 0], [8, 0], [8, 8]), [0, steep, steep])[0]![1]).toBeCloseTo(1 + 0.05 / STEEPEST, 3);
    // As far as it is short where that is less, or as the next run has to spare; where both are whole not at all.
    expect(bend([0, 6.5 * STEEPEST + 0.02, 6.5 * STEEPEST + 0.02])).toBeCloseTo(6.5 * STEEPEST, 4);
    expect(bend([0, steep, steep + 6.5 * STEEPEST - 0.03])).toBeCloseTo(steep - 0.03, 4);
    expect(bend([0, 2, 4])).toBe(2);
    expect(bend([0, steep, 2 * steep])).toBeCloseTo(steep, 9);
  });

  it("take it at the sharper of a run's two bends", () => {
    const y = 6.2 * STEEPEST;
    // 1.5 m of landing at a right angle, 0.62 m at 45 degrees.
    expect(ends(way([0, 0], [8, 0], [8, 8], [14, 14]), [0, 0, y, y]).map((g) => g.map((h) => +h.toFixed(3)))).toEqual([[0, 0.05], [0.05, +y.toFixed(3)], [+y.toFixed(3), +y.toFixed(3)]]);
    expect(ends(way([14, 14], [8, 8], [8, 0], [0, 0]), [y, y, 0, 0]).map((g) => g.map((h) => +h.toFixed(3)))).toEqual([[+y.toFixed(3), +y.toFixed(3)], [+y.toFixed(3), 0.05], [0.05, 0]]);
    // A run by it that is one landing stays level, short of room itself or not.
    for (const g of [ends(way([0, 0], [1.4, 0], [1.4, 9]), [y, 0, 0]), ends(way([0, 0], [8, 0], [8, 2.9], [16, 2.9]), [0, 7 * STEEPEST, 7 * STEEPEST, 7 * STEEPEST]).slice(1)]) expect(g[0]![0]).toBe(g[0]![1]);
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
    // A longer one climbs, its bend moved by as much as one is.
    expect(ends(way([0, 0], [10, 0], [10, 3.1], [20, 3.1]), [0, 1.5, 2.8, 5.8])).toEqual([[0, 1.5], [1.5, 2.75], [2.75, 5.8]]);
  });

  it("take a way's first or last run as short as its bend's at its free end's ground, and leave a lone run", () => {
    expect(ends(way([0, 0], [1.4, 0], [1.4, 9]), [1, 0.3, -2])).toEqual([[1, 1], [1, -2]]);
    expect(ends(way([0, 0], [9, 0], [9, 1.4]), [-2, 0.3, 1])).toEqual([[-2, 1], [1, 1]]);
    expect(ends(way([0, 0], [1.6, 0], [1.6, 9]), [1, 0.3, -2])).toEqual([[1, 0.35], [0.35, -2]]);
    expect(ends(way([0, 0], [1, 0]), [1, 0.5])).toEqual([[1, 0.5]]);
  });
});

describe("the outer corner of a landing (G-2278)", () => {
  const corner = (...p: (readonly [number, number])[]) => outerCorner(...(way(...p) as [StepRun, StepRun]));

  it("fills the notch between two flights' square ends, on the outer side whichever way they turn", () => {
    expect(corner([0, 0], [8, 0], [8, 8])).toEqual([{ x: 8, z: 0 }, { x: 8, z: -1.5 }, { x: 9.5, z: -1.5 }, { x: 9.5, z: 0 }]);
    expect(corner([0, 0], [8, 0], [8, -8])).toEqual([{ x: 8, z: 0 }, { x: 8, z: 1.5 }, { x: 9.5, z: 1.5 }, { x: 9.5, z: 0 }]);
    expect(corner([0, 0], [0, 8], [8, 8])).toEqual([{ x: 0, z: 8 }, { x: -1.5, z: 8 }, { x: -1.5, z: 9.5 }, { x: 0, z: 9.5 }]);
    // As far out as the narrower of the two.
    const [p, q] = way([0, 0], [8, 0], [8, 8]) as [StepRun, StepRun];
    for (const [m, n] of [[p, { ...q, half: 2 }], [{ ...p, half: 2 }, q]] as const) expect(outerCorner(m, n)![1]).toEqual({ x: 8, z: -1.5 });
  });

  /** Two flights that turn by `deg`, and how far their corner sticks out of the bend, over half their width. */
  const turned = (deg: number) => corner([0, 0], [8, 0], [8 + 8 * Math.cos((deg * Math.PI) / 180), 8 * Math.sin((deg * Math.PI) / 180)]);
  const out = (deg: number) => { const c = turned(deg)![2]!; return Math.hypot(c.x - 8, c.z) / 1.5; };

  it("is where their sides meet, no farther out than 1.6 of half their width, and none where they go on nearly straight", () => {
    expect(turned(11)).toBeNull();
    expect(turned(12)).not.toBeNull();
    expect(out(100)).toBeCloseTo(1 / Math.cos((50 * Math.PI) / 180), 2);
    expect([out(104), out(120)]).toEqual([expect.closeTo(1.6, 2), expect.closeTo(1.6, 2)]);
  });
});

describe("the ground by the bends of the map's flights (G-2278)", () => {
  /** The steepest half a metre of the ground walked along the way through `p`, `v` m off its line. */
  const steepest = (p: readonly (readonly [number, number])[], v: number): number => {
    const runs = way(...p).map(({ a, b }) => ({ a, b, l: Math.hypot(b.x - a.x, b.z - a.z) }));
    const dirs = runs.map(({ a, b, l }) => [(b.x - a.x) / l, (b.z - a.z) / l] as const);
    const off = p.map(([x, z], i) => {
      const [m, n] = [dirs[Math.max(0, i - 1)]!, dirs[Math.min(dirs.length - 1, i)]!];
      const [nx, nz] = [-(m[1] + n[1]), m[0] + n[0]];
      const l = Math.hypot(nx, nz);
      const c = Math.max(0.5, (nz * n[0] - nx * n[1]) / l);
      return [x + (nx / l) * (v / c), z + (nz / l) * (v / c)] as const;
    });
    return Math.max(...way(...off).flatMap(({ a, b }) => {
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      const y = (t: number) => groundY(a.x + ((b.x - a.x) * t) / l, a.z + ((b.z - a.z) * t) / l);
      return Array.from({ length: Math.max(1, Math.floor((l - 0.5) / 0.1) + 1) }, (_, i) => Math.abs(y(Math.min(l, i * 0.1 + 0.5)) - y(i * 0.1)) / 0.5);
    }));
  };

  it("lets a walker round the bends of w294098693 on every line across it, where half of it stopped them at a ledge", () => {
    const lines = Array.from({ length: 14 }, (_, i) => +(-1.3 + i * 0.2).toFixed(1));
    const got = lines.map((v) => [v, +steepest([[730.801, 155.009], [734.243, 148.456], [735.821, 143.238], [738.998, 141.736]], v).toFixed(2)]);
    expect(got.filter(([, s]) => s! >= MAX_WALK_SLOPE)).toEqual([]);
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

  it("is past a bend as at it, where two flights meet within 0.15 m", () => {
    const at = (x: number, z: number, off: number, from: "a" | "b" = "b") => {
      // One climbs along x to 8 and on, the next goes off level from its end, `off` m past it.
      const [near, far] = [{ x: 8 + off, z: 0 }, { x: 8 + off, z: 8 }];
      const up = (t: number) => 0.2 * t;
      const p = from === "b" ? { a: { x: 0, z: 0 }, b: { x: 8, z: 0 } } : { a: { x: 8, z: 0 }, b: { x: 0, z: 0 } };
      const ring = [{ x: -1.4, z: -1.5 }, { x: 9.5, z: -1.5 }, { x: 9.5, z: 1.5 }, { x: -1.4, z: 1.5 }];
      return bandHeight(x, z, 0, [{ ...p, ys: stationsOf(p.a, p.b, (u) => up(u)), rings: [ring] }, { a: near, b: far, ys: stationsOf(near, far, () => 1.6), rings: [[{ x: 20, z: 20 }, { x: 21, z: 20 }, { x: 21, z: 21 }]] }]);
    };
    for (const from of ["a", "b"] as const) {
      expect(at(9, -1, 0.14, from)).toBeCloseTo(1.6, 2);
      expect(at(9, -1, 0.16, from)).toBeCloseTo(1.8, 2);
      // Its free end's ground goes on as the map's.
      expect(at(-1, 0, 0.14, from)).toBeCloseTo(-0.2, 2);
    }
  });

  it("is a flight's own beside the next that comes back along it round a sharp bend, and its rise where that lies on it", () => {
    // The next flight turns back by 135 degrees and climbs 0.3 a metre.
    const [bend, top] = [{ x: 8, z: 0 }, { x: 2, z: 6 }];
    const d = Math.SQRT1_2;
    const side = (t: number, v: number) => ({ x: 8 - d * t - d * v, z: d * t - d * v });
    const back = { a: bend, b: top, ys: Array.from({ length: 19 }, (_, i) => 1.6 + 0.3 * Math.max(0, -1.5 + (i * (Math.hypot(6, 6) + 3)) / 18)), rings: [[side(0, -1.5), side(8, -1.5), side(8, 1.5), side(0, 1.5)]] };
    const flat = { a: { x: 0, z: 0 }, b: bend, ys: Array.from({ length: 19 }, () => 1.6), rings: [[{ x: 0, z: -1.5 }, { x: 8, z: -1.5 }, { x: 8, z: 1.5 }, { x: 0, z: 1.5 }]] };
    // 2.8 m along the next flight's line but 3.5 m off it.
    expect(bandHeight(4, -1, 0, [flat, back])).toBeCloseTo(1.6, 6);
    expect(bandHeight(7, 1, 0, [flat, back])).toBeCloseTo(1.6 + 0.3 * Math.SQRT2, 1);
  });

  it("goes on from one flight to the next by the inner side of a bend where the next is too short for a landing, whichever way they turn", () => {
    for (const s of [1, -1]) {
      // The next one climbs 1.35 m in 2.5, 5 cm of it given to the bend: no landing leaves it a grade a walker climbs.
      const [p, q] = way([0, 0], [8, 0], [8, 2.5 * s]) as [StepRun, StepRun];
      const slope = (x: number, z: number) => 0.2 * x + 0.54 * z * s;
      const ground = bendGround([p, q], [0, 1.6, 2.95]);
      expect(ground[1]!.level[0]).toBeLessThan(0.2);
      const rings = [[[0, -1.5], [9.5, -1.5], [6.5, 1.5], [0, 1.5]], [[9.5, -1.5], [9.5, 2.5], [6.5, 2.5], [6.5, 1.5]]].map((r) => [r.map(([x, z]) => ({ x: x!, z: z! * s }))]);
      const bands = [p, q].map((r, i) => ({ a: r.a, b: r.b, ys: stationsOf(r.a, r.b, slope, ground[i]), rings: rings[i]! }));
      for (const order of [bands, [...bands].reverse()]) {
        const at = (x: number, z: number) => bandHeight(x, z * s, slope(x, z * s), order);
        // Across the seam of the two, over its whole width, and at the bend the bend's own height.
        for (let k = -1.2; k < 1.25; k += 0.2) expect(Math.abs(at(8 - k - 0.1, k - 0.1) - at(8 - k + 0.1, k + 0.1)), `${s} ${k.toFixed(1)}`).toBeLessThan(0.12);
        expect(at(8, 0)).toBeCloseTo(1.65, 1);
        for (const v of [-1.2, 0, 1.2]) for (let t = 5; t < 7.9; t += 0.1) expect(Math.abs(at(t + 0.1, v) - at(t, v)), `${s} ${t.toFixed(1)} ${v}`).toBeLessThan(0.07);
      }
    }
  });
});

describe("a run's ground over a terrace's edge (G-2278)", () => {
  const [a, b] = [{ x: 0, z: 0 }, { x: 10, z: 0 }];
  /** Two levels `rise` apart, the bank between them from x 4 to 6. */
  const terrace = (rise: number) => (x: number) => 0.05 * x + rise * Math.max(0, Math.min(1, (x - 4) / 2));
  const ys = (h: (x: number) => number) => stationsOf(a, b, h);
  const climb = (h: (x: number) => number) => { const y = ys(h); return Math.max(...y.slice(1).map((v, i) => Math.abs(v - y[i]!))) / (13 / (y.length - 1)); };

  it("climbs no steeper than STEEPEST there, up and down alike, its ends as they are", () => {
    for (const h of [terrace(1.6), (x: number) => 5 - terrace(1.6)(x)]) {
      expect(climb(h)).toBeGreaterThan(STEEPEST - 0.02);
      expect(climb(h)).toBeLessThan(STEEPEST + 0.005);
      expect(ys(h)[0]).toBeCloseTo(h(-1.5), 3);
      expect(ys(h).at(-1)).toBeCloseTo(h(11.5), 3);
    }
  });

  it("is the map's where that climbs more gently, and an even climb where the run is steeper from end to end", () => {
    const gentle = terrace(1);
    ys(gentle).forEach((y, i, all) => expect(y).toBeCloseTo(gentle(-1.5 + (i * 13) / (all.length - 1)), 3));
    const steep = terrace(6.5);
    ys(steep).forEach((y, i, all) => { const t = -1.5 + (i * 13) / (all.length - 1); if (t > 0 && t < 10) expect(y, `${t}`).toBeCloseTo(0.7 * t, 2); });
  });
});
