import { projectOn } from "../../../packages/sim/src/content/traffic";

type Pt = readonly [number, number];

/** A cell of the segments' grid, in metres. */
const CELL = 16;
const cellKey = (i: number, j: number) => i * 65536 + j;

/**
 * Whether (x, z) lies nearer than `within` (by default `reach`, at most it) to one of the polylines, as
 * `projectOn` measures it over each line: the same answer, read among the segments filed in the point's cell
 * rather than every route's every segment (G-1831: a crowd lane's points against all car routes took 16-18 s
 * of 20 on CI). A segment is filed in every cell its box `reach` out touches, so one nearer than `reach` is
 * always among them; each is measured as a line of its two points, which is how `projectOn` measures it
 * inside its line.
 */
export const withinReach = (lines: readonly (readonly Pt[])[], reach: number): ((x: number, z: number, within?: number) => boolean) => {
  const cells = new Map<number, Pt[][]>();
  for (const pts of lines) {
    for (let k = 1; k < pts.length; k++) {
      const [a, b] = [pts[k - 1]!, pts[k]!];
      const seg = [a, b];
      const [i0, i1] = [Math.floor((Math.min(a[0], b[0]) - reach) / CELL), Math.floor((Math.max(a[0], b[0]) + reach) / CELL)];
      const [j0, j1] = [Math.floor((Math.min(a[1], b[1]) - reach) / CELL), Math.floor((Math.max(a[1], b[1]) + reach) / CELL)];
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          const list = cells.get(cellKey(i, j));
          if (list) list.push(seg);
          else cells.set(cellKey(i, j), [seg]);
        }
      }
    }
  }
  return (x, z, within = reach) => {
    if (within > reach) throw new Error(`withinReach: ${within} m past the grid's reach of ${reach} m`);
    return cells.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)))?.some((seg) => projectOn(seg, x, z).d < within) ?? false;
  };
};
