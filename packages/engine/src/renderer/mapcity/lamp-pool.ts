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
/** The sheet's cells a side, from the plain square on level or evenly sloping ground to the finest. */
const CUTS = [1, 2, 4, 8] as const;
/** Steps a side the ground is read in. */
const STEPS = 16;

/** A pool's sheet: its cells a side and its corners' heights, row by row along x, then z. */
export interface PoolSheet {
  readonly cells: number;
  readonly heights: readonly number[];
}

/** The sheet's height at a step, on the two triangles its cell is drawn as (`planPool`). */
const sheetAt = (heights: readonly number[], cells: number, i: number, k: number): number => {
  const wide = STEPS / cells;
  const [a, b] = [Math.min(cells - 1, Math.floor(i / wide)), Math.min(cells - 1, Math.floor(k / wide))];
  const [u, v] = [i / wide - a, k / wide - b];
  const at = b * (cells + 1) + a;
  const [near, far] = [heights[at]!, heights[at + cells + 2]!];
  const side = u >= v ? heights[at + 1]! : heights[at + cells + 1]!;
  return near + (side - near) * Math.abs(u - v) + (far - near) * Math.min(u, v);
};

/** The heights at a sheet's corners, of those read at every step. */
const cornersOf = (read: readonly number[], cells: number): number[] => {
  const wide = STEPS / cells;
  return Array.from({ length: (cells + 1) ** 2 }, (_, n) => read[Math.floor(n / (cells + 1)) * wide * (STEPS + 1) + (n % (cells + 1)) * wide]!);
};

/** How far the ground read is off the sheet at most, over it or under, in the pool's circle. */
const offBy = (read: readonly number[], heights: readonly number[], cells: number): number => {
  let off = 0;
  for (let k = 0; k <= STEPS; k++)
    for (let i = 0; i <= STEPS; i++) {
      if (Math.hypot((2 * i) / STEPS - 1, (2 * k) / STEPS - 1) >= 1) continue;
      off = Math.max(off, Math.abs(read[k * (STEPS + 1) + i]! - sheetAt(heights, cells, i, k)));
    }
  return off;
};

/** The finest sheet, each cell lifted over the ground that comes up in it. */
const lifted = (read: readonly number[]): PoolSheet => {
  const cells = CUTS[CUTS.length - 1]!;
  const wide = STEPS / cells;
  const corners = cornersOf(read, cells);
  const heights = [...corners];
  for (let b = 0; b < cells; b++)
    for (let a = 0; a < cells; a++) {
      let under = 0;
      for (let k = b * wide; k <= (b + 1) * wide; k++)
        for (let i = a * wide; i <= (a + 1) * wide; i++) under = Math.max(under, read[k * (STEPS + 1) + i]! - sheetAt(corners, cells, i, k));
      const first = b * (cells + 1) + a;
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
  const read = new Array<number>((STEPS + 1) ** 2);
  for (const { n, i, k, from, way } of OUTWARDS) {
    const before = from < 0 ? foot + POOL_LIFT : read[from]!;
    const y = (ground(x + i * step, z + k * step, foot) ?? foot) + POOL_LIFT;
    read[n] = Math.abs(y - before) <= POOL_GRADE * (from < 0 ? ARM : way * step) ? y : before;
  }
  for (const cells of CUTS) {
    const heights = cornersOf(read, cells);
    if (offBy(read, heights, cells) <= POOL_SLACK) return { cells, heights };
  }
  return lifted(read);
};

/** The sheet of a pool `size` m half a side round (x, z), its lamp's foot on the height `foot`. */
export type SheetOf = (x: number, z: number, size: number, foot: number) => PoolSheet;

/** A level sheet, for ground that is not known. */
export const levelAt: SheetOf = (_x, _z, _size, foot) => ({ cells: 1, heights: Array.from({ length: 4 }, () => foot + POOL_LIFT) });

/**
 * The pools' sheets from one build of the halos to the next: the halos are built again whenever a block of furniture comes or
 * goes, and the lamps that stayed keep theirs. A sheet over ground not held yet is made again.
 */
export class PoolSheets {
  private held = new Map<string, PoolSheet>();
  private used = new Map<string, PoolSheet>();

  constructor(private readonly ground: PoolGround) {}

  readonly of: SheetOf = (x, z, size, foot) => {
    const key = `${x},${z},${size},${foot}`;
    const had = this.held.get(key);
    if (had) {
      this.used.set(key, had);
      return had;
    }
    let whole = true;
    const made = poolSheet(x, z, size, foot, (px, pz, under) => {
      const y = this.ground(px, pz, under);
      whole &&= y !== null;
      return y;
    });
    if (whole) this.used.set(key, made);
    return made;
  };

  /** The halos are built: the sheets not asked for since the last time go. */
  built(): void {
    this.held = this.used;
    this.used = new Map();
  }
}
