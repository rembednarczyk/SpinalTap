import { describe, expect, it, vi } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
import { SheetLegs } from "../src/renderer/sheet-legs";
import { SheetNet, Way } from "../src/renderer/sheet-net";
import { SheetSkin } from "../src/renderer/sheet-skin";
import { SHEET, type SheetFigure, sheetFigure, stride } from "./sheet-figure";

/** How a sheet on chains looks where it hung wrong (ADR-0132 E3f): its hem, over a raised thigh, in a turn and on a child. */

const FPS = 60;
const go = (f: SheetFigure, pictures: number, each: (picture: number) => void = () => undefined): void => {
  for (let i = 1; i <= pictures; i++) {
    each(i);
    f.sheet.update(1 / FPS, 0, 12);
  }
};

/** The hem from side to side as it is drawn: each place hangs on the ends of the chains beside it, as `chains.py` shares it out. */
const hem = (f: SheetFigure): Vector3[] =>
  Array.from({ length: 13 }, (_, i) => {
    const u = i / 6 - 1;
    const at = new Vector3(-0.14 * u, 0.64, -0.16 + 0.03 * u * u);
    const shares = Math.abs(u) < 0.5 ? [(0.5 - u) ** 2 / 2, 0.75 - u * u, (0.5 + u) ** 2 / 2] : [Math.max(-u, 0), 1 - Math.abs(u), Math.max(u, 0)];
    return shares.reduce((sum, share, c) => {
      const n = f.node(SHEET.joints[c]!.at(-1)!);
      const own = at.subtract(new Vector3(...SHEET.rest[c]!.at(-2)!)).multiply(n.scaling);
      return sum.add(own.applyRotationQuaternion(n.rotationQuaternion!).add(n.position).scale(share / n.scaling.z));
    }, Vector3.Zero());
  });

/** Degrees by which a line in space turns at its sharpest corner. */
const corner = (line: readonly Vector3[]): number => {
  const ways = line.slice(1).map((p, i) => p.subtract(line[i]!).normalize());
  return Math.max(...ways.slice(1).map((w, i) => (Math.acos(Math.min(1, Vector3.Dot(w, ways[i]!))) * 180) / Math.PI));
};

/** One thigh square to the hips, the other hanging: a figure on one knee, a third of a second on the way. */
const kneel = (f: SheetFigure, seconds: number): void =>
  go(f, seconds * FPS, (i) => {
    const on = Math.min(1, i / 20);
    f.pose(1.45 * on, 0.1 * on, 1.4 * on, 1.6 * on);
  });
const [RIGHT, MIDDLE, LEFT] = [3, 7, 11];

describe("a sheet on chains", () => {
  it("keeps its hem one soft line in a run (G-2106)", () => {
    const f = sheetFigure();
    const corners: number[] = [];
    go(f, 120, (i) => {
      if (i > 6) corners.push(corner(hem(f)));
      stride(f, (i / FPS) * 1.4, 0.9);
    });
    // With frames turned by their own chain alone it broke by 19 degrees; the cloth simulated on a run breaks by 23, and a board by none.
    expect(Math.max(...corners)).toBeLessThan(6);
    expect(Math.max(...corners)).toBeGreaterThan(2.5);
  });

  it("lies broad on a raised thigh, hangs from it and stays there (G-2105)", () => {
    const f = sheetFigure();
    for (const seconds of [1, 3]) {
      kneel(f, seconds);
      const p = f.points();
      const wide = p[RIGHT]!.x - p[LEFT]!.x;
      // On the game's own kneel the simulated cloth's hem is 12 to 16 cm wide; it slid off into a strip of 9 here, and drawn as hard as in a turn it stood out 23 wide like a board.
      expect(wide).toBeGreaterThan(0.14);
      expect(wide).toBeLessThan(0.2);
      expect(p[LEFT]!.x).toBeLessThan(-0.07);
    }
  });

  it("is not let go sideways on a step or in a seat, only on one raised thigh (G-2105, G-2107)", () => {
    /** Where the ends of the hem are sideways (m) three seconds after the thighs were raised so. */
    const ends = (left: number, right: number): [number, number] => {
      const f = sheetFigure();
      f.pose(left, right, left, right);
      go(f, 3 * FPS);
      const p = f.points();
      return [p[RIGHT]!.x, p[LEFT]!.x];
    };
    const wide = (left: number, right: number): number => ends(left, right)[0] - ends(left, right)[1];
    // Let go with the square of the way between the thighs, the sheet showed the trousers in two pictures of a turn: on this step it was 228 mm wide.
    expect(wide(1, 0)).toBeGreaterThan(0.23);
    expect(wide(0, 1)).toBeGreaterThan(0.23);
    // A seat carries both sides of the sheet: let go there too, it slid off one thigh into a strip of 46 mm.
    const [right, left] = ends(1.5, 1.5);
    expect(right - left).toBeGreaterThan(0.2);
    expect(Math.abs(right + left)).toBeLessThan(0.02);
  });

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

  it("does not stay beside the thighs in a turn on the spot (G-2107)", () => {
    const f = sheetFigure();
    f.pose(0.35, -0.35);
    go(f, 60);
    const stood = f.points();
    let most = 0;
    go(f, 30, (i) => {
      f.points().forEach((p, k) => (most = Math.max(most, Math.abs(p.x - stood[k]!.x))));
      f.root.rotationQuaternion = Quaternion.RotationAxis(Vector3.Up(), (Math.PI * i) / 30).multiply(new Quaternion(0, 1, 0, 0));
    });
    // Its edge went 44 mm to the side in half a turn and showed the trousers beside it; nailed to its place it would not move.
    expect(most).toBeLessThan(0.015);
    expect(most).toBeGreaterThan(0.005);
  });

  it("falls on a child as fast as on a man, so by more of its own length", () => {
    /** How far the middle of the hem falls between two pictures after both thighs went down in a tenth of a second, in the figure's own measure. */
    const fallen = (scale: number): number => {
      const f = sheetFigure(SHEET, scale);
      f.pose(1.2, 1.2, 1.2, 1.2);
      go(f, 60);
      const lower = (from: number): number => {
        go(f, 6, (i) => {
          const left = 1.2 * Math.max(0, 1 - (from + i) / 6);
          f.pose(left, left, left, left);
        });
        return f.points()[MIDDLE]!.y;
      };
      const first = lower(0);
      return first - lower(6);
    };
    const more = fallen(0.7) / fallen(1);
    // By 1 / 0.7 in free fall; the legs and the air take a little.
    expect(more).toBeGreaterThan(1.2);
    expect(more).toBeLessThan(1.5);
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

  it("draws the cloth of a joint together with its chain, so its pieces meet where a seat folds them", () => {
    const f = sheetFigure();
    f.pose(1.5, 1.5, 1.5, 1.5);
    go(f, 60);
    const ends = f.points();
    const gaps = SHEET.joints.flatMap((chain, c) =>
      chain.slice(1).map((name, r) => {
        const next = f.node(name);
        return Vector3.Distance(ends[c * chain.length + r]!, next.position.scale(1 / next.scaling.z));
      }),
    );
    // As long as at rest, a piece went 60 mm past the next one.
    expect(Math.max(...gaps)).toBeLessThan(0.025);
  });

  it("asks about the legs where the middle chain has the cloth in the file: three quarters of it, and an eighth each beside it", () => {
    const { spots } = new SheetSkin(SHEET);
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
