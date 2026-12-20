import type { GroundSurface } from "../../../packages/core/src";
import { SQUARE } from "../src/scan-keys.ts";
import { sortFirst } from "./scanline";

/**
 * The ground of the generated tables (`*.generated.ts`) as ADR-0078 measures it, stage 1: what the
 * move of the import's polygon operations to Clipper2 is to bring down, counted before it does.
 * - `ground-ring-self-cross`: an outline of a ground piece two of whose edges cross, adjacent ones
 *   aside (G-659; the import's `selfIntersects`, the prototype's measure). Stage 2 (the line buffer
 *   on `inflatePaths`) is to take it to 0.
 * - `ground-strip-overlap`: m² of a chunk covered by two pieces or more, on a 0.25 m raster at the
 *   cells' centres (the prototype's `bench/ground-metrics.ts`). Large today by design: the import
 *   lays the strips over each other in draw order; stage 3 (a partition of the plane) is to take it
 *   to about 0.
 * - `ground-strip-gap`: m² of bare cells of that raster with ground within 0.75 m on both sides,
 *   along x or along z: gaps up to 1.25 m wide between the strips (one to 0.75 m counted whole, a
 *   wider one by its middle, the cells 0.75 m from both sides). Stage 5 (a morphological
 *   closing) is to bring it down by most of it. A cell in a building's outline is no gap (G-864):
 *   the building stands on it and no ground is drawn there.
 * The pieces on bridges stay out of all three, as in the prototype: they lie apart, on the deck.
 * The areas are findings one per m² (rounded in each 10 m square of the scan's keys), each at a cell it counts.
 */

type Finding = { readonly at: string; readonly what: string };
type Pt = { readonly x: number; readonly z: number };
type Bounds = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };

/** A chunk's ground as the tables hold it: flat outlines, `[x0, z0, x1, z1, …]`. */
export interface GroundChunk {
  readonly id: string;
  readonly bounds: Bounds;
  readonly ground: readonly { readonly surface: GroundSurface; readonly outline: readonly number[]; readonly bridge?: true }[];
}

/** Raster cell (m), as in ADR-0078's measurement. */
export const STRIP_CELL = 0.25;
/** A bare cell is a gap with ground within this many cells of it on both sides (gaps up to 1.25 m). */
export const GAP_REACH = 3;
const CELLS_PER_M2 = 1 / (STRIP_CELL * STRIP_CELL);

const pointsOf = (flat: readonly number[]): Pt[] => Array.from({ length: flat.length >> 1 }, (_, i) => ({ x: flat[2 * i]!, z: flat[2 * i + 1]! }));

const orient = (a: Pt, b: Pt, c: Pt) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
/** Proper crossing, as the import's `segmentsCross`: touching and collinear edges do not count. */
const cross = (a: Pt, b: Pt, c: Pt, d: Pt): boolean => {
  const [d1, d2, d3, d4] = [orient(c, d, a), orient(c, d, b), orient(a, b, c), orient(a, b, d)];
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
};

/**
 * True when two non-adjacent edges of the ring cross: the import's `selfIntersects`, with its edges
 * swept along x (sorted by their left ends) instead of tried pair by pair.
 */
export const ringCrossesItself = (ring: readonly Pt[]): boolean => {
  const n = ring.length;
  if (n < 4) return false;
  const lo = (i: number) => Math.min(ring[i]!.x, ring[(i + 1) % n]!.x);
  const hi = (i: number) => Math.max(ring[i]!.x, ring[(i + 1) % n]!.x);
  const order = Array.from({ length: n }, (_, i) => i).sort((p, q) => lo(p) - lo(q));
  for (let a = 0; a < n; a++) {
    const i = order[a]!;
    const right = hi(i);
    for (let b = a + 1; b < n && lo(order[b]!) <= right; b++) {
      const j = order[b]!;
      const gap = Math.abs(i - j);
      if (gap <= 1 || gap === n - 1) continue;
      if (cross(ring[i]!, ring[(i + 1) % n]!, ring[j]!, ring[(j + 1) % n]!)) return true;
    }
  }
  return false;
};

/** `ground-ring-self-cross`: one per outline of the ground, off the bridges, that crosses itself. */
export const groundRingSelfCross = (chunks: readonly GroundChunk[]): Finding[] =>
  chunks.flatMap((c) =>
    c.ground.flatMap((g) => {
      if (g.bridge) return [];
      const ring = pointsOf(g.outline);
      if (!ringCrossesItself(ring)) return [];
      const x = ring.reduce((s, p) => s + p.x, 0) / ring.length;
      const z = ring.reduce((s, p) => s + p.z, 0) / ring.length;
      return [{ at: `${x.toFixed(0)},${z.toFixed(0)}`, what: `${c.id}: ${g.surface}, ${ring.length} points` }];
    }),
  );

/** A chunk's raster: the pieces over each cell (capped at 255), filled even-odd at the cells' centres. */
export interface StripRaster {
  readonly bounds: Bounds;
  readonly w: number;
  readonly h: number;
  readonly count: Uint8Array;
}

/** The crossings of a row with a piece's outline, kept from row to row and piece to piece. */
let crossings = new Float64Array(64);

/**
 * Scanline fill of every ground piece of the chunk off the bridges (the prototype's `rasterize`). It
 * reads the flat outlines as they are and keeps its crossings from row to row: points and an array a
 * row made the heap of the whole scan collect again and again (G-1689).
 */
export const stripRaster = (chunk: GroundChunk): StripRaster => {
  const b = chunk.bounds;
  const w = Math.round((b.maxX - b.minX) / STRIP_CELL);
  const h = Math.round((b.maxZ - b.minZ) / STRIP_CELL);
  const count = new Uint8Array(w * h);
  for (const g of chunk.ground) {
    if (g.bridge || g.outline.length < 6) continue;
    const o = g.outline;
    const n = o.length >> 1;
    if (crossings.length < n) crossings = new Float64Array(2 * n);
    let z0 = Infinity;
    let z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      z0 = Math.min(z0, o[2 * i + 1]!);
      z1 = Math.max(z1, o[2 * i + 1]!);
    }
    const r0 = Math.max(0, Math.floor((z0 - b.minZ) / STRIP_CELL));
    const r1 = Math.min(h - 1, Math.ceil((z1 - b.minZ) / STRIP_CELL));
    for (let row = r0; row <= r1; row++) {
      const z = b.minZ + (row + 0.5) * STRIP_CELL;
      let m = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const px = o[2 * i]!;
        const pz = o[2 * i + 1]!;
        const qx = o[2 * j]!;
        const qz = o[2 * j + 1]!;
        if (pz > z !== qz > z) crossings[m++] = px + ((z - pz) * (qx - px)) / (qz - pz);
      }
      sortFirst(crossings, m);
      for (let k = 0; k + 1 < m; k += 2) {
        const c0 = Math.max(0, Math.ceil((crossings[k]! - b.minX) / STRIP_CELL - 0.5));
        const c1 = Math.min(w - 1, Math.ceil((crossings[k + 1]! - b.minX) / STRIP_CELL - 0.5) - 1);
        for (let c = c0; c <= c1; c++) if (count[row * w + c]! < 255) count[row * w + c]!++;
      }
    }
  }
  return { bounds: b, w, h, count };
};

/**
 * The cells a check picks of a raster, nonzero: one buffer, laid again for each raster in turn, and
 * the city's 31 million cells passed over in a few loops rather than asked one by one through
 * closures (G-1689: `frontage-bare`, the first to need the gaps, paid a second and a half for them).
 */
let picked = new Uint8Array(0);
const pickedOf = (n: number): Uint8Array => {
  if (picked.length < n) picked = new Uint8Array(n);
  else picked.fill(0, 0, n);
  return picked;
};

/** The cells of the raster that overlap: two pieces or more over them. */
const overlapCells = ({ w, h, count }: StripRaster): Uint8Array => {
  const out = pickedOf(w * h);
  for (let i = 0; i < w * h; i++) if (count[i]! > 1) out[i] = 1;
  return out;
};

/** The bare cells with ground within `GAP_REACH` cells on both sides, along x or along z (the prototype's `gapCells`), where `keep` holds. */
const gapCells = ({ w, h, count }: StripRaster, keep: (c: number, r: number) => boolean): Uint8Array => {
  const out = pickedOf(w * h);
  const covered = (c: number, r: number) => c >= 0 && r >= 0 && c < w && r < h && count[r * w + c]! > 0;
  const near = (c: number, r: number, dc: number, dr: number) => {
    for (let k = 1; k <= GAP_REACH; k++) if (covered(c + dc * k, r + dr * k)) return true;
    return false;
  };
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      if (count[r * w + c] !== 0) continue;
      if (((near(c, r, -1, 0) && near(c, r, 1, 0)) || (near(c, r, 0, -1) && near(c, r, 0, 1))) && keep(c, r)) out[r * w + c] = 1;
    }
  return out;
};

/**
 * One finding per m² of the cells `pick` takes from each chunk's raster, rounded in each square of
 * the scan's keys (`SQUARE`, by the finding's place): the cells are counted square by square and a
 * finding falls on every 16th, half a square metre in. Not counted on across the city (G-756): a
 * piece moved in one chunk then moved the findings of every cell after it, in that chunk and the
 * next ones, and squares far from it gained or lost their key.
 */
const perSquareMetre = (rasters: readonly StripRaster[], pick: (r: StripRaster) => Uint8Array, what: string): Finding[] => {
  const out: Finding[] = [];
  // A square of the keys, `scan-keys.ts`'s: the place rounded to the metre, then its square. A
  // chunk's last half metre rounds into the next chunk's square, counted apart in each chunk.
  const square = (v: number) => Math.floor(Number(v.toFixed(0)) / SQUARE);
  for (const raster of rasters) {
    const cells = pick(raster);
    const { minX, minZ } = raster.bounds;
    const [x0, z0] = [square(minX + STRIP_CELL / 2), square(minZ + STRIP_CELL / 2)];
    // Each column's square from the chunk's first, each row's first counter.
    const col = Int32Array.from({ length: raster.w }, (_, c) => square(minX + (c + 0.5) * STRIP_CELL) - x0);
    const nx = (col[raster.w - 1] ?? 0) + 1;
    const rows = Int32Array.from({ length: raster.h }, (_, r) => (square(minZ + (r + 0.5) * STRIP_CELL) - z0) * nx);
    const counted = new Int32Array(nx * ((rows[raster.h - 1] ?? 0) / nx + 1));
    for (let r = 0; r < raster.h; r++) {
      const row = rows[r]!;
      for (let c = 0; c < raster.w; c++) {
        if (!cells[r * raster.w + c] || counted[row + col[c]!]!++ % CELLS_PER_M2 !== CELLS_PER_M2 / 2 - 1) continue;
        const x = minX + (c + 0.5) * STRIP_CELL;
        const z = minZ + (r + 0.5) * STRIP_CELL;
        out.push({ at: `${x.toFixed(0)},${z.toFixed(0)}`, what: `${what} ${x.toFixed(2)},${z.toFixed(2)}` });
      }
    }
  }
  return out;
};

/** `ground-strip-overlap`: m² of the city's ground under two pieces or more. */
export const groundStripOverlap = (rasters: readonly StripRaster[]): Finding[] => perSquareMetre(rasters, overlapCells, "overlap");

/** `ground-strip-gap`: m² of bare gaps up to 1.25 m wide between the city's ground pieces, off the buildings (`inBuilding`). */
export const groundStripGap = (rasters: readonly StripRaster[], inBuilding: (x: number, z: number) => boolean = () => false): Finding[] =>
  perSquareMetre(
    rasters,
    (raster) => {
      const { minX, minZ } = raster.bounds;
      return gapCells(raster, (c, r) => !inBuilding(minX + (c + 0.5) * STRIP_CELL, minZ + (r + 0.5) * STRIP_CELL));
    },
    "gap",
  );
