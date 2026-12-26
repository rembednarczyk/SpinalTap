import { describe, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import { SheetLegs } from "../src/renderer/sheet-legs";
import { SheetNet, Way } from "../src/renderer/sheet-net";
import { SheetSkin } from "../src/renderer/sheet-skin";
import { SHEET, type SheetFigure, sheetFigure } from "./sheet-figure";

/** The parts of a sheet on chains one by one (ADR-0132 E3f): its legs, the bones' way, a step of the cloth and its fall before it is seen. */

const FPS = 60;
const go = (f: SheetFigure, pictures: number, each: (picture: number) => void = () => undefined): void => {
  for (let i = 1; i <= pictures; i++) {
    each(i);
    f.sheet.update(1 / FPS, 0, 12);
  }
};

describe("the parts of a sheet on chains", () => {
  it("lies on a thigh as it is when bent, flatter at the front and off the bone (G-2105)", () => {
    const bent = { from: [0.03, 0, 0.05], to: [0.01, -0.4, 0.02], radius: [0.12, 0.07] } as const;
    const leg = { bone: "thigh", from: [0, 0, 0], to: [0, -0.4, 0], radius: [0.1, 0.08], over: "hips", bent } as const;
    /** Metres before the bone, in its own frame, to a sheet that lies on a thigh raised by `angle`, at the cone's upper and its lower end. */
    const near = (angle: number): number[] => {
      const legs = new SheetLegs({ legs: [leg], room: 0, grip: 0 }, [[1, 0]], 2);
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      legs.bones.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]);
      legs.place();
      /** Is a place at height `y` before the bone, `ahead` metres, in the leg? */
      const inside = (y: number, ahead: number): boolean => legs.pushOut(0, 0, y * c + ahead * s, y * s - ahead * c, new Float64Array(3));
      return [0, -0.4].map((y) => Array.from({ length: 150 }, (_, mm) => mm).filter((mm) => inside(y, mm / 1000)).at(-1)!);
    };
    // Straight 100 and 80 mm; bent the cone's middle lies 50 and 20 mm behind the bone and 30 and 10 beside it: the root of 120^2 - 30^2 less 50, and of 70^2 - 10^2 less 20.
    expect(near(0)).toEqual([99, 79]);
    const flat = near(Math.PI / 2);
    expect(flat[0]).toBeGreaterThanOrEqual(64);
    expect(flat[0]).toBeLessThanOrEqual(66);
    expect(flat[1]).toBeGreaterThanOrEqual(48);
    expect(flat[1]).toBeLessThanOrEqual(50);
    // Half of either in between, and drawn up to the chest it gets no flatter.
    const half = near(Math.PI / 3);
    expect(half[0]).toBeGreaterThan(flat[0]! + 12);
    expect(half[0]).toBeLessThan(99 - 12);
    expect(near(2)).toEqual(flat);
  });

  it("takes the bones between two pictures along the curve they are on, not straight", () => {
    // A bone at the square of the time: 0, 1 and 4 cm at the pictures 0, 1 and 2.
    const way = new Way(1, 1);
    way.start();
    way.now[9] = 0.01;
    way.keep(1 / 30);
    way.now[9] = 0.04;
    const bones = new Float64Array(12);
    const at = (share: number): number => {
      way.at(share, 1 / 30, bones, new Float64Array(18), 18);
      return bones[9]!;
    };
    expect([0, 0.5, 1].map(at).map((v) => Math.round(v * 1e6) / 1e4)).toEqual([1, 2.25, 4]);
  });

  it("smooths out as slowly in slowed time as at full speed", () => {
    /** How much wider (m) the hem gets in a step of `dt` seconds after the sheet was pushed together by a tenth, without weight and legs. */
    const wider = (dt: number): number => {
      const net = new SheetNet({ ...SHEET, legs: [{ ...SHEET.legs[0]!, from: [9, 0, 0], to: [9, 1, 0] }] }, [[0, 0]], 1);
      const put = Float64Array.from(net.points, (v, i) => (i % 3 === 0 ? v * 0.9 : v));
      const way = new Way(1, 3);
      way.now.set([1, 0, 0, 0, 1, 0, 0, 0, 1]);
      for (let c = 0; c < 3; c++) for (let k = 0; k < 6; k++) way.now[12 + c * 6 + k] = put[c * 18 + k]!;
      way.start();
      net.settle(put);
      const width = (): number => net.points[5 * 3]! - net.points[17 * 3]!;
      const was = width();
      net.advance(dt, way, [0, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1], 0);
      return width() - was;
    };
    const share = wider(1 / 600) / wider(1 / 60);
    expect(share).toBeGreaterThan(0.08);
    expect(share).toBeLessThan(0.15);
  });

  it("asks about the legs where the middle chain has the cloth in the file: three quarters of it, and an eighth each beside it", () => {
    const { spots, frames } = new SheetSkin(SHEET);
    // Twelve numbers for each of the eighteen points.
    expect(frames.length).toBe(18 * 12);
    /** The chains' shares in the column of spots that starts with number `n`; seven spots a column, one at every point that hangs and one between two. */
    const column = (n: number): number[][] => spots.slice(n * 7, n * 7 + 7).map((s) => [0, 1, 2].map((c) => s.points.reduce((sum, p, k) => (Math.floor(p / 18) === c ? sum + s.shares[k]! : sum), 0)));
    const seven = (shares: number[]): number[][] => Array.from({ length: 7 }, () => shares);
    expect(spots.length).toBe(9 * 7);
    expect([0, 1, 2].map(column)).toEqual([[1, 0, 0], [0.125, 0.75, 0.125], [0, 0, 1]].map(seven));
    // Between two chains in the middle and at the quarters: over the edge of a thigh the cloth showed the trousers between a chain and the middle.
    expect([3, 4, 5, 6, 7, 8].map(column)).toEqual([[0.75, 0.25, 0], [0.5, 0.5, 0], [0.3125, 0.625, 0.0625], [0.0625, 0.625, 0.3125], [0, 0.5, 0.5], [0, 0.25, 0.75]].map(seven));
  });

  it("asks where the cloth is, not the line from chain to chain: a middle stands before it by the whole bulge, a quarter by three quarters", () => {
    const bulge = SHEET.bulge.map((chain) => chain.map(() => [0, 0, -0.04] as const));
    const skin = new SheetSkin({ rest: SHEET.rest, bulge });
    const rest = Float64Array.from(SHEET.rest.flat(2));
    skin.lay(rest);
    /** Metres by which the first spot of column `n` lies before the straight line between its two chains. */
    const before = (n: number, share: number): number => {
      const s = skin.spots[n * 7]!;
      const z = s.points.reduce((sum, p, k) => sum + rest[p + 2]! * s.shares[k]!, skin.off[n * 7 * 3 + 2]!);
      return SHEET.rest[0]![2]![2] * (1 - share) + SHEET.rest[1]![2]![2] * share - z;
    };
    expect(before(4, 0.5)).toBeCloseTo(0.04, 6);
    for (const [n, share] of [[3, 0.25], [5, 0.75]] as const) expect(before(n, share)).toBeCloseTo(0.03, 6);
  });

  it("puts air between a leg and the cloth it comes at: a point goes ahead of it by a share of their way towards each other, less the further off it is", () => {
    const leg = { bone: "thigh", from: [0, 0, 0], to: [0, -0.4, 0], radius: [0.1, 0.1], over: "hips", bent: { from: [0, 0, 0], to: [0, -0.4, 0], radius: [0.1, 0.1] } } as const;
    /** Millimetres that a point `gap` metres off the leg goes in a step in which the leg comes `way` metres nearer: in place, and of its speed. */
    const pushed = (gap: number, way: number): [number, number] => {
      const legs = new SheetLegs({ legs: [leg], room: 0.02, grip: 0 }, [[1, 0]], 2);
      legs.bones.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
      legs.was.set(legs.bones);
      legs.was[12 + 11] = way;
      legs.place();
      const points = new Float64Array(9).fill(-9);
      points.set([0, -0.2, -0.12 - gap], 6);
      const before = Float64Array.from(points);
      legs.cushion(points, before, 9);
      const [place, late] = [points, before].map((p) => (-0.12 - gap - p[8]!) * 1000);
      return [Math.round(place! * 100) / 100, Math.round((place! - late!) * 100) / 100];
    };
    // Right at it two fifths of the way, half of that as speed; nine centimetres off nothing.
    expect(pushed(0, 0.02)).toEqual([8, 4]);
    expect(pushed(0.045, 0.02)).toEqual([4, 2]);
    expect(pushed(0.08, 0.02)[0]).toBeCloseTo(0.89, 1);
    expect(pushed(0.095, 0.02)).toEqual([0, 0]);
    // What goes away from the leg is let go.
    expect(pushed(0, -0.02).map(Math.abs)).toEqual([0, 0]);
  });

  it("goes with a leg it lies on as far as it is pressed on it: half its friction, half the press", () => {
    const leg = { bone: "thigh", from: [0, 0, 0], to: [0, -0.4, 0], radius: [0.1, 0.1], over: "hips", bent: { from: [0, 0, 0], to: [0, -0.4, 0], radius: [0.1, 0.1] } } as const;
    /** Millimetres along the leg that a place pressed `press` mm into it goes, when the leg went 10 mm down its own way and the place `came` mm. */
    const taken = (grip: number, press: number, came = 0): number => {
      const legs = new SheetLegs({ legs: [leg], room: 0, grip }, [[1, 0]], 2);
      legs.bones.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
      legs.was.set(legs.bones);
      legs.was[12 + 10] = 0.01;
      legs.place();
      const out = new Float64Array(3);
      expect(legs.pushOut(0, 0, -0.2, -0.1 + press / 1000, out)).toBe(true);
      legs.hold(0, 0, -0.2, -0.1 + press / 1000, new Float64Array([0, came / 1000, 0]), out);
      expect(out[2]).toBeCloseTo(-press / 1000, 9);
      return Math.round(out[1]! * 1e5) / 100;
    };
    expect(taken(0, 5)).toBe(0);
    expect(taken(0.5, 5)).toBe(-2.5);
    expect(taken(0.5, 10)).toBe(-5);
    // No further than the leg went, and what came the same way is not held at all.
    expect(taken(3, 5)).toBe(-10);
    expect(taken(3, 5, -10)).toBe(0);
  });

  it("goes with a leg that turns about itself, not only with one that lifts: a place on its side goes round with it", () => {
    const leg = { bone: "thigh", from: [0, 0, 0], to: [0, -0.4, 0], radius: [0.1, 0.1], over: "hips", bent: { from: [0, 0, 0], to: [0, -0.4, 0], radius: [0.1, 0.1] } } as const;
    const legs = new SheetLegs({ legs: [leg], room: 0, grip: 3 }, [[1, 0]], 2);
    const [c, s] = [Math.cos(0.1), Math.sin(0.1)];
    legs.bones.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
    legs.was.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, c, 0, s, 0, 1, 0, -s, 0, c, 0, 0, 0]);
    legs.place();
    const out = new Float64Array(3);
    expect(legs.pushOut(0, 0.095, -0.2, 0, out)).toBe(true);
    legs.hold(0, 0.095, -0.2, 0, new Float64Array(3), out);
    // A tenth of a radian on a leg 10 cm thick from its middle: 10 mm.
    expect(out[2]).toBeCloseTo(-0.1 * s, 6);
    expect(out[1]).toBeCloseTo(0, 9);
  });

  it("goes the same way in two steps at once as in one after the other: each has the leg's way of its own time", () => {
    /** The cloth on a leg that lifts and slides, after four sixtieths of a second in pictures of `steps` steps. */
    const after = (steps: number): Float64Array => {
      const net = new SheetNet({ ...SHEET, legs: [SHEET.legs[0]!] }, [[1, 0]], 2);
      const way = new Way(2, 3);
      const pose = (t: number): void => {
        way.now.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, -0.09 + 0.1 * t, 0.96 + 0.2 * t, -0.3 * t]);
        for (let c = 0; c < 3; c++) for (let k = 0; k < 6; k++) way.now[24 + c * 6 + k] = SHEET.rest[c]![Math.floor(k / 3)]![k % 3]!;
      };
      pose(0);
      way.start();
      for (let i = 1; i <= 24 / steps; i++) {
        pose((i * steps) / 24);
        net.advance(steps / 60, way, [0, -1, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1], 0);
        way.keep(steps / 60);
      }
      return net.points;
    };
    const [one, two, four] = [1, 2, 4].map(after);
    const apart = (a: Float64Array): number => Math.max(...a.map((v, i) => Math.abs(v - one![i]!)));
    expect(Math.max(...one!.map((v, i) => Math.abs(v - SHEET.rest.flat(2)[i]!)))).toBeGreaterThan(0.1);
    expect(apart(two!)).toBeLessThan(1e-9);
    expect(apart(four!)).toBeLessThan(1e-9);
  });

  it("has fallen into its folds before it is seen, and falls no longer than that takes", () => {
    const advance = vi.spyOn(SheetNet.prototype, "advance");
    const far = (a: readonly Vector3[], b: readonly Vector3[]): number => Math.max(...a.map((p, i) => Vector3.Distance(p, b[i]!)));
    const f = sheetFigure();
    f.pose(0.7, -0.5);
    go(f, 1);
    // Half as long left it 11 mm from where it comes to rest.
    expect(advance.mock.calls.length).toBeLessThanOrEqual(14);
    const first = f.points();
    go(f, 180);
    expect(far(first, f.points())).toBeLessThan(0.004);
    // Back from far off it falls on while it is mixed in: at once from the still sheet's place it went 116 mm in a picture, after three tenths of a second 21.
    for (let i = 0; i < 30; i++) f.sheet.update(1 / FPS, 99, 12);
    advance.mockClear();
    go(f, 1);
    expect(advance.mock.calls.length).toBeLessThanOrEqual(5);
    let last = f.points();
    let most = 0;
    go(f, 40, (i) => {
      if (i > 1) most = Math.max(most, far(f.points(), last));
      last = f.points();
    });
    expect(most).toBeLessThan(0.018);
    advance.mockRestore();
  });
});
