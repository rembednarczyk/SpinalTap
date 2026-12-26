import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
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
});
