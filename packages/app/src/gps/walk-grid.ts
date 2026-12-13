import type { GroundPoint } from "@seki/core";

/**
 * Where the player can walk in the city, as a grid for the GPS route (ADR-0106): Lublin's ground
 * at street level from the map data, a cell every `CELL` metres. A cell holds its cost of walking
 * (`BLOCKED` none): sidewalks, footways, squares and crossings the cheapest, a carriageway and
 * grass dearer, so the route keeps to the walks as a pedestrian does. Buildings, water, the map's
 * walls and fences, the game's big solids and the ground it digs out block it; the ways of the map
 * and the passages under buildings open what a wall's cut or a gate leaves at this grain. The
 * game's small solids (a bench, a planter, a crate) make the cells they reach into dear. One
 * level: decks, interiors and the metro are not in it. What is painted is in `walk-paint.ts`, the
 * city's grid painted by page on first use in `walk-pages.ts` (ADR-0115 B2).
 */

/** Metres per cell. */
export const CELL = 2;
export const BLOCKED = 0;
/** A sidewalk, a footway, a square, steps or a crossing. */
export const WALK = 2;
/** A carriageway, grass, or ground with no surface mapped. */
export const OPEN = 3;
/**
 * A cell a small solid of the game reaches into, a body's radius around it included (a bench, a
 * planter, a crate, a post), but not its middle: the route goes round it where a cell or two
 * beside it is free, and through it where nothing else leads (a narrow walk with a bench).
 */
export const CROWDED = 6;
/**
 * A cell whose middle a small solid takes, a body's radius around it included: only a squeeze past
 * it, if anything, and no diagonal step between two of them. The route goes round a row of planters
 * or a stall where the way round is shorter than about 40 m, and through only where nothing else
 * leads (a gap by a lamp post into a yard), so no corner of the city is shut off by a post.
 */
export const SQUEEZE = 40;

/** A step's eight directions: four straight, then four diagonal (the search's and the areas' neighbours). */
export const STEP_DX = [1, -1, 0, 0, 1, 1, -1, -1] as const;
export const STEP_DZ = [0, 0, 1, -1, 1, -1, 1, -1] as const;

/** A side a diagonal step does not pass: blocked, or a small solid's middle. */
export const shut = (k: number): boolean => k === BLOCKED || k >= SQUEEZE;

/**
 * Whether the pages of a cell are painted (ADR-0115 B3c7): `wait` while the map's tiles they are painted from come in,
 * `failed` once those did not come (said once; the next need asks for them again).
 */
export type PageState = "ready" | "wait" | "failed";

export interface WalkGrid {
  readonly minX: number;
  readonly minZ: number;
  /** Cells across (x) and down (z). */
  readonly w: number;
  readonly h: number;
  /** Cost per cell, row by row from `minZ`; `BLOCKED` where no one walks. */
  readonly cost: Uint8Array;
  /**
   * Paints the cell at column `c`, row `r` (on the grid) and every cell a step from it before they are
   * read, for a grid painted by page on first use (ADR-0115 B2). A grid painted whole has none. Over the map's tiles
   * round the player a page whose tiles are not in waits for them, unpainted (`PageState`, B3c7).
   */
  readonly need?: (c: number, r: number) => PageState;
  /** Pages painted so far, for a search run as steps that pauses after each (ADR-0115 B3). A grid painted whole has none. */
  readonly paints?: () => number;
  /**
   * The areas the map's import labelled (ADR-0115 B3c7b), each painted page's cells labelled as it is painted: the
   * search's start values for its areas (`route.ts`). Only the city's grid painted by page has them.
   */
  readonly areas?: WalkAreas;
  /**
   * Lets go of the tiles the pages waiting hold (ADR-0115 B3c8d3): the search that needed them was given up (the
   * tracker's `reset`). Only a grid painted by page over the map's tiles holds any.
   */
  readonly release?: () => void;
}

/**
 * The connected areas of a grid's walkable cells, as labels (connected component labeling, Rosenfeld and Pfaltz 1966):
 * a label per cell, 0 where none is known yet, and the last label given. Two cells of different labels have no way
 * between them.
 */
export interface WalkAreas {
  readonly label: Uint32Array;
  count: number;
}

/** The walker's radius (sim `content/walker-size.ts`): how far from a solid the middle of a body stays (m). */
export const BODY_RADIUS = 0.38;

/** The cells painted at a time, inclusive: columns `c0`..`c1`, rows `r0`..`r1`. Nothing outside it is written. */
export interface CellWindow {
  readonly c0: number;
  readonly c1: number;
  readonly r0: number;
  readonly r1: number;
}

/** The whole grid as one window. */
export const wholeWindow = (g: WalkGrid): CellWindow => ({ c0: 0, c1: g.w - 1, r0: 0, r1: g.h - 1 });

/** A cell's cost, its page painted first if the grid paints by page. */
export const costOf = (g: WalkGrid, i: number): number => {
  g.need?.(i % g.w, Math.floor(i / g.w));
  return g.cost[i] as number;
};

/** Fills a polygon (flat `[x0, z0, x1, z1, …]`, world metres) by its cells' centres, even-odd, within the window. */
export const fillPolygon = (g: WalkGrid, points: readonly number[], set: (i: number) => void, win: CellWindow = wholeWindow(g)): void => {
  const n = points.length >> 1;
  if (n < 3) return;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let k = 1; k < points.length; k += 2) {
    minZ = Math.min(minZ, points[k] as number);
    maxZ = Math.max(maxZ, points[k] as number);
  }
  const r0 = Math.max(win.r0, Math.ceil((minZ - g.minZ) / CELL - 0.5));
  const r1 = Math.min(win.r1, Math.floor((maxZ - g.minZ) / CELL - 0.5));
  const xs: number[] = [];
  for (let r = r0; r <= r1; r++) {
    const z = g.minZ + (r + 0.5) * CELL;
    xs.length = 0;
    for (let a = 0, b = n - 1; a < n; b = a++) {
      const az = points[2 * a + 1] as number;
      const bz = points[2 * b + 1] as number;
      if (az > z === bz > z) continue;
      const ax = points[2 * a] as number;
      const bx = points[2 * b] as number;
      xs.push(ax + ((z - az) / (bz - az)) * (bx - ax));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(win.c0, Math.ceil(((xs[k] as number) - g.minX) / CELL - 0.5));
      const c1 = Math.min(win.c1, Math.floor(((xs[k + 1] as number) - g.minX) / CELL - 0.5));
      for (let c = c0; c <= c1; c++) set(r * g.w + c);
    }
  }
};

/**
 * Every cell a convex polygon (world points) reaches into once grown by `radius`, a conservative
 * rasterisation of its configuration-space obstacle: a cell is left out only when an axis (x, z or
 * an edge's normal) parts it from the polygon by more than `radius`, so it errs on the side of a
 * cell too many by at most (√2 − 1) · `radius` at a corner. `covered` tells the cells whose centre
 * the grown polygon holds, by the same axes: a line through that centre would run into it.
 */
export const touchPolygon = (g: WalkGrid, points: readonly GroundPoint[], radius: number, set: (i: number, covered: boolean) => void, win: CellWindow = wholeWindow(g)): void => {
  const n = points.length;
  if (n === 0) return;
  // The axes, four numbers each (normal x, z, the grown polygon's least and greatest projection): x, z, the edges' normals.
  const axes: number[] = [];
  const along = (nx: number, nz: number) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const q of points) {
      const d = q.x * nx + q.z * nz;
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    axes.push(nx, nz, lo - radius, hi + radius);
  };
  along(1, 0);
  along(0, 1);
  for (let a = 0, b = n - 1; a < n && n >= 3; b = a++) {
    const pa = points[a] as GroundPoint;
    const pb = points[b] as GroundPoint;
    const len = Math.hypot(pa.x - pb.x, pa.z - pb.z);
    if (len > 1e-6) along((pa.z - pb.z) / len, (pb.x - pa.x) / len);
  }
  const c0 = Math.max(win.c0, Math.floor(((axes[2] as number) - g.minX) / CELL));
  const c1 = Math.min(win.c1, Math.floor(((axes[3] as number) - g.minX) / CELL));
  const r0 = Math.max(win.r0, Math.floor(((axes[6] as number) - g.minZ) / CELL));
  const r1 = Math.min(win.r1, Math.floor(((axes[7] as number) - g.minZ) / CELL));
  for (let r = r0; r <= r1; r++) {
    const cz = g.minZ + (r + 0.5) * CELL;
    for (let c = c0; c <= c1; c++) {
      const cx = g.minX + (c + 0.5) * CELL;
      let apart = false;
      let covered = true;
      for (let k = 0; k < axes.length && !apart; k += 4) {
        const nx = axes[k] as number;
        const nz = axes[k + 1] as number;
        // The cell along the axis: its centre's projection ± half its spread.
        const mid = cx * nx + cz * nz;
        const half = ((Math.abs(nx) + Math.abs(nz)) * CELL) / 2;
        apart = mid + half < (axes[k + 2] as number) || mid - half > (axes[k + 3] as number);
        covered &&= mid >= (axes[k + 2] as number) && mid <= (axes[k + 3] as number);
      }
      if (!apart) set(r * g.w + c, covered);
    }
  }
};

/** The cell under a point, or −1 off the grid. */
export const cellAt = (g: WalkGrid, x: number, z: number): number => {
  const c = Math.floor((x - g.minX) / CELL);
  const r = Math.floor((z - g.minZ) / CELL);
  return c < 0 || r < 0 || c >= g.w || r >= g.h ? -1 : r * g.w + c;
};

/** A segment this far off the window (m) is skipped whole: its samples, a rounding off its ends at most, fall in no cell of it. */
const SKIP_MARGIN = 0.01;

/** Every cell of the window a polyline (flat points) passes through, sampled at a quarter of a cell; a segment off the window is skipped whole. */
export const tracePolyline = (g: WalkGrid, line: readonly number[], set: (i: number) => void, win: CellWindow = wholeWindow(g)): void => {
  const [x0, x1] = [g.minX + win.c0 * CELL - SKIP_MARGIN, g.minX + (win.c1 + 1) * CELL + SKIP_MARGIN];
  const [z0, z1] = [g.minZ + win.r0 * CELL - SKIP_MARGIN, g.minZ + (win.r1 + 1) * CELL + SKIP_MARGIN];
  for (let k = 0; k + 3 < line.length; k += 2) {
    const ax = line[k] as number;
    const az = line[k + 1] as number;
    const bx = line[k + 2] as number;
    const bz = line[k + 3] as number;
    if (Math.max(ax, bx) < x0 || Math.min(ax, bx) > x1 || Math.max(az, bz) < z0 || Math.min(az, bz) > z1) continue;
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL / 4)));
    for (let s = 0; s <= steps; s++) {
      const x = ax + ((bx - ax) * s) / steps;
      const z = az + ((bz - az) * s) / steps;
      const c = Math.floor((x - g.minX) / CELL);
      const r = Math.floor((z - g.minZ) / CELL);
      if (c >= win.c0 && c <= win.c1 && r >= win.r0 && r <= win.r1) set(r * g.w + c);
    }
  }
};
