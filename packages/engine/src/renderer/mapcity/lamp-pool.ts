/**
 * A lamp's pool of light lies on the ground (G-2101): a sheet over the terrain and the bridges' decks. It was one level
 * square, so on a street that climbs the ground came up through it and cut the light off in a straight line across the road.
 */

/** The drawn ground under (x, z) for the pool of a lamp whose foot is at `foot`: the terrain, or a bridge's deck it lies on; null where none is held. */
export type PoolGround = (x: number, z: number, foot: number) => number | null;

/** How high a pool lies over the ground (m): over the highest pavement (`SURFACE_LIFT`) and its kerb. */
export const POOL_LIFT = 0.24;
/** The sheet may lie this much nearer or farther from the ground than that (m), still over every pavement; past it the sheet is cut finer. */
export const POOL_SLACK = 0.06;
/**
 * Ground steeper than this from the lamp outwards is a wall or a ledge, not a street, a bank or its stairs: the sheet goes on
 * level, into the wall or out over the drop, as light seen from the lamp's side of it. Running up or down it, it hung in the
 * air as a bright blade.
 */
export const POOL_GRADE = 1.5;
/** How far from its lamp's foot a pool's middle lies at most (m): a road lamp's arm. */
const ARM = 2.5;
/** Steps a side the ground is read in. */
const STEPS = 16;

/** A pool's sheet: its cells a side and its corners' heights, row by row along x, then z. */
export interface PoolSheet {
  readonly cells: number;
  readonly heights: readonly number[];
}

/** A sheet's cells on the steps the ground is read at, the same for every lamp: worked out once. */
interface Cut {
  readonly cells: number;
  /** The step at each corner of the sheet, and of each cell the steps in it and on its edges. */
  readonly corners: readonly number[];
  readonly inCell: readonly (readonly number[])[];
  /** Of each step the corners of the triangle it lies on (`planHalo`: near, side, far) and the shares of the last two. */
  readonly on: Uint16Array;
  readonly shares: Float64Array;
}

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

const cutOf = (cells: number): Cut => {
  const wide = STEPS / cells;
  const row = cells + 1;
  const on = new Uint16Array((STEPS + 1) ** 2 * 3);
  const shares = new Float64Array((STEPS + 1) ** 2 * 2);
  for (const n of range((STEPS + 1) ** 2)) {
    const [i, k] = [n % (STEPS + 1), Math.floor(n / (STEPS + 1))];
    const [a, b] = [Math.min(cells - 1, Math.floor(i / wide)), Math.min(cells - 1, Math.floor(k / wide))];
    const [u, v] = [i / wide - a, k / wide - b];
    const near = b * row + a;
    on.set([near, u >= v ? near + 1 : near + row, near + row + 1], n * 3);
    shares.set([Math.abs(u - v), Math.min(u, v)], n * 2);
  }
  return {
    cells,
    corners: range(row ** 2).map((n) => Math.floor(n / row) * wide * (STEPS + 1) + (n % row) * wide),
    inCell: range(cells ** 2).map((c) => range((wide + 1) ** 2).map((n) => (Math.floor(c / cells) * wide + Math.floor(n / (wide + 1))) * (STEPS + 1) + (c % cells) * wide + (n % (wide + 1)))),
    on,
    shares,
  };
};
/** From the plain square on level or evenly sloping ground to the finest. */
const CUTS = [1, 2, 4, 8].map(cutOf);

/** The steps in the pool's circle. */
const LIT = range((STEPS + 1) ** 2).filter((n) => Math.hypot((2 * (n % (STEPS + 1))) / STEPS - 1, (2 * Math.floor(n / (STEPS + 1))) / STEPS - 1) < 1);

/** How far the ground read at step `n` lies over the sheet of those corners. */
const overBy = (read: Float64Array, heights: readonly number[], { on, shares }: Cut, n: number): number => {
  const near = heights[on[n * 3]!]!;
  return read[n]! - (near + (heights[on[n * 3 + 1]!]! - near) * shares[n * 2]! + (heights[on[n * 3 + 2]!]! - near) * shares[n * 2 + 1]!);
};

/** Whether the ground read is off the sheet by `POOL_SLACK` at most, over it or under, all over the pool's circle. */
const keepsTo = (read: Float64Array, heights: readonly number[], cut: Cut): boolean => {
  for (const n of LIT) if (Math.abs(overBy(read, heights, cut, n)) > POOL_SLACK) return false;
  return true;
};

/** The finest sheet, each cell lifted over the ground that comes up in it. */
const lifted = (read: Float64Array): PoolSheet => {
  const cut = CUTS[CUTS.length - 1]!;
  const { cells } = cut;
  const corners = cut.corners.map((n) => read[n]!);
  const heights = [...corners];
  for (const [c, steps] of cut.inCell.entries()) {
    let under = 0;
    for (const n of steps) under = Math.max(under, overBy(read, corners, cut, n));
    if (under === 0) continue;
    const first = c + Math.floor(c / cells);
    for (const n of [first, first + 1, first + cells + 1, first + cells + 2]) heights[n] = Math.max(heights[n]!, corners[n]! + under);
  }
  return { cells, heights };
};

/** The steps of a pool's square, the middle first and each after the one nearer the middle on its way (`from`, -1 for the middle). */
const OUTWARDS = Array.from({ length: (STEPS + 1) ** 2 }, (_, n) => {
  const [i, k] = [(n % (STEPS + 1)) - STEPS / 2, Math.floor(n / (STEPS + 1)) - STEPS / 2];
  const ring = Math.max(Math.abs(i), Math.abs(k));
  const [a, b] = ring === 0 ? [0, 0] : [Math.round(i - i / ring), Math.round(k - k / ring)];
  return { n, i, k, ring, from: ring === 0 ? -1 : (b + STEPS / 2) * (STEPS + 1) + a + STEPS / 2, way: Math.hypot(i - a, k - b) };
}).sort((p, q) => p.ring - q.ring);

/**
 * The sheet of a pool `size` m half a side round (x, z), its lamp's foot on the height `foot`: the coarsest that keeps to the
 * ground within `POOL_SLACK` all over its circle, else the finest lifted clear of it.
 */
export const poolSheet = (x: number, z: number, size: number, foot: number, ground: PoolGround): PoolSheet => {
  const step = (2 * size) / STEPS;
  const read = new Float64Array((STEPS + 1) ** 2);
  for (const { n, i, k, from, way } of OUTWARDS) {
    const before = from < 0 ? foot + POOL_LIFT : read[from]!;
    const y = (ground(x + i * step, z + k * step, foot) ?? foot) + POOL_LIFT;
    read[n] = Math.abs(y - before) <= POOL_GRADE * (from < 0 ? ARM : way * step) ? y : before;
  }
  for (const cut of CUTS) {
    const heights = cut.corners.map((n) => read[n]!);
    if (keepsTo(read, heights, cut)) return { cells: cut.cells, heights };
  }
  return lifted(read);
};

/** The sheet of a pool `size` m half a side round (x, z), its lamp's foot on the height `foot`. */
export type SheetOf = (x: number, z: number, size: number, foot: number) => PoolSheet;

/** A level sheet, for ground that is not known. */
export const levelAt: SheetOf = (_x, _z, _size, foot) => ({ cells: 1, heights: Array.from({ length: 4 }, () => foot + POOL_LIFT) });
