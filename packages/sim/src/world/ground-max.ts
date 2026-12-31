import { type TerrainGrid, breakCells } from "@seki/core";
import type { Rect } from "../content/builders";

/**
 * The maxima of a terrain grid over its cells in levels of 2 x 2 (ADR-0120 D1): the maximum mipmaps of a
 * height field (Tevs, Ihrke, Seidel, "Maximum Mipmaps for Fast, Accurate, and Scalable Dynamic Height Field
 * Rendering", I3D 2008), here asked for a box of the world instead of along a ray. Level 0 holds each cell's
 * highest corner: `terrainHeightAt` (bilinear, or by a breakline the mean of the corners on one side) is no
 * higher than that anywhere in the cell. The cells wholly in the box are read from the levels; those its edge
 * cuts are read clipped to it: bilinear, a cell's highest over a rectangle in it lies at one of the rectangle's
 * corners (linear along each axis), so on a slope the bound is the slope's own, not a cell's length higher (a
 * car's floor on a 5% road read every point of it under a bound 0.25 m over its lowest corner). A cell a
 * breakline crosses (`breakCells`) or with finer heights (`FineCells`) by its highest corner, as in the levels. Made on the first ask for its chunk,
 * never saved: data derived from the terrain.
 */
export class MaxPyramid {
  /** Each level's maxima, row by row (`widths` wide, `heights` high); level 0 the cells'. */
  private readonly levels: Float64Array[] = [];
  private readonly widths: number[] = [];
  private readonly heights: number[] = [];
  /** The cells a breakline crosses (`terrainHeightAt` not bilinear there), by `row * (cols - 1) + col`; null without. */
  private readonly broken: ReadonlyMap<number, unknown> | null;

  constructor(private readonly grid: TerrainGrid) {
    const { cols, rows } = grid;
    // A grid of one column or row has one cell, its corners clamped as `terrainHeightAt` clamps them.
    const [w, d] = [Math.max(1, cols - 1), Math.max(1, rows - 1)];
    const at = (r: number, c: number): number => this.at(r, c);
    this.broken = grid.breaks && cols > 1 && rows > 1 ? breakCells(grid) : null;
    const base = new Float64Array(w * d);
    for (let r = 0; r < d; r++) for (let c = 0; c < w; c++) base[r * w + c] = Math.max(at(r, c), at(r, c + 1), at(r + 1, c), at(r + 1, c + 1));
    for (const [k, own] of grid.fine?.cells ?? []) base[k] = Math.max(...own);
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

  /** A corner's height (row `r`, column `c`), clamped to the grid as `terrainHeightAt` clamps it. */
  private at(r: number, c: number): number {
    const g = this.grid;
    return g.heights[Math.min(r, g.rows - 1) * g.cols + Math.min(c, g.cols - 1)] ?? 0;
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
    // The cells within the ring of those the box's edge cuts, wholly in it; then the ring, each clipped to the box.
    let best = c1 - c0 >= 2 && r1 - r0 >= 2 ? this.down(this.levels.length - 1, 0, 0, c0 + 1, c1 - 1, r0 + 1, r1 - 1) : -Infinity;
    for (let c = c0; c <= c1; c++) {
      best = Math.max(best, this.clipped(c, r0, box));
      if (r1 > r0) best = Math.max(best, this.clipped(c, r1, box));
    }
    for (let r = r0 + 1; r < r1; r++) {
      best = Math.max(best, this.clipped(c0, r, box));
      if (c1 > c0) best = Math.max(best, this.clipped(c1, r, box));
    }
    return best;
  }

  /** The highest terrain of cell (`c`, `r`) over the box: bilinear, at a corner of the box clipped to the cell. */
  private clipped(c: number, r: number, box: Rect): number {
    const w = this.widths[0]!;
    if (this.broken?.has(r * w + c) || this.grid.fine?.cells.has(r * w + c)) return this.levels[0]![r * w + c]!;
    const g = this.grid;
    const [xa, za] = [g.originX + c * g.cell, g.originZ + r * g.cell];
    // Off the grid's edge the terrain is its edge's (clamped): the box clipped to the cell reads it there.
    const tx0 = clamp01((box.minX - xa) / g.cell);
    const tx1 = clamp01((box.maxX - xa) / g.cell);
    const tz0 = clamp01((box.minZ - za) / g.cell);
    const tz1 = clamp01((box.maxZ - za) / g.cell);
    const [h00, h01, h10, h11] = [this.at(r, c), this.at(r, c + 1), this.at(r + 1, c), this.at(r + 1, c + 1)];
    const along = (tx: number, tz: number): number => (h00 * (1 - tx) + h01 * tx) * (1 - tz) + (h10 * (1 - tx) + h11 * tx) * tz;
    return Math.max(along(tx0, tz0), along(tx1, tz0), along(tx0, tz1), along(tx1, tz1));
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

const clamp01 = (t: number): number => Math.min(Math.max(t, 0), 1);

/** The cell of a grid `n` cells across holding coordinate `v` (as `terrainHeightAt` finds it, clamped to the grid). */
const cellOf = (v: number, origin: number, cell: number, n: number): number => Math.min(Math.max(Math.floor((v - origin) / cell), 0), n - 1);
