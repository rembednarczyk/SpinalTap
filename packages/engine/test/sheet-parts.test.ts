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
  it("lies on a thigh as thin as it is over its bone when bent (G-2105)", () => {
    const leg = { bone: "thigh", from: [0, 0, 0], to: [0, -0.4, 0], radius: [0.1, 0.08], over: "hips", bent: [0.06, 0.07] } as const;
    /** Metres from the bone to a sheet that lies on a thigh raised by `angle`, near its upper and its lower end. */
    const near = (angle: number): number[] => {
      const legs = new SheetLegs({ legs: [leg], room: 0, grip: 0 }, [[1, 0]], 2);
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      legs.bones.set([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]);
      legs.place();
      return [0, 1].map((t) => {
        const out = new Float64Array(3);
        expect(legs.pushOut(0, 0.03, -0.4 * t * c, -0.4 * t * s, out)).toBe(true);
        return Math.round((0.03 + out[0]!) * 1e4) / 1e4;
      });
    };
    expect(near(0)).toEqual([0.1, 0.08]);
    expect(near(Math.PI / 3)).toEqual([0.08, 0.075]);
    expect(near(Math.PI / 2)).toEqual([0.06, 0.07]);
    // Drawn up to the chest it gets no thinner.
    expect(near(2)).toEqual([0.06, 0.07]);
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
      net.advance(dt, way, put, [0, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1], 0);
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
    expect(spots.filter((s) => s.points.length === 3).map((s) => s.shares)).toEqual(Array.from({ length: 4 }, () => [0.125, 0.75, 0.125]));
  });

  it("has fallen into its folds before it is seen, and falls no longer than that takes", () => {
    const advance = vi.spyOn(SheetNet.prototype, "advance");
    const far = (a: readonly Vector3[], b: readonly Vector3[]): number => Math.max(...a.map((p, i) => Vector3.Distance(p, b[i]!)));
    const f = sheetFigure();
    f.pose(0.7, -0.5);
    go(f, 1);
    // Half as long left it 11 mm from where it comes to rest.
    expect(advance.mock.calls.length).toBeLessThanOrEqual(12);
    const first = f.points();
    go(f, 180);
    expect(far(first, f.points())).toBeLessThan(0.004);
    // Back from far off it falls on while it is mixed in: at once from the still sheet's place it went 116 mm in a picture, after a tenth of a second 23.
    for (let i = 0; i < 30; i++) f.sheet.update(1 / FPS, 99, 12);
    advance.mockClear();
    go(f, 1);
    expect(advance.mock.calls.length).toBeLessThanOrEqual(3);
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
