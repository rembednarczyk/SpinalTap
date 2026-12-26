import { describe, expect, it } from "vitest";
import { Quaternion, Vector3 } from "../src/babylon";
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
    f.pose(1.45 * on, 0.1 * on, 1.4 * on, 1.6 * on, 0.5 * on);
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
    expect(Math.max(...corners)).toBeLessThan(9);
    expect(Math.max(...corners)).toBeGreaterThan(5);
  });

  it("is not hit by a running thigh in one picture (G-2106)", () => {
    const f = sheetFigure();
    let [last, went]: [Vector3[], Vector3[]] = [f.points(), []];
    let most = 0;
    for (let i = 1; i <= 90; i++) {
      stride(f, (i / 30) * 1.4, 0.9);
      f.sheet.update(1 / 30, 0, 12);
      const now = f.points();
      const way = now.map((p, k) => p.subtract(last[k]!));
      if (i > 10) way.forEach((w, k) => (most = Math.max(most, Vector3.Distance(w, went[k]!))));
      [last, went] = [now, way];
    }
    // Without air between them the thigh threw the sheet on by 91 mm more in one picture than in the last.
    expect(most).toBeLessThan(0.075);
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
      expect(p[LEFT]!.x).toBeLessThan(-0.05);
    }
  });

  it("goes on smoothly over a raised thigh when time is slowed to a tenth (G-2105)", () => {
    const f = sheetFigure();
    let last: Vector3[] = [];
    let most = 0;
    for (let i = 1; i <= 135; i++) {
      const slow = Math.max(0, i - 15);
      const on = Math.min(1, ((i - slow) / 60 + slow / 600) * 3);
      f.pose(1.7 * on, 0, 1.4 * on, 1.6 * on, 0.8 * on);
      f.sheet.update(slow > 0 ? 1 / 600 : 1 / 60, 0, 12);
      const now = f.points();
      if (slow > 0) most = Math.max(most, ...now.map((p, k) => Vector3.Distance(p, last[k]!)));
      last = now;
    }
    // Measured 12 mm in a picture. With its way into the leg kept, or with the leg's hold taken off its speed, it fell into the thigh and out again by 20 to 22.
    expect(most).toBeLessThan(0.016);
  });

  it("lies as broad on a figure that is first seen on one knee, and stays so (G-2105)", () => {
    const f = sheetFigure();
    f.pose(1.7, 0, 1.4, 1.6, 0.8);
    for (const pictures of [1, 3 * FPS]) {
      go(f, pictures);
      // Held no harder than in a movement it slid off the thigh as it was laid there, into a strip with its sides crossed by 8 cm.
      expect(f.points()[RIGHT]!.x - f.points()[LEFT]!.x).toBeGreaterThan(0.14);
    }
    // The same when the camera comes back to it.
    for (let i = 0; i < 30; i++) f.sheet.update(1 / FPS, 99, 12);
    go(f, FPS);
    expect(f.points()[RIGHT]!.x - f.points()[LEFT]!.x).toBeGreaterThan(0.14);
  });

  it("is carried by both thighs in a seat, as broad as it hung", () => {
    const f = sheetFigure();
    // The game's own seat: thighs 80 degrees up.
    f.pose(1.4, 1.4, 1.4, 1.4);
    go(f, 3 * FPS);
    const [right, left] = [f.points()[RIGHT]!.x, f.points()[LEFT]!.x];
    // Drawn sideways as on a knee it slid off one thigh into a strip of 46 mm.
    expect(right - left).toBeGreaterThan(0.25);
    expect(Math.abs(right + left)).toBeLessThan(0.02);
  });

  it("is held hard while it is laid on the legs, not so hard that it cannot fall, and let go then", () => {
    const back = (spec = SHEET): SheetFigure => {
      const f = sheetFigure(spec);
      f.pose(1.4, 1.4, 1.4, 1.4);
      f.sheet.update(1 / FPS, 99, 12);
      go(f, 1);
      return f;
    };
    const f = back();
    // Held three times as hard it hung on the thighs where it had touched them, 26 cm wide.
    expect(f.points()[RIGHT]!.x - f.points()[LEFT]!.x).toBeGreaterThan(0.275);
    const other = back({ ...SHEET, grip: 0.7 });
    const apart = [f, other].map((g) => {
      go(g, 30, (i) => g.pose(1.4, 1.4, 1.4, 1.4, i / 30));
      return g.points();
    });
    expect(Math.max(...apart[0]!.map((p, i) => Vector3.Distance(p, apart[1]![i]!)))).toBeGreaterThan(0.02);
  });

  it("lies as far off a leg as the file says", () => {
    /** Metres of the hem's ends and the points above them over the thighs of one who sits. */
    const over = (room: number): number[] => {
      const f = sheetFigure({ ...SHEET, room });
      f.pose(1.4, 1.4, 1.4, 1.4);
      go(f, 60);
      return [1, 2, 9, 10].map((i) => f.points()[i]!.y);
    };
    const [none, some, more] = [0, 0.02, 0.06].map(over);
    some!.forEach((y, i) => {
      expect(y - none![i]!).toBeGreaterThan(0.008);
      expect(y - none![i]!).toBeLessThan(0.03);
      expect(more![i]! - y).toBeGreaterThan(0.02);
    });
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
    expect(most).toBeLessThan(0.02);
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
    expect(more).toBeGreaterThan(1.12);
    expect(more).toBeLessThan(1.5);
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
});
