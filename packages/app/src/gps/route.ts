import { BLOCKED, CELL, CROWDED, type PageState, STEP_DX as DX, STEP_DZ as DZ, WALK, type WalkAreas, type WalkGrid, cellAt, shut } from "./walk-grid";

/**
 * The GPS route on the walking grid (ADR-0106): A* (Hart, Nilsson and Raphael 1968) over eight
 * neighbours with the octile distance as its heuristic (Amit Patel, "Amit's A* Pages"), no corner
 * cut between two blocked cells, then the cell path pulled straight wherever a line of sight over
 * cells no dearer than the path's own allows ("Toward More Realistic Pathfinding", Pinter 2001).
 * Pure; the presenter asks again only when the goal moves or the player strays. The search runs as
 * steps (`routeSteps`) the tracker spreads over frames, pausing after each page of the grid it
 * paints and every `EXPAND_SLICE` cells (ADR-0115 B3; Time Slicing, the Update Method of Nystrom's
 * "Game Programming Patterns"); `findRoute` runs them at once. Over the map's tiles a step waits
 * (`WAIT`) for those of a page it needs (B3c7), and a search that finds no way labels the area its
 * start reaches, so the next one from there to a goal off it ends at once (`AREAS`, G-1117); the city's grid has the
 * areas the map's import labelled from the start (B3c7b).
 */

/** A route: world points from the player to the goal, flat `[x0, z0, x1, z1, …]`, and its length. */
export interface GpsRoute {
  readonly points: readonly number[];
  readonly length: number;
}

/** How far from a blocked point to look for a walkable cell (a target indoors, the player by a wall), cells. */
const SNAP_REACH = 20;
/** Explored cells after which the search gives up (an unreachable goal floods its whole side). */
const MAX_EXPANDED = 600_000;

/** Cells expanded, and lines of sight tried, between two pauses of a search run as steps. */
const EXPAND_SLICE = 2048;
const LINE_SLICE = 64;

/** A pause of a search that waits for the map's tiles a page is painted from (ADR-0115 B3c7): no use stepping again this frame. */
export const WAIT = "wait";

/** A search run as steps: each `yield` is a pause where it may wait for the next frame (`WAIT`: must); the result at the end. */
export type RouteSteps<T> = Generator<typeof WAIT | undefined, T, void>;

/** Runs steps to their end at once, over a grid that never waits for tiles. */
export const finish = <T>(steps: RouteSteps<T>): T => {
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
    if (s.value === WAIT) throw new Error("a route over the map's tiles waits for them: run it as steps");
  }
};

/** Asks for a cell's pages, pausing (`WAIT`) while they wait for their tiles; false once their tiles did not come (ADR-0115 B3c7). */
function* needSteps(grid: WalkGrid, c: number, r: number): Generator<typeof WAIT, boolean, void> {
  for (let state: PageState = grid.need?.(c, r) ?? "ready"; state !== "ready"; state = grid.need?.(c, r) ?? "ready") {
    if (state === "failed") return false;
    yield WAIT;
  }
  return true;
}

/**
 * The areas of a walking grid a search flooded whole: a search that finds no way has closed every cell its start
 * reaches, so those cells are labelled as one area (connected component labeling, done lazily by the floods). A later
 * search from a cell of a labelled area to a cell outside it has no way, as the flood would find again, and ends
 * without one, as one from outside it into it (G-1117: a goal with no way on foot flooded the river's side again every
 * 4 m walked). An area is labelled whole, so two cells of different labels, or one labelled and one not, have no way
 * between them; two unlabelled cells are searched. Only for a grid
 * painted by page, whose painted cells never change; one painted whole (tests, tools) may be changed between searches.
 * The city's grid starts with the areas the map's import labelled (`WalkGrid.areas`, ADR-0115 B3c7b): each page's
 * cells labelled as it is painted, so both ends of a search, whose pages are painted, have theirs, and the first
 * search to a goal with no way ends without a flood too.
 */
const AREAS = new WeakMap<WalkGrid, WalkAreas>();

/** The grid's areas, the import's as their start values; none while neither a flood nor the import labelled any. */
const areasOf = (grid: WalkGrid): WalkAreas | undefined => {
  const known = AREAS.get(grid);
  if (known || !grid.areas) return known;
  AREAS.set(grid, grid.areas);
  return grid.areas;
};

/** The area of the cell, 0 while neither a flood nor the import labelled it. */
export const areaOf = (grid: WalkGrid, cell: number): number => areasOf(grid)?.label[cell] ?? 0;

const NONE = () => 0;
/** The grid's count of pages painted, for the pause after a page (none for a grid painted whole). */
const pagesOf = (grid: WalkGrid): (() => number) => grid.paints ?? NONE;

const SQRT2 = Math.SQRT2;

/** Search buffers, kept for the grid they were sized for. */
interface Scratch {
  readonly grid: WalkGrid;
  readonly g: Float32Array;
  readonly from: Int32Array;
  /** The search a cell was last touched by: no clearing between searches. */
  readonly seen: Uint32Array;
  readonly closed: Uint32Array;
  stamp: number;
}

let scratch: Scratch | null = null;

const scratchFor = (grid: WalkGrid): Scratch => {
  if (scratch?.grid !== grid) {
    const n = grid.w * grid.h;
    scratch = { grid, g: new Float32Array(n), from: new Int32Array(n), seen: new Uint32Array(n), closed: new Uint32Array(n), stamp: 0 };
  }
  scratch.stamp++;
  return scratch;
};

/** A binary min-heap of cells by their f. */
class Heap {
  private readonly cells: number[] = [];
  private readonly keys: number[] = [];
  get size(): number {
    return this.cells.length;
  }
  push(cell: number, key: number): void {
    const c = this.cells;
    const k = this.keys;
    let i = c.length;
    c.push(cell);
    k.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if ((k[p] as number) <= key) break;
      c[i] = c[p] as number;
      k[i] = k[p] as number;
      i = p;
    }
    c[i] = cell;
    k[i] = key;
  }
  pop(): number {
    const c = this.cells;
    const k = this.keys;
    const top = c[0] as number;
    const cell = c.pop() as number;
    const key = k.pop() as number;
    const n = c.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= n) break;
        const r = l + 1;
        const m = r < n && (k[r] as number) < (k[l] as number) ? r : l;
        if ((k[m] as number) >= key) break;
        c[i] = c[m] as number;
        k[i] = k[m] as number;
        i = m;
      }
      c[i] = cell;
      k[i] = key;
    }
    return top;
  }
}

/** The walkable cell nearest to (x, z) within `SNAP_REACH`, ring by ring; −1 if none. Pauses after a page painted. */
export function* nearestOpenSteps(grid: WalkGrid, x: number, z: number): RouteSteps<number> {
  const pages = pagesOf(grid);
  const c0 = Math.floor((x - grid.minX) / CELL);
  const r0 = Math.floor((z - grid.minZ) / CELL);
  let best = -1;
  let bestD = Infinity;
  for (let ring = 0; ring <= SNAP_REACH && best < 0; ring++) {
    for (let dr = -ring; dr <= ring; dr++) {
      for (let dc = -ring; dc <= ring; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
        const c = c0 + dc;
        const r = r0 + dr;
        if (c < 0 || r < 0 || c >= grid.w || r >= grid.h) continue;
        const painted = pages();
        if (!(yield* needSteps(grid, c, r))) return -1;
        if (pages() !== painted) yield;
        if (grid.cost[r * grid.w + c] === BLOCKED) continue;
        const d = dc * dc + dr * dr;
        if (d < bestD) {
          bestD = d;
          best = r * grid.w + c;
        }
      }
    }
  }
  return best;
}

/** The walkable cell nearest to (x, z) within `SNAP_REACH`, ring by ring; −1 if none. */
export const nearestOpen = (grid: WalkGrid, x: number, z: number): number => finish(nearestOpenSteps(grid, x, z));

/** Octile distance between two cells, in cells, at the cheapest cost. */
const octile = (grid: WalkGrid, a: number, b: number): number => {
  const dx = Math.abs((a % grid.w) - (b % grid.w));
  const dz = Math.abs(Math.floor(a / grid.w) - Math.floor(b / grid.w));
  return (Math.max(dx, dz) + (SQRT2 - 1) * Math.min(dx, dz)) * WALK;
};

/**
 * The cheapest cell path from `start` to `goal` (both walkable), or null when there is none, pausing
 * after a page painted and every `EXPAND_SLICE` cells. A search that finds its buffers taken by
 * another meanwhile (a search at once on the same grid) starts again: the pages painted stay.
 */
function* searchSteps(grid: WalkGrid, start: number, goal: number): RouteSteps<number[] | null> {
  const { w, h, cost, need } = grid;
  const pages = pagesOf(grid);
  for (;;) {
    const s = scratchFor(grid);
    const mine = s.stamp;
    const open = new Heap();
    s.seen[start] = s.stamp;
    s.g[start] = 0;
    s.from[start] = -1;
    open.push(start, octile(grid, start, goal));
    let taken = false;
    for (let expanded = 0; open.size > 0 && expanded < MAX_EXPANDED && !taken; expanded++) {
      const cur = open.pop();
      if (s.closed[cur] === s.stamp) continue;
      s.closed[cur] = s.stamp;
      if (cur === goal) {
        const path: number[] = [];
        for (let c = goal; c >= 0; c = s.from[c] as number) path.push(c);
        return path.reverse();
      }
      const cc = cur % w;
      const cr = (cur - cc) / w;
      // A grid painted by page (ADR-0115 B2): every cell a step from this one, the diagonal's sides too, its tiles waited for (B3c7).
      const painted = pages();
      let state = need?.(cc, cr) ?? "ready";
      while (state === "wait" && !taken) {
        yield WAIT;
        taken = scratch !== s || s.stamp !== mine;
        state = need!(cc, cr);
      }
      if (state === "failed") return null;
      if (taken) break;
      const g0 = s.g[cur] as number;
      for (let d = 0; d < 8; d++) {
        const nc = cc + (DX[d] as number);
        const nr = cr + (DZ[d] as number);
        if (nc < 0 || nr < 0 || nc >= w || nr >= h) continue;
        const n = nr * w + nc;
        const k = cost[n] as number;
        if (k === BLOCKED || s.closed[n] === s.stamp) continue;
        // Diagonally only past two open sides: no squeezing between the corners of two buildings, or of two planters.
        if (d >= 4 && (shut(cost[cr * w + nc] as number) || shut(cost[nr * w + cc] as number))) continue;
        const step = (d >= 4 ? SQRT2 : 1) * ((k + (cost[cur] as number)) / 2);
        const g1 = g0 + step;
        if (s.seen[n] === s.stamp && (s.g[n] as number) <= g1) continue;
        s.seen[n] = s.stamp;
        s.g[n] = g1;
        s.from[n] = cur;
        open.push(n, g1 + octile(grid, n, goal));
      }
      if (pages() !== painted || expanded % EXPAND_SLICE === EXPAND_SLICE - 1) {
        yield;
        taken = scratch !== s || s.stamp !== mine;
      }
    }
    if (taken) continue;
    if (open.size === 0) labelArea(grid, s);
    return null;
  }
}

/** The cells the search of `s` closed, all its start reaches once its open set ran out, labelled as a new area of a grid painted by page. */
const labelArea = (grid: WalkGrid, s: Scratch): void => {
  if (!grid.need) return;
  let areas = areasOf(grid);
  if (!areas) AREAS.set(grid, (areas = { label: new Uint32Array(grid.w * grid.h), count: 0 }));
  const area = ++areas.count;
  for (let i = 0; i < s.closed.length; i++) if (s.closed[i] === s.stamp) areas.label[i] = area;
};

/** The cheapest cell path from `start` to `goal` (both walkable), or null when there is none. */
export const searchCells = (grid: WalkGrid, start: number, goal: number): number[] | null => finish(searchSteps(grid, start, goal));

/** A line of sight that reached a page waiting for its tiles, or one whose tiles did not come (ADR-0115 B3c7). */
class Stalled {
  constructor(readonly state: Exclude<PageState, "ready">) {}
}

/** `clearLine`, or the state of the page it stalled on. */
const lineOrStall = (...args: Parameters<typeof clearLine>): boolean | Stalled => {
  try {
    return clearLine(...args);
  } catch (e) {
    if (e instanceof Stalled) return e;
    throw e;
  }
};

/**
 * Does a straight line between two cells' centres cross only open cells no dearer than `limit`,
 * and a `CROWDED` one (a bench beside it) only where the path did, between its places `lo` and `hi`
 * (`at`: each crowded cell's place on the path)?
 * Every cell it touches, walked cell by cell ("A Fast Voxel Traversal Algorithm", Amanatides and
 * Woo 1987); through a corner both cells beside it count, as the search's diagonal does.
 */
const clearLine = (grid: WalkGrid, a: number, b: number, limit: number, at: ReadonlyMap<number, number>, lo: number, hi: number): boolean => {
  const w = grid.w;
  const ok = (c: number, r: number) => {
    const state = grid.need?.(c, r) ?? "ready";
    if (state !== "ready") throw new Stalled(state);
    const i = r * w + c;
    const k = grid.cost[i] as number;
    if (k === BLOCKED) return false;
    if (k < CROWDED) return k <= limit;
    const n = at.get(i);
    return n !== undefined && n >= lo && n <= hi;
  };
  let c = a % w;
  let r = Math.floor(a / w);
  const c1 = b % w;
  const r1 = Math.floor(b / w);
  const dc = Math.abs(c1 - c);
  const dr = Math.abs(r1 - r);
  const sc = c1 > c ? 1 : -1;
  const sr = r1 > r ? 1 : -1;
  // From centre to centre: the next crossing is half a cell off on each axis, in units of 2·dc·dr.
  let err = dc - dr;
  for (let n = dc + dr; n > 0; n--) {
    if (err > 0) {
      c += sc;
      err -= 2 * dr;
    } else if (err < 0) {
      r += sr;
      err += 2 * dc;
    } else {
      // Through the corner: both cells beside it, then the diagonal one.
      if (!ok(c + sc, r) || !ok(c, r + sr)) return false;
      c += sc;
      r += sr;
      err += 2 * dc - 2 * dr;
      n--;
    }
    if (!ok(c, r)) return false;
  }
  return true;
};

/**
 * Keeps the corners of a cell path a straight line cannot skip. A line between two corners keeps
 * to cells no dearer than the dearest ground of the path between them, and goes by a small solid
 * (`CROWDED`) only through the cells by it that the path itself went through: the path starting
 * by a bench does not let the line run over the next one. Pauses after a page painted (a line may
 * cross a page the search never needed) and every `LINE_SLICE` lines.
 */
function* pullSteps(grid: WalkGrid, path: readonly number[]): RouteSteps<number[] | null> {
  if (path.length <= 2) return [...path];
  const pages = pagesOf(grid);
  const ground = (cell: number) => {
    const k = grid.cost[cell] as number;
    return k >= CROWDED ? WALK : k;
  };
  // Each crowded cell's place on the path: the line from corner i to k may cross those in between.
  const at = new Map<number, number>();
  path.forEach((c, n) => (grid.cost[c] as number) >= CROWDED && at.set(c, n));
  const out = [path[0] as number];
  let lines = 0;
  let i = 0;
  while (i < path.length - 1) {
    let j = i + 1;
    let limit = Math.max(ground(path[i] as number), ground(path[j] as number));
    for (let k = j + 1; k < path.length; k++) {
      const top = Math.max(limit, ground(path[k] as number));
      const painted = pages();
      let clear = lineOrStall(grid, path[i] as number, path[k] as number, top, at, i, k);
      // A line through a page waiting for its tiles (ADR-0115 B3c7): waits for them, then is drawn again from its start.
      for (; clear instanceof Stalled; clear = lineOrStall(grid, path[i] as number, path[k] as number, top, at, i, k)) {
        if (clear.state === "failed") return null;
        yield WAIT;
      }
      if (pages() !== painted || ++lines % LINE_SLICE === 0) yield;
      if (!clear) break;
      j = k;
      limit = top;
    }
    out.push(path[j] as number);
    i = j;
  }
  return out;
}

/** The corners of a cell path a straight line cannot skip (`pullSteps`), at once. */
export const pullStraight = (grid: WalkGrid, path: readonly number[]): number[] => finish(pullSteps(grid, path))!;

const centreX = (grid: WalkGrid, cell: number) => grid.minX + ((cell % grid.w) + 0.5) * CELL;
const centreZ = (grid: WalkGrid, cell: number) => grid.minZ + (Math.floor(cell / grid.w) + 0.5) * CELL;
const tenth = (v: number) => Math.round(v * 10) / 10;

/**
 * The walking route from `from` to `to` (world x, z) on `grid` as steps, or null when either end has
 * no walkable cell near it or no way joins them. Each end that stands on an open cell is kept as it
 * is; one in a building (a target indoors) ends at the nearest open cell outside.
 */
export function* routeSteps(grid: WalkGrid, from: { x: number; z: number }, to: { x: number; z: number }): RouteSteps<GpsRoute | null> {
  const start = yield* nearestOpenSteps(grid, from.x, from.z);
  if (start < 0) return null;
  const goal = yield* nearestOpenSteps(grid, to.x, to.z);
  if (goal < 0) return null;
  // One end in an area a flood or the import labelled, the other off it: no way, as the flood found (G-1117, B3c7b).
  if (areaOf(grid, start) !== areaOf(grid, goal)) return null;
  const cells = yield* searchSteps(grid, start, goal);
  if (!cells) return null;
  const corners = yield* pullSteps(grid, cells);
  if (!corners) return null;
  const pts: number[] = [];
  const startOpen = cellAt(grid, from.x, from.z) === start;
  const goalOpen = cellAt(grid, to.x, to.z) === goal;
  corners.forEach((c, k) => {
    if (k === 0 && startOpen) pts.push(tenth(from.x), tenth(from.z));
    else if (k === corners.length - 1 && goalOpen) pts.push(tenth(to.x), tenth(to.z));
    else pts.push(tenth(centreX(grid, c)), tenth(centreZ(grid, c)));
  });
  if (corners.length === 1) pts.push(goalOpen ? tenth(to.x) : (pts[0] as number), goalOpen ? tenth(to.z) : (pts[1] as number));
  let length = 0;
  for (let k = 2; k + 1 < pts.length; k += 2) length += Math.hypot((pts[k] as number) - (pts[k - 2] as number), (pts[k + 1] as number) - (pts[k - 1] as number));
  return { points: pts, length: Math.round(length) };
}

/** The walking route from `from` to `to` on `grid` at once (`routeSteps`), or null. */
export const findRoute = (grid: WalkGrid, from: { x: number; z: number }, to: { x: number; z: number }): GpsRoute | null => finish(routeSteps(grid, from, to));
