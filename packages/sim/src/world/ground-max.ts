import type { TerrainGrid } from "@seki/core";
import type { Rect } from "../content/builders";

/**
 * The maxima of a terrain grid over its cells in levels of 2 x 2 (ADR-0120 D1): the maximum mipmaps of a
 * height field (Tevs, Ihrke, Seidel, "Maximum Mipmaps for Fast, Accurate, and Scalable Dynamic Height Field
 * Rendering", I3D 2008), here asked for a box of the world instead of along a ray. Level 0 holds each cell's
 * highest corner: `terrainHeightAt` (bilinear, or by a breakline the mean of the corners on one side) is no
 * higher than that anywhere in the cell, so the box's bound is exact on the grid's corners. Made on the
 * first ask for its chunk, never saved: data derived from the terrain.
 */
export class MaxPyramid {
  /** Each level's maxima, row by row (`widths` wide, `heights` high); level 0 the cells'. */
  private readonly levels: Float64Array[] = [];
  private readonly widths: number[] = [];
  private readonly heights: number[] = [];

  constructor(private readonly grid: TerrainGrid) {
    const { cols, rows, heights: h } = grid;
    // A grid of one column or row has one cell, its corners clamped as `terrainHeightAt` clamps them.
    const [w, d] = [Math.max(1, cols - 1), Math.max(1, rows - 1)];
    const at = (r: number, c: number): number => h[Math.min(r, rows - 1) * cols + Math.min(c, cols - 1)] ?? 0;
    const base = new Float64Array(w * d);
    for (let r = 0; r < d; r++) for (let c = 0; c < w; c++) base[r * w + c] = Math.max(at(r, c), at(r, c + 1), at(r + 1, c), at(r + 1, c + 1));
    this.push(base, w, d);
    while (this.widths.at(-1)! > 1 || this.heights.at(-1)! > 1) {
      const [pw, pd, prev] = [this.widths.at(-1)!, this.heights.at(-1)!, this.levels.at(-1)!];
      const [nw, nd] = [Math.ceil(pw / 2), Math.ceil(pd / 2)];
      const next = new Float64Array(nw * nd).fill(-Infinity);
      for (let r = 0; r < pd; r++) for (let c = 0; c < pw; c++) next[(r >> 1) * nw + (c >> 1)] = Math.max(next[(r >> 1) * nw + (c >> 1)]!, prev[r * pw + c]!);
      this.push(next, nw, nd);
    }
  }

  private push(level: Float64Array, w: number, d: number): void {
    this.levels.push(level);
    this.widths.push(w);
    this.heights.push(d);
  }

  /** The highest terrain of the grid over the box (`terrainHeightAt`'s, clamped at the grid's edge as it is). */
  highestIn(box: Rect): number {
    const g = this.grid;
    const w = this.widths[0]!;
    const d = this.heights[0]!;
    const c0 = cellOf(box.minX, g.originX, g.cell, w);
    const c1 = cellOf(box.maxX, g.originX, g.cell, w);
    const r0 = cellOf(box.minZ, g.originZ, g.cell, d);
    const r1 = cellOf(box.maxZ, g.originZ, g.cell, d);
    return this.down(this.levels.length - 1, 0, 0, c0, c1, r0, r1);
  }

  /** The maximum of node (`c`, `r`) of level `l` over the cells [c0, c1] x [r0, r1]: whole where it lies inside, else its children's. */
  private down(l: number, c: number, r: number, c0: number, c1: number, r0: number, r1: number): number {
    // The node's cells of level 0 (a cell of level 0 is wholly in the box or out of it); past the grid's
    // last cell a node of the upper levels holds none, so it counts as inside the box there.
    const fromC = c << l;
    const fromR = r << l;
    const toC = Math.min(((c + 1) << l) - 1, this.widths[0]! - 1);
    const toR = Math.min(((r + 1) << l) - 1, this.heights[0]! - 1);
    if (fromC > c1 || toC < c0 || fromR > r1 || toR < r0) return -Infinity;
    if (fromC >= c0 && toC <= c1 && fromR >= r0 && toR <= r1) return this.levels[l]![r * this.widths[l]! + c]!;
    let best = -Infinity;
    const w = this.widths[l - 1]!;
    const d = this.heights[l - 1]!;
    for (let k = 0; k < 4; k++) {
      const cc = 2 * c + (k & 1);
      const rr = 2 * r + (k >> 1);
      if (cc < w && rr < d) best = Math.max(best, this.down(l - 1, cc, rr, c0, c1, r0, r1));
    }
    return best;
  }
}

/** The cell of a grid `n` cells across holding coordinate `v` (as `terrainHeightAt` finds it, clamped to the grid). */
const cellOf = (v: number, origin: number, cell: number, n: number): number => Math.min(Math.max(Math.floor((v - origin) / cell), 0), n - 1);
