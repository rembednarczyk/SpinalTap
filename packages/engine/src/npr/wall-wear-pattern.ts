import { Constants, RawTexture, type Scene } from "../babylon";
import { octaves, patternHash } from "./wall-paint";

/**
 * The patterns of the worn walls (`wall-wear.ts`), as the vision makes them (`gl.js`, `kit/ornament/siec.js` of the trial): its
 * two noises, the cracks of its plaster and the stucco net of Lublin, all of them tiled.
 */

type Point = readonly [number, number];
interface Line { readonly p: readonly Point[]; readonly closed: boolean; readonly wide: number }
/** A boss where ribs meet: its place, its radius and its kind (a rose of eight petals, of five, a bead). */
interface Boss { readonly x: number; readonly y: number; readonly r: number; readonly kind: 0 | 1 | 2 }
interface Tile { readonly lines: readonly Line[]; readonly bosses: readonly Boss[] }

const TURN = Math.PI * 2;
const line = (p: readonly Point[], closed = false, wide = 1): Line => ({ p, closed, wide });
const round = (n: number, at: (a: number, i: number) => Point): readonly Point[] => Array.from({ length: n }, (_, i) => at((i / n) * TURN, i));
const oval = (x: number, y: number, r: number, ry = r, thin = false): Line => line(round(40, (a) => [x + Math.cos(a) * r, y + Math.sin(a) * ry]), true, thin ? 0.72 : 1);
const spoke = (a: number, from: number, to: number, wide = 1): Line => line([[Math.cos(a) * from, Math.sin(a) * from], [Math.cos(a) * to, Math.sin(a) * to]], false, wide);
const four = <T>(make: (a: number) => T): T[] => [0, 1, 2, 3].map((i) => make((i * TURN) / 4));
/** The ring at a tile's corner, and where the diagonals end on it. */
const CORNER = 0.27;
const DIAGONAL = Math.SQRT2 - CORNER - 0.05;
/** How high up a heart its notch is. */
const NOTCH = 22 / 28.9;
const heart = (from: number, high: number, wide: number, turn: number): Line =>
  line(round(44, (a) => {
    const t = Math.PI + a;
    const v = Math.sin(t) ** 3 * 0.5 * wide;
    const u = from + ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 17) / 28.9) * high;
    return [Math.cos(turn) * u - Math.sin(turn) * v, Math.sin(turn) * u + Math.cos(turn) * v];
  }), true);
const boss = (a: number, d: number, r: number): Boss => ({ x: Math.cos(a) * d, y: Math.sin(a) * d, r, kind: 2 });

/** The net's tiles on [-1, 1]: a star, four hearts and a ring. */
const STAR: Tile = { lines: [line(round(16, (a, i) => [Math.cos(a) * (i % 2 ? 0.53 : 0.88), Math.sin(a) * (i % 2 ? 0.53 : 0.88)]), true), oval(0, 0, 0.34, 0.34, true), ...four((a) => spoke(a, 0.88, 1)), ...four((a) => spoke(a + TURN / 8, 0.88, DIAGONAL, 0.8))], bosses: [{ x: 0, y: 0, r: 0.21, kind: 0 }] };
const HEARTS: Tile = { lines: [...four((a) => heart(0.2, 0.7, 0.74, a)), oval(0, 0, 0.2, 0.2, true), ...four((a) => spoke(a, 0.2 + 0.7 * NOTCH, 1)), ...four((a) => spoke(a + TURN / 8, 0.2, DIAGONAL, 0.72))], bosses: [{ x: 0, y: 0, r: 0.15, kind: 1 }, ...four((a) => boss(a + TURN / 8, 0.8, 0.09))] };
const RING: Tile = { lines: [oval(0, 0, 0.84), line(round(4, (a) => [Math.cos(a) * 0.84, Math.sin(a) * 0.84]), true, 0.72), oval(0, 0, 0.3, 0.3, true), ...four((a) => spoke(a, 0.3, 0.84, 0.6)), ...four((a) => spoke(a, 0.84, 1)), ...four((a) => spoke(a + TURN / 8, 0.84, DIAGONAL, 0.8))], bosses: [{ x: 0, y: 0, r: 0.19, kind: 0 }, ...four((a) => boss(a, 0.84, 0.085))] };
/** Two by two tiles to the pattern, as the vision lays them: by the diagonal. */
const TILES = [STAR, HEARTS, RING] as const;
/** The same, for the lattice of light over the clinic (`facade2077/ornament.ts`). */
export const NET_TILES: readonly Tile[] = TILES;

const smooth = (from: number, to: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** How far inside a boss a point is, in the net's units: at so far from its middle and at the angle a; a rose is a bead in a gap and petals round it. */
const bossDeep = (b: Boss, d: number, a: number): number => {
  if (b.kind === 2) return b.r - d;
  const petals = b.kind === 1 ? 5 : 8;
  const edge = b.r * (0.72 + 0.28 * Math.abs(Math.cos((a * petals) / 2)) ** 0.45);
  return Math.max(0.3 * b.r - d, Math.min(edge - d, d - 0.5 * b.r));
};

/** Half a rib's width in half tiles of the net. */
export const RIB = 0.085;

/** How far inside the net's ribs and bosses each point is, `size` texels to a side: 0.5 on an edge, 1 half a rib in, 0 as far out: cut at a half its edge is sharp at any distance, and a rib is one flat shape. */
export const netDepths = (size: number): Float32Array => {
  const out = new Float32Array(size * size);
  // In half tiles: the pattern is 4 of them wide.
  const k = size / 4;
  const deep = (inside: number): number => Math.max(0, Math.min(1, 0.5 + inside / (2 * RIB)));
  const at = (x: number, y: number): number => (((y % size) + size) % size) * size + (((x % size) + size) % size);
  const box = (x0: number, x1: number, y0: number, y1: number, height: (x: number, y: number) => number): void => {
    for (let y = Math.floor(y0 * k); y <= Math.ceil(y1 * k); y++) for (let x = Math.floor(x0 * k); x <= Math.ceil(x1 * k); x++) {
      const h = height((x + 0.5) / k, (y + 0.5) / k);
      const i = at(x, y);
      if (h > out[i]!) out[i] = h;
    }
  };
  const draw = (l: Line, cx: number, cy: number): void => {
    const half = RIB * l.wide;
    const reach = half + RIB;
    const p = l.closed ? [...l.p, l.p[0]!] : l.p;
    for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay, bx, by] = [p[i]![0] + cx, p[i]![1] + cy, p[i + 1]![0] + cx, p[i + 1]![1] + cy];
      const [dx, dy] = [bx - ax, by - ay];
      const long = dx * dx + dy * dy;
      box(Math.min(ax, bx) - reach, Math.max(ax, bx) + reach, Math.min(ay, by) - reach, Math.max(ay, by) + reach, (x, y) => {
        const t = long > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long)) : 0;
        return deep(half - Math.hypot(x - ax - dx * t, y - ay - dy * t));
      });
    }
  };
  const stud = (b: Boss, cx: number, cy: number): void => {
    const [x0, y0] = [b.x + cx, b.y + cy];
    box(x0 - b.r - RIB, x0 + b.r + RIB, y0 - b.r - RIB, y0 + b.r + RIB, (x, y) => deep(bossDeep(b, Math.hypot(x - x0, y - y0), Math.atan2(y - y0, x - x0))));
  };
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const [cx, cy] = [2 * i + 1, 2 * j + 1];
    const tile = TILES[(i + j) as 0 | 1 | 2];
    for (const l of tile.lines) draw(l, cx, cy);
    for (const b of tile.bosses) stud(b, cx, cy);
    // The ring at the corner they share, and the beads in the middle of their sides.
    draw(oval(0, 0, CORNER), cx - 1, cy - 1);
    stud({ x: 0, y: 0, r: 0.17, kind: ((i + j) % 2) as 0 | 1 }, cx - 1, cy - 1);
    stud({ x: 0, y: 0, r: 0.085, kind: 2 }, cx - 1, cy);
    stud({ x: 0, y: 0, r: 0.085, kind: 2 }, cx, cy - 1);
  }
  return out;
};

/** The cracks of the plaster, 0..1: the edges of five cells to a side, bent by a noise. */
const cracks = (size: number): Float32Array => {
  const cells = 5;
  const [bendX, bendY] = [octaves(size, 9, 0, patternHash), octaves(size, 9, 0.4, patternHash)];
  const wrap = (n: number): number => ((n % cells) + cells) % cells;
  const points = Array.from({ length: cells * cells }, (_, i) => [patternHash(i % cells, Math.floor(i / cells)), patternHash((i % cells) + 71, Math.floor(i / cells) + 71)] as const);
  return Float32Array.from({ length: size * size }, (_, at) => {
    const x = (((at % size) + 0.5) / size + (bendX[at]! - 0.5) * 0.12) * cells;
    const y = ((Math.floor(at / size) + 0.5) / size + (bendY[at]! - 0.5) * 0.12) * cells;
    const [i, j] = [Math.floor(x), Math.floor(y)];
    let [first, second] = [9, 9];
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const p = points[wrap(j + b) * cells + wrap(i + a)]!;
      const d = (i + a + p[0] - x) ** 2 + (j + b + p[1] - y) ** 2;
      if (d < first) [first, second] = [d, first];
      else if (d < second) second = d;
    }
    return 1 - smooth(0, 0.033, Math.sqrt(second) - Math.sqrt(first));
  });
};

const level = (x: number): number => Math.round(Math.max(0, Math.min(1, x)) * 255);

/** The bytes of the pattern, `size` texels to a side: r the noise of 4 cells, g that of 14, b the cracks, a how far inside the net's ribs. */
export const wearPattern = (size: number): Uint8Array => {
  const [coarse, fine, crack, net] = [octaves(size, 4, 0, patternHash), octaves(size, 14, 0.5, patternHash), cracks(size), netDepths(size)];
  const out = new Uint8Array(4 * size * size);
  for (let i = 0; i < size * size; i++) out.set([level((coarse[i]! - 0.22) * 1.75), level((fine[i]! - 0.22) * 1.75), level(crack[i]!), level(net[i]!)], 4 * i);
  return out;
};

/** The patterns on the graphics card, made once for a scene: 1.4 MB with its mipmaps at 512 texels to a side, 0.35 MB at a phone's 256. */
export const wearTexture = (scene: Scene, lite: boolean): RawTexture => {
  const size = lite ? 256 : 512;
  const t = new RawTexture(wearPattern(size), size, size, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Constants.TEXTURE_TRILINEAR_SAMPLINGMODE);
  t.name = "wall-wear";
  t.wrapU = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 4;
  return t;
};
