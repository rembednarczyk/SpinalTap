import { type GroundSurface, SURFACE_LIFT, type Vec3, type ViewDescriptor } from "../../../packages/core/src";
import { worldRing } from "../../../packages/engine/src/renderer/drones/drone-world";
import { DRAPE_GRID, type DrapeCells, type HeightAt, cellsMeeting, drapedTriangles as drapeCorners, finerGround } from "../../../packages/engine/src/renderer/mapcity/ground-plan";
import { BinIndex } from "../../../packages/engine/src/renderer/mapcity/map-index";
import { type Box2, type P2, boundsOf, triangulate } from "../../../packages/engine/src/renderer/mapcity/polygon";

/**
 * The ground surfaces of the scenery as the renderer drapes them (`drape`, ADR-0044), read off the
 * mesh it lays, and `paving-overlap-step`: two of them overlapping at different heights over the
 * ground where they meet (G-301). Each was cut into its own triangles and laid straight between
 * their corners, so on a bending terrain the two ran up to 3 cm apart: a step at the edge of the
 * upper one, patches of the lower one showing through it and the depth flickering between them.
 */

type Finding = { readonly at: string; readonly what: string };
type Item = { readonly view: ViewDescriptor; readonly at: Vec3 };
export type Tri = readonly [Vec3, Vec3, Vec3];

/** The surfaces the renderer lays with `drape` alone (steps, crossings and fountains have their own shapes). */
const DRAPED: ReadonlySet<GroundSurface> = new Set(["road", "sidewalk", "square", "cobble", "footway", "grass", "rail", "water"]);
/** The cells a piece's drawn triangles are sorted into for point queries (m). */
const CELL = 2;
const cellOf = (x: number, z: number): number => (Math.floor(x / CELL) + 1e4) * 4e4 + (Math.floor(z / CELL) + 1e4);

/** A piece of the drawn ground: its outline, surface, lift and its triangles as `drape` lays them, by cell. */
export interface DrawnPiece {
  readonly ring: readonly P2[];
  readonly surface: GroundSurface;
  readonly lift: number;
  /** Laid when first asked for: most of the city's paving never is. */
  readonly cells: () => ReadonlyMap<number, readonly Tri[]>;
  /** Its triangles in the drape's cells `within` takes, by cell, not kept: the drape lays a cell alike whatever others it lays. */
  readonly cellsWithin: (within: DrapeCells) => ReadonlyMap<number, readonly Tri[]>;
}

/**
 * The triangles `drape` lays `ring` as on `groundAt` at `lift`, as its mesh has them: the corners
 * merged to hundredths of a millimetre (the first one kept), each triangle wound to face up. Built
 * from the engine's `drapedTriangles`, not off a mesh (G-409): the mesh reads the ground four times
 * round every vertex for its normal, most of the check's time under coverage, and the normal is
 * not compared.
 */
export const drapedTriangles = (ring: readonly P2[], groundAt: HeightAt, lift: number, within?: DrapeCells): Tri[] => {
  const seen = new Map<number, Map<number, Vec3>>();
  const at = (p: Vec3): Vec3 => {
    const kx = Math.round(p.x * 1e5);
    const kz = Math.round(p.z * 1e5);
    let row = seen.get(kx);
    if (!row) seen.set(kx, (row = new Map()));
    const known = row.get(kz);
    if (known) return known;
    row.set(kz, p);
    return p;
  };
  return drapeCorners(ring, groundAt, lift, within).map(([p, q, r]): Tri => {
    const [a, b, c] = [at(p), at(q), at(r)];
    // `face`: the cross product of the edges against the up normal.
    const up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z);
    return up > 0 ? [a, c, b] : [a, b, c];
  });
};

const byCell = (tris: readonly Tri[]): Map<number, Tri[]> => {
  const cells = new Map<number, Tri[]>();
  for (const tri of tris) {
    const b = boundsOf(tri);
    for (let i = Math.floor(b.minX / CELL); i <= Math.floor(b.maxX / CELL); i++) {
      for (let k = Math.floor(b.minZ / CELL); k <= Math.floor(b.maxZ / CELL); k++) {
        const key = cellOf(i * CELL, k * CELL);
        const list = cells.get(key);
        if (list) list.push(tri);
        else cells.set(key, [tri]);
      }
    }
  }
  return cells;
};

/** The ground surfaces of `items` laid with `drape` on `groundAt` (off the bridges' decks: those follow their axis), and an index of their boxes. */
export const drawnPieces = (items: readonly Item[], groundAt: (x: number, z: number) => number): { pieces: DrawnPiece[]; index: BinIndex } => {
  const ground = finerGround(items, groundAt);
  const pieces: DrawnPiece[] = [];
  const index = new BinIndex();
  for (const { view, at } of items) {
    if (view.kind !== "ground" || !DRAPED.has(view.surface) || view.deck) continue;
    const ring = worldRing(view.outline, at);
    if (ring.length < 3) continue;
    const lift = SURFACE_LIFT[view.surface];
    let memo: Map<number, Tri[]> | null = null;
    index.add(pieces.push({ ring, surface: view.surface, lift, cells: () => (memo ??= byCell(drapedTriangles(ring, ground, lift))), cellsWithin: (within) => byCell(drapedTriangles(ring, ground, lift, within)) }) - 1, boundsOf(ring));
  }
  return { pieces, index };
};

/** The height of the drawn piece at (x, z), the highest of its triangles there; null off them. */
export const pieceHeightAt = (piece: DrawnPiece, x: number, z: number): number | null => heightIn(piece.cells(), x, z);

/** The height of the triangles of `cells` at (x, z), the highest of them there; null off them. */
const heightIn = (cells: ReadonlyMap<number, readonly Tri[]>, x: number, z: number): number | null => {
  let top: number | null = null;
  for (const [a, b, c] of cells.get(cellOf(x, z)) ?? []) {
    const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(d) < 1e-12) continue;
    const wa = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d;
    const wb = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
    if (wa < -1e-9 || wb < -1e-9 || wa + wb > 1 + 1e-9) continue;
    const y = wa * a.y + wb * b.y + (1 - wa - wb) * c.y;
    top = top === null ? y : Math.max(top, y);
  }
  return top;
};

/** How far apart two drawn pieces may lie over the ground where they meet (m): a tenth of the 1 cm between the nearest lifts. */
export const OVERLAP_STEP = 0.001;
/** The spacing of the points where two pieces are compared (m). */
const SAMPLE = 0.5;

/** How near a sample a triangle of a ring's `triangulate` must come to count (m): a corner merged to hundredths of a millimetre moves a drawn triangle by less. */
const MARGIN = 1e-3;
const drapeKey = (i: number, k: number): number => (i + 1e4) * 4e4 + (k + 1e4);
type Corners = readonly [P2, P2, P2];

/** The span along z of the triangle `t` over the strip from x0 to x1, into `span` (empty: from +∞ to −∞): its corners in it and its edges where they cross the strip's sides. */
const spanOver = (t: Corners, x0: number, x1: number, span: Float64Array): void => {
  let [lo, hi] = [Infinity, -Infinity];
  for (let e = 0; e < 3; e++) {
    const p = t[e]!;
    const q = t[e === 2 ? 0 : e + 1]!;
    if (p.x >= x0 && p.x <= x1) {
      if (p.z < lo) lo = p.z;
      if (p.z > hi) hi = p.z;
    }
    if (p.x === q.x) continue;
    if ((p.x - x0) * (q.x - x0) <= 0) {
      const z = p.z + ((q.z - p.z) * (x0 - p.x)) / (q.x - p.x);
      if (z < lo) lo = z;
      if (z > hi) hi = z;
    }
    if ((p.x - x1) * (q.x - x1) <= 0) {
      const z = p.z + ((q.z - p.z) * (x1 - p.x)) / (q.x - p.x);
      if (z < lo) lo = z;
      if (z > hi) hi = z;
    }
  }
  span[0] = lo;
  span[1] = hi;
};

/** A ring's `triangulate` (the triangles `drape` cuts on its grid), and by cell of the drape's grid those within `MARGIN` of it. */
interface RingCover {
  readonly tris: readonly Corners[];
  readonly cells: ReadonlyMap<number, readonly number[]>;
}

const ringCover = (ring: readonly P2[]): RingCover => {
  const g = DRAPE_GRID;
  const idx = triangulate(ring);
  const tris: Corners[] = [];
  const cells = new Map<number, number[]>();
  const span = new Float64Array(2);
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const tri = [ring[idx[t]!]!, ring[idx[t + 1]!]!, ring[idx[t + 2]!]!] as const;
    const b = boundsOf(tri);
    for (let i = Math.ceil((b.minX - MARGIN) / g) - 1; i * g - MARGIN <= b.maxX; i++) {
      spanOver(tri, Math.max(b.minX, i * g - MARGIN), Math.min(b.maxX, (i + 1) * g + MARGIN), span);
      for (let k = Math.ceil((span[0]! - MARGIN) / g) - 1; k * g - MARGIN <= span[1]!; k++) {
        const key = drapeKey(i, k);
        const list = cells.get(key);
        if (list) list.push(tris.length);
        else cells.set(key, [tris.length]);
      }
    }
    tris.push(tri);
  }
  return { tris, cells };
};

/** Spans along a line x: their count, then their ends, from and to. */
type Spans = { n: number; readonly ends: number[] };
const SPAN = new Float64Array(2);
/** Into `spans`: the spans along the line x where a triangle of `cover` listed in `list` comes within `MARGIN`. */
const nearSpans = (cover: RingCover, list: readonly number[], x: number, spans: Spans): void => {
  spans.n = 0;
  for (const t of list) {
    spanOver(cover.tris[t]!, x - MARGIN, x + MARGIN, SPAN);
    if (SPAN[0]! > SPAN[1]!) continue;
    spans.ends[2 * spans.n] = SPAN[0]! - MARGIN;
    spans.ends[2 * spans.n + 1] = SPAN[1]! + MARGIN;
    spans.n++;
  }
};
const inSpans = (spans: Spans, z: number): boolean => {
  for (let s = 0; s < spans.n; s++) if (z >= spans.ends[2 * s]! && z <= spans.ends[2 * s + 1]!) return true;
  return false;
};

/** A sample (sx·`SAMPLE`, sz·`SAMPLE`) as a number ordered as `pairSteps` reads the samples: by its cell of `CELL` (4 samples a side), then along x and z. */
const sampleOrder = (sx: number, sz: number): number => {
  const [cx, cz] = [Math.floor(sx / 4), Math.floor(sz / 4)];
  return ((cx + 2e4) * 4e4 + (cz + 2e4)) * 16 + (sx - cx * 4) * 4 + (sz - cz * 4);
};
const sampleOf = (order: number): [number, number] => {
  const cell = Math.floor(order / 16);
  const [cx, cz] = [Math.floor(cell / 4e4) - 2e4, (cell % 4e4) - 2e4];
  return [cx * 4 + Math.floor((order % 16) / 4), cz * 4 + (order % 4)];
};

/**
 * The samples of `box` both rings' triangles come within `MARGIN` of, in the order `pairSteps`
 * reads them: every one where both pieces are drawn, for a drawn triangle lies within its ring's
 * triangle, and a few more. The pieces a partition (ADR-0078), most of the samples of their boxes
 * lie off one of them (G-1483).
 */
const nearBoth = (a: RingCover, b: RingCover, box: Box2): number[] => {
  const g = DRAPE_GRID;
  const out: number[] = [];
  const [few, other] = a.cells.size <= b.cells.size ? [a, b] : [b, a];
  const spansA: Spans = { n: 0, ends: [] };
  const spansB: Spans = { n: 0, ends: [] };
  for (const [key, list] of few.cells) {
    const otherList = other.cells.get(key);
    if (!otherList) continue;
    const [i, k] = [Math.floor(key / 4e4) - 1e4, (key % 4e4) - 1e4];
    const [x0, x1] = [Math.max(box.minX, i * g), Math.min(box.maxX, (i + 1) * g)];
    const [z0, z1] = [Math.max(box.minZ, k * g), Math.min(box.maxZ, (k + 1) * g)];
    if (x0 > x1 || z0 > z1) continue;
    for (let sx = Math.ceil(x0 / SAMPLE); sx * SAMPLE <= x1; sx++) {
      nearSpans(few, list, sx * SAMPLE, spansA);
      if (spansA.n === 0) continue;
      nearSpans(other, otherList, sx * SAMPLE, spansB);
      for (let sz = Math.ceil(z0 / SAMPLE); sz * SAMPLE <= z1; sz++) {
        if (inSpans(spansA, sz * SAMPLE) && inSpans(spansB, sz * SAMPLE)) out.push(sampleOrder(sx, sz));
      }
    }
  }
  // A sample on a side of a cell is found from each cell it bounds.
  return [...new Set(out)].sort((p, q) => p - q);
};

/** The widest step of a pair of overlapping drawn pieces (indices into the pieces), where it is; 0 where they never lie over each other. */
export interface PairStep {
  readonly i: number;
  readonly j: number;
  readonly step: number;
  readonly x: number;
  readonly z: number;
}

/**
 * The cells of the drape's grid whose sides take in the point (x, z) (one, two or four: its lines
 * on whole multiples of the grid), and the cells round them: a corner the drape merges with one of
 * theirs (hundredths of a millimetre apart) lies in those, so the first of them is kept as laid whole.
 */
const drapeCellsAt = (x: number, z: number, into: Set<number>): void => {
  const [i, k] = [Math.floor(x / DRAPE_GRID), Math.floor(z / DRAPE_GRID)];
  for (let ci = i * DRAPE_GRID === x ? i - 2 : i - 1; ci <= i + 1; ci++) {
    for (let ck = k * DRAPE_GRID === z ? k - 2 : k - 1; ck <= k + 1; ck++) into.add(drapeKey(ci, ck));
  }
};

/** The samples of each pair whose boxes meet (with "boxes": all of the box) and the cells each piece is laid in for them. */
const pairSamples = (pieces: readonly DrawnPiece[], index: BinIndex, boxes: readonly Box2[], cells: "near" | "boxes") => {
  const pairs: { i: number; j: number; samples: number[] | null }[] = [];
  const shared: Box2[][] = pieces.map(() => []);
  const covers = new Map<number, RingCover>();
  const coverOf = (i: number) => covers.get(i) ?? covers.set(i, ringCover(pieces[i]!.ring)).get(i)!;
  const need = pieces.map(() => new Set<number>());
  pieces.forEach((_, i) => {
    for (const j of index.within(boxes[i]!)) {
      if (j <= i) continue;
      const [ba, bb] = [boxes[i]!, boxes[j]!];
      const box = { minX: Math.max(ba.minX, bb.minX), maxX: Math.min(ba.maxX, bb.maxX), minZ: Math.max(ba.minZ, bb.minZ), maxZ: Math.min(ba.maxZ, bb.maxZ) };
      if (cells === "boxes") {
        // 1 cm over: a point of both lies in the cells meeting it, and the drape lays a cell alike whatever others it lays.
        const over = { minX: box.minX - 0.01, maxX: box.maxX + 0.01, minZ: box.minZ - 0.01, maxZ: box.maxZ + 0.01 };
        shared[i]!.push(over);
        shared[j]!.push(over);
        pairs.push({ i, j, samples: null });
        continue;
      }
      const samples = nearBoth(coverOf(i), coverOf(j), box);
      pairs.push({ i, j, samples });
      for (const s of samples) {
        const [sx, sz] = sampleOf(s);
        drapeCellsAt(sx * SAMPLE, sz * SAMPLE, need[i]!);
        drapeCellsAt(sx * SAMPLE, sz * SAMPLE, need[j]!);
      }
    }
  });
  const within: DrapeCells[] =
    cells === "near"
      ? need.map((set) => (ci, ck) => set.has(drapeKey(ci, ck)))
      : shared.map((boxesOf) => {
          const meets = boxesOf.map((box) => cellsMeeting(box));
          return (ci, ck) => meets.some((m) => m(ci, ck));
        });
  return { pairs, within };
};

/**
 * The widest step of every pair of drawn pieces both of which are drawn at a sample of a `SAMPLE`
 * grid: how far apart their heights over the ground (their height less their lift) lie there.
 * Each piece laid only in the cells of the drape's grid round the samples `nearBoth` takes; with
 * `cells` "boxes" (before G-1483), in those meeting the boxes it shares and read at every sample
 * of the box, to check the samples against: the drape lays a cell alike whatever others it lays.
 */
export const pairSteps = (drawn: { pieces: readonly DrawnPiece[]; index: BinIndex }, cells: "near" | "boxes" = "near"): PairStep[] => stepsOf(drawn.pieces, laidPairs(drawn, cells));

/** The pairs of drawn pieces with their samples and their triangles laid round them: what `stepsOf` reads. */
export const laidPairs = ({ pieces, index }: { pieces: readonly DrawnPiece[]; index: BinIndex }, cells: "near" | "boxes" = "near") => {
  const { pairs, within } = pairSamples(pieces, index, pieces.map((p) => boundsOf(p.ring)), cells);
  const laid = new Map<number, ReadonlyMap<number, readonly Tri[]>>();
  for (const i of new Set(pairs.flatMap((p) => [p.i, p.j]))) laid.set(i, pieces[i]!.cellsWithin(within[i]!));
  return { pairs, laid };
};

const stepsOf = (pieces: readonly DrawnPiece[], { pairs, laid }: ReturnType<typeof laidPairs>): PairStep[] => {
  const out: PairStep[] = [];
  const boxes = pieces.map((p) => boundsOf(p.ring));
  const cellsOf = (i: number) => laid.get(i)!;
  for (const { i, j, samples } of pairs) {
    const [a, b] = [pieces[i]!, pieces[j]!];
    const [ca, cb] = [cellsOf(i), cellsOf(j)];
    let worst = { i, j, step: 0, x: 0, z: 0 };
    const read = (x: number, z: number) => {
      const ya = heightIn(ca, x, z);
      const yb = ya === null ? null : heightIn(cb, x, z);
      if (ya === null || yb === null) return;
      const step = Math.abs(ya - a.lift - (yb - b.lift));
      if (step > worst.step) worst = { i, j, step, x, z };
    };
    if (samples === null) everySample(boxes[i]!, boxes[j]!, ca, cb, read);
    else {
      for (const s of samples) {
        const [sx, sz] = sampleOf(s);
        read(sx * SAMPLE, sz * SAMPLE);
      }
    }
    out.push(worst);
  }
  return out;
};

/** Every sample of the box two pieces share, cell by cell, only in those both pieces lay triangles in: off them a piece's height is null. */
const everySample = (ba: Box2, bb: Box2, ca: ReadonlyMap<number, unknown>, cb: ReadonlyMap<number, unknown>, read: (x: number, z: number) => void): void => {
  const minX = Math.max(ba.minX, bb.minX);
  const maxX = Math.min(ba.maxX, bb.maxX);
  const minZ = Math.max(ba.minZ, bb.minZ);
  const maxZ = Math.min(ba.maxZ, bb.maxZ);
  for (let ci = Math.floor(minX / CELL); ci * CELL <= maxX; ci++) {
    for (let ck = Math.floor(minZ / CELL); ck * CELL <= maxZ; ck++) {
      const key = cellOf(ci * CELL, ck * CELL);
      if (!ca.has(key) || !cb.has(key)) continue;
      for (let sx = Math.ceil(Math.max(minX, ci * CELL) / SAMPLE); sx * SAMPLE < (ci + 1) * CELL && sx * SAMPLE <= maxX; sx++) {
        for (let sz = Math.ceil(Math.max(minZ, ck * CELL) / SAMPLE); sz * SAMPLE < (ck + 1) * CELL && sz * SAMPLE <= maxZ; sz++) read(sx * SAMPLE, sz * SAMPLE);
      }
    }
  }
};

/**
 * `paving-overlap-step`: pairs of drawn pieces whose heights over the ground differ by more than
 * `OVERLAP_STEP` somewhere they overlap (`pairSteps`). One per pair, at its widest step.
 */
export const pavingOverlapSteps = (drawn: { pieces: readonly DrawnPiece[]; index: BinIndex }, laid = laidPairs(drawn)): Finding[] =>
  stepsOf(drawn.pieces, laid)
    .filter((w) => w.step > OVERLAP_STEP)
    .map(({ i, j, step, x, z }) => ({ at: `${drawn.pieces[i]!.surface} and ${drawn.pieces[j]!.surface} at ${x.toFixed(1)},${z.toFixed(1)}`, what: `${(step * 100).toFixed(1)} cm apart over the ground` }));
