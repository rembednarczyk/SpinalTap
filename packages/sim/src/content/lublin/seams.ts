import { type TerrainGrid, terrainHeightAt } from "@seki/core";

/** A chunk by its id and rectangle. */
export interface SeamChunk {
  readonly id: string;
  readonly bounds: { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
}

/** Where two chunks' rectangles meet: the line x (`along` "z") or z (`along` "x") at `at`, from `lo` to `hi` along it. */
export interface Seam {
  readonly a: string;
  readonly b: string;
  readonly along: "x" | "z";
  readonly at: number;
  readonly lo: number;
  readonly hi: number;
}

/** The stretches where the chunks' rectangles meet side by side (a corner alone is none). */
export const chunkSeams = (chunks: readonly SeamChunk[]): Seam[] => {
  const out: Seam[] = [];
  for (let i = 0; i < chunks.length; i++) {
    for (let j = i + 1; j < chunks.length; j++) {
      const [p, q] = [chunks[i]!, chunks[j]!];
      const [a, b] = [p.bounds, q.bounds];
      const [zLo, zHi] = [Math.max(a.minZ, b.minZ), Math.min(a.maxZ, b.maxZ)];
      const [xLo, xHi] = [Math.max(a.minX, b.minX), Math.min(a.maxX, b.maxX)];
      if (zHi > zLo && (a.maxX === b.minX || a.minX === b.maxX)) out.push({ a: p.id, b: q.id, along: "z", at: a.maxX === b.minX ? a.maxX : a.minX, lo: zLo, hi: zHi });
      if (xHi > xLo && (a.maxZ === b.minZ || a.minZ === b.maxZ)) out.push({ a: p.id, b: q.id, along: "x", at: a.maxZ === b.minZ ? a.maxZ : a.minZ, lo: xLo, hi: xHi });
    }
  }
  return out;
};

/**
 * The grids with each seam's points taken from the coarser grid's surface there (ADR-0043: the
 * chunks' terrain meets at their seams). The import samples each chunk's grid on its own cell and
 * the shaping moves each grid's own points, so where the cells differ the finer grid's points
 * between the coarser's lay up to 0.4 m off its surface, and a pad on a point of one grid alone
 * left a ledge of 3.3 m (G-748, the arcade of the Arkady on the 4 m grid by the 2.5 m one). The
 * import's cells are each a multiple of the finer ones (G-758), so the two then meet exactly; a
 * 4 m grid by 5 m and 2.5 m ones met only every 20 m and kept ledges of up to 0.51 m. The coarsest
 * owners go first, so the points a seam reads are already set where a coarser seam sets them;
 * between grids of one cell the first in the table owns the seam, as it owns the ground on it
 * (`groundY`).
 */
export const stitchSeams = (chunks: readonly SeamChunk[], grids: ReadonlyMap<string, TerrainGrid>): Map<string, TerrainGrid> => {
  const out = new Map([...grids].map(([id, g]) => [id, { ...g, heights: [...g.heights] }]));
  const order = new Map(chunks.map((c, i) => [c.id, i]));
  const pairs = chunkSeams(chunks).flatMap((s) => {
    const [ga, gb] = [out.get(s.a), out.get(s.b)];
    if (!ga || !gb) return [];
    const aOwns = ga.cell > gb.cell || (ga.cell === gb.cell && order.get(s.a)! < order.get(s.b)!);
    return [{ s, owner: aOwns ? ga : gb, follower: aOwns ? gb : ga }];
  });
  pairs.sort((p, q) => q.owner.cell - p.owner.cell);
  for (const { s, owner, follower } of pairs) stitch(s, owner, follower);
  return out;
};

/** The points of `g` on the seam `s` take `owner`'s surface there. */
const stitch = (s: Seam, owner: TerrainGrid, g: { readonly originX: number; readonly originZ: number; readonly cell: number; readonly cols: number; readonly rows: number; readonly heights: number[] }): void => {
  const fixed = s.along === "z" ? Math.round((s.at - g.originX) / g.cell) : Math.round((s.at - g.originZ) / g.cell);
  const origin = s.along === "z" ? g.originZ : g.originX;
  const [k0, k1] = [Math.ceil((s.lo - origin) / g.cell - 1e-9), Math.floor((s.hi - origin) / g.cell + 1e-9)];
  for (let k = k0; k <= k1; k++) {
    const [col, row] = s.along === "z" ? [fixed, k] : [k, fixed];
    if (col < 0 || col >= g.cols || row < 0 || row >= g.rows) continue;
    g.heights[row * g.cols + col] = terrainHeightAt(owner, g.originX + col * g.cell, g.originZ + row * g.cell);
  }
};

/** What `stitchedChunk` reads of the map: the chunks by id and table order, their neighbours, cells and grids before the seams. */
export interface SeamSource {
  readonly index: ReadonlyMap<string, number>;
  readonly chunk: (id: string) => SeamChunk;
  /** The chunks whose rectangles touch `id`'s (a superset is fine: a chunk with no seam adds nothing). */
  readonly touching: (id: string) => readonly string[];
  /** A chunk's cell after the shaping (the seams keep it), cheaper than its grid. */
  readonly cell: (id: string) => number;
  /** A chunk's grid before the seams. */
  readonly grid: (id: string) => TerrainGrid;
}

/** Where a seam stands in `stitchSeams`' order: the owner's cell, coarsest first, then the pair's place in `chunkSeams`. */
type Place = readonly [number, number, number, number];
const earlier = (p: Place, q: Place): boolean => {
  for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return p[i]! < q[i]!;
  return false;
};

interface Stitch {
  readonly s: Seam;
  readonly owner: string;
  readonly follower: string;
  readonly place: Place;
}

/** The seams of chunk `id` with each chunk touching it, each with its owner as `stitchSeams` picks it. */
const stitchesOf = (src: SeamSource, id: string): Stitch[] =>
  src.touching(id).flatMap((other) => {
    const [i, j] = [src.index.get(id)!, src.index.get(other)!];
    if (i === j) return [];
    const [lo, hi] = i < j ? [id, other] : [other, id];
    const [ca, cb] = [src.cell(lo), src.cell(hi)];
    // Between grids of one cell the first in the table owns the seam: that is `lo`.
    const owner = ca >= cb ? lo : hi;
    return chunkSeams([src.chunk(lo), src.chunk(hi)]).map((s, n) => ({ s, owner, follower: owner === lo ? hi : lo, place: [-Math.max(ca, cb), Math.min(i, j), Math.max(i, j), n] as const }));
  });

type Box = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
/** The points a seam writes on its follower: on its line from `lo` to `hi`, grown by `grow`. */
const seamBox = (s: Seam, grow: number): Box =>
  s.along === "z" ? { minX: s.at - grow, maxX: s.at + grow, minZ: s.lo - grow, maxZ: s.hi + grow } : { minX: s.lo - grow, maxX: s.hi + grow, minZ: s.at - grow, maxZ: s.at + grow };
const grownBy = (b: Box, by: number): Box => ({ minX: b.minX - by, maxX: b.maxX + by, minZ: b.minZ - by, maxZ: b.maxZ + by });
const within = (a: Box, b: Box): boolean => a.minX >= b.minX && a.maxX <= b.maxX && a.minZ >= b.minZ && a.maxZ <= b.maxZ;
const common = (a: Box, b: Box): Box | null => {
  const out = { minX: Math.max(a.minX, b.minX), maxX: Math.min(a.maxX, b.maxX), minZ: Math.max(a.minZ, b.minZ), maxZ: Math.min(a.maxZ, b.maxZ) };
  return out.minX <= out.maxX && out.minZ <= out.maxZ ? out : null;
};
/** Slack on the boxes for the grids' points off the seam's line by rounding (m). */
const SLACK = 1e-6;

/**
 * The grid of chunk `id` as `stitchSeams` leaves it over the whole map, from its neighbourhood
 * alone (ADR-0115). `stitchSeams` takes the seams coarsest owner first, so a point a seam reads of
 * its owner may have been set by an earlier seam the owner follows. A seam's point reads the
 * owner's cell round it (bilinear: the cell's corners), so what it needs of an earlier seam is the
 * part of that seam within a cell of the points it needs itself, and so on: along a row of one
 * cell the chunks meet only at the corners, and what a corner needs stays round that corner. The
 * chunk's own seams whole with those parts, laid in `stitchSeams`' order, give its grid to the
 * bit: each point read is what it was over the whole map. A seam laid for a part writes its other
 * points too, maybe off, but nothing needed reads them.
 */
export const stitchedChunk = (src: SeamSource, id: string): TerrainGrid => {
  const need = new Map<string, { readonly t: Stitch; readonly parts: Box[] }>();
  const keyOf = (t: Stitch) => `${t.s.a}|${t.s.b}|${t.s.along}|${t.s.at}`;
  const visit = (t: Stitch, part: Box): void => {
    const seen = need.get(keyOf(t)) ?? { t, parts: [] };
    if (seen.parts.some((p) => within(part, p))) return;
    seen.parts.push(part);
    need.set(keyOf(t), seen);
    const read = grownBy(part, src.cell(t.owner) + SLACK);
    for (const q of stitchesOf(src, t.owner)) {
      if (q.follower !== t.owner || !earlier(q.place, t.place)) continue;
      const wanted = common(seamBox(q.s, SLACK), read);
      if (wanted) visit(q, wanted);
    }
  };
  for (const t of stitchesOf(src, id)) if (t.follower === id) visit(t, seamBox(t.s, SLACK));
  const work = new Map<string, TerrainGrid & { heights: number[] }>();
  const grid = (k: string) => {
    if (!work.has(k)) {
      const g = src.grid(k);
      work.set(k, { ...g, heights: [...g.heights] });
    }
    return work.get(k)!;
  };
  for (const { t } of [...need.values()].sort((p, q) => (earlier(p.t.place, q.t.place) ? -1 : 1))) stitch(t.s, grid(t.owner), grid(t.follower));
  return grid(id);
};
