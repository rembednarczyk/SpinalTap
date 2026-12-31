/**
 * The shape of the ballistic vest (`vest-plate`, G-870), in plain arrays: a plate carrier built over a figure's
 * top as a thing of its own, not a copy of its cloth. Folds, lapels and a zip under it do not show in it:
 *
 * 1. The top is cut across at every centimetre of height; the farthest of each cut ahead and behind, spanned over
 *    its hollows (`span`) and evened out, is what the boards of the front and the back lie on. The straps lie on the hull of
 *    its cuts beside the neck, the side bands on the hull of its cuts round the waist: both are drawn tight.
 * 2. Each piece is a closed board (`board`): an outer face, a bevel and walls that go down into the cloth, so no gap
 *    shows under an edge and the ink hull (back faces along the normals) has no seam to break at.
 * 3. Its bones are the trunk's, one mix for each height: it bends with the back and turns with the chest, and is stiff across.
 *
 * Measures are metres on a figure 1.6 m tall (`FIGURE`); x to the figure's right, y up from her feet, z ahead of her middle.
 */

/** The height of the figure the measures below are of. */
export const FIGURE = 1.6;

type Point = readonly [number, number, number];
type Rgb = readonly [number, number, number];
/** A bone and its share. */
type Share = readonly [number, number];

export interface PlateCloth {
  /** Three a vertex, in the frame above. */
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  /** The trunk's bones a vertex hangs on, their shares summing to 1. */
  readonly bones: (vertex: number) => readonly Share[];
}

export interface PlateShape {
  readonly positions: number[];
  readonly normals: number[];
  readonly colours: number[];
  readonly indices: number[];
  /** Four bones and four shares a vertex. */
  readonly bones: number[];
  readonly shares: number[];
}

const rgb = (hex: number): Rgb => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
/** Graphite cloth, its darker binding, the webbing and the stitches across it. */
const BASE = rgb(0x302f30);
const TRIM = rgb(0x121213);
const WEB = rgb(0x1e1e20);
const STITCH = rgb(0x0a0a0b);

/** The boards' own measures. */
const CARRIER = { half: [0.098, 0.104], hem: 0.965, neck: 1.222, rise: 0.036, back: 1.256, lift: 0.011, trim: 0.01 } as const;
const PANEL = { half: 0.08, hem: 0.995, top: 1.19, corner: 0.045, lift: 0.02 } as const;
const WEBBING = { rows: [1.061, 1.108, 1.155], tall: 0.022, half: 0.074, stitches: [-0.0555, -0.0185, 0.0185, 0.0555], lift: 0.0225 } as const;
const STRAP = { half: 0.025, ends: 0.08, top: 0.094, from: 1.19, lift: 0.021 } as const;
const BAND = { low: 0.985, high: 1.075, from: 0.085, lift: 0.009 } as const;
const BUCKLE = { from: 0.24, to: 0.42, lift: 0.0135 } as const;
/** How wide the bevel is, and how far the walls go into the cloth. */
const BEVEL = 0.0025;
const INTO = 0.006;

const COLS = 13;
const STEP = 0.01;
const LOW = 0.92;
const ROWS = 41;
/** A stiff board spans the cloth's hollows by so much, across and along (m). */
const SPAN = { across: 0.03, along: 0.03 } as const;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
const smooth = (v: number, a: number, b: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const along = (p: Point, n: Point, d: number): Point => [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d];
const unit = (a: Point): Point => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Where a plane cuts an edge of the cloth: the edge's ends and the place between them. */
interface Cut {
  readonly p: Point;
  readonly a: number;
  readonly b: number;
  readonly t: number;
}

/** Cuts the cloth by `n` planes across an axis, `step` apart from `first` up: for each the pairs of ends it cuts of the triangles. */
const cutsAt = ({ positions: p, indices }: PlateCloth, axis: 0 | 1, first: number, step: number, n: number): [Cut, Cut][][] => {
  const out: [Cut, Cut][][] = Array.from({ length: n }, () => []);
  for (let i = 0; i + 2 < indices.length; i += 3) {
    const [h0, h1, h2] = [p[indices[i]! * 3 + axis]!, p[indices[i + 1]! * 3 + axis]!, p[indices[i + 2]! * 3 + axis]!];
    const last = Math.min(n - 1, Math.floor((Math.max(h0, h1, h2) - first) / step));
    for (let r = Math.max(0, Math.ceil((Math.min(h0, h1, h2) - first) / step)); r <= last; r++) {
      const at = first + r * step;
      const ends: Cut[] = [];
      for (let k = 0; k < 3; k++) {
        const [a, b] = [indices[i + k]!, indices[i + ((k + 1) % 3)]!];
        const [da, db] = [p[a * 3 + axis]! - at, p[b * 3 + axis]! - at];
        if (da < 0 === db < 0) continue;
        const t = da / (da - db);
        const of = (c: number): number => p[a * 3 + c]! + (p[b * 3 + c]! - p[a * 3 + c]!) * t;
        ends.push({ p: [of(0), of(1), of(2)], a, b, t });
      }
      if (ends.length === 2) out[r]!.push([ends[0]!, ends[1]!]);
    }
  }
  return out;
};

/** A taut line over `values`, at most `most` above each. */
const span = (values: readonly number[], most: number): number[] => {
  const top: number[] = [];
  for (let i = 0; i < values.length; i++) {
    while (top.length > 1) {
      const [a, b] = [top.at(-2)!, top.at(-1)!];
      if ((values[b]! - values[a]!) * (i - a) > (values[i]! - values[a]!) * (b - a)) break;
      top.pop();
    }
    top.push(i);
  }
  let k = 0;
  return values.map((v, i) => {
    while (k + 2 < top.length && top[k + 1]! <= i) k++;
    const [a, b] = [top[k]!, top[k + 1] ?? top[k]!];
    return Math.min(v + most, a === b ? v : values[a]! + ((values[b]! - values[a]!) * (i - a)) / (b - a));
  });
};

type Grid = number[][];
/** Each row at least as far out as the rows beside it. */
const widened = (g: Grid): Grid => g.map((row, j) => row.map((v, i) => Math.max(v, g[j - 1]?.[i] ?? v, g[j + 1]?.[i] ?? v)));
const evened = (g: Grid): Grid =>
  g.map((row, j) =>
    row.map((v, i) => {
      const near = [row[i - 1], row[i + 1], g[j - 1]?.[i], g[j + 1]?.[i]].filter((x) => x !== undefined);
      return (v + near.reduce((s, x) => s + x, 0) / near.length) / 2;
    }),
  );

/** Fills what has no cloth from the nearest that has, along the row and then from the row under or over it. */
const filled = (g: (number | null)[][]): Grid => {
  const near = (list: readonly (number | null)[], i: number): number | null => {
    for (let d = 0; d < list.length; d++) for (const v of [list[i - d], list[i + d]]) if (v !== null && v !== undefined) return v;
    return null;
  };
  const rows = g.map((row) => row.map((_, i) => near(row, i)));
  return rows.map((row, j) => row.map((v, i) => v ?? near(rows.map((r) => r[i]!), j) ?? 0));
};

/** The cloth's farthest ahead (`side` 1) or behind (-1) over the board's grid, as it is and as a stiff board lies on it. */
interface Side {
  readonly raw: (x: number, y: number) => number;
  readonly over: (x: number, y: number) => number;
}

const read = (g: Grid) => (x: number, y: number): number => {
  const [i, j] = [clamp(x / STEP + (COLS - 1), 0, 2 * COLS - 2.001), clamp((y - LOW) / STEP, 0, ROWS - 1.001)];
  const [a, b] = [Math.floor(i), Math.floor(j)];
  const row = (r: readonly number[]): number => r[a]! + (r[a + 1]! - r[a]!) * (i - a);
  return row(g[b]!) + (row(g[b + 1]!) - row(g[b]!)) * (j - b);
};

const sideOf = (cuts: readonly (readonly [Cut, Cut][])[], side: 1 | -1): Side => {
  const raw = filled(
    cuts.map((row) => {
      const far: (number | null)[] = Array.from({ length: 2 * COLS - 1 }, () => null);
      for (const [{ p }, { p: q }] of row) {
        const [lo, hi] = p[0] < q[0] ? [p, q] : [q, p];
        for (let i = Math.max(0, Math.ceil(lo[0] / STEP) + COLS - 1); i < far.length && (i - COLS + 1) * STEP <= hi[0]; i++) {
          const z = side * (lo[2] + ((hi[2] - lo[2]) * ((i - COLS + 1) * STEP - lo[0])) / (hi[0] - lo[0] || 1));
          far[i] = Math.max(far[i] ?? -Infinity, z);
        }
      }
      return far;
    }),
  );
  const across = raw.map((row) => span(row, SPAN.across));
  const columns = across[0]!.map((_, i) => span(across.map((row) => row[i]!), SPAN.along));
  let over: Grid = across.map((row, j) => row.map((_, i) => columns[i]![j]!));
  for (let k = 0; k < 3; k++) over = evened(over).map((row, j) => row.map((v, i) => Math.max(v, raw[j]![i]!)));
  over = evened(over);
  const [r, o] = [read(raw), read(over)];
  return { raw: (x, y) => side * r(x, y), over: (x, y) => side * o(x, y) };
};

/** The hull of points round `(cu, cv)` as distances at `n` angles from 0 to `turn`. */
const hullRound = (points: readonly (readonly [number, number])[], cu: number, cv: number, turn: number, n: number): number[] => {
  // A hull's reach at an angle: the least, over the lines that hold every point, of the distance to the line.
  const lines = Array.from({ length: 72 }, (_, k) => {
    const a = (k / 72) * 2 * Math.PI;
    const [u, v] = [Math.cos(a), Math.sin(a)];
    let far = 0;
    for (const p of points) far = Math.max(far, (p[0] - cu) * u + (p[1] - cv) * v);
    return [a, far] as const;
  });
  return Array.from({ length: n }, (_, i) => {
    const at = (i / (n - 1)) * turn;
    return lines.reduce((m, [a, d]) => (Math.cos(a - at) > 0.1 ? Math.min(m, d / Math.cos(a - at)) : m), Infinity);
  });
};

/** A piece: a grid of places on what it lies on, `s` across and `t` along it, 0 to 1. */
interface Board {
  readonly s: readonly number[];
  readonly t: readonly number[];
  readonly at: (s: number, t: number) => Point;
  /** Its outer face so far off that. */
  readonly lift: number;
  /** Its walls so deep under that. */
  readonly sink: (p: Point) => number;
  readonly colour: (i: number, j: number) => Rgb;
  readonly wall: Rgb;
  /** It lies on another piece: no ink hull round it, which the piece under it let through in dashes. */
  readonly on?: boolean;
  /** Its edges stand upright, not aslant with its face: it keeps to its width beside a collar. */
  readonly upright?: boolean;
}

type Mix = (y: number) => readonly Share[];

class Writer {
  readonly out: PlateShape = { positions: [], normals: [], colours: [], indices: [], bones: [], shares: [] };

  constructor(private readonly mix: Mix) {}

  private put(p: Point, n: Point, c: Rgb): number {
    const o = this.out;
    o.positions.push(...p);
    o.normals.push(...n);
    o.colours.push(...c, 1);
    const mix = this.mix(p[1]);
    for (let k = 0; k < 4; k++) {
      o.bones.push(mix[k]?.[0] ?? 0);
      o.shares.push(mix[k]?.[1] ?? 0);
    }
    return o.positions.length / 3 - 1;
  }

  /** A triangle that faces `n`, in Babylon's sense of the winding. */
  private face(a: number, b: number, c: number, n: Point): void {
    const p = (i: number): Point => [this.out.positions[i * 3]!, this.out.positions[i * 3 + 1]!, this.out.positions[i * 3 + 2]!];
    const g = cross(minus(p(b), p(a)), minus(p(c), p(a)));
    if (Math.hypot(...g) < 1e-12) return;
    if (dot(g, n) < 0) this.out.indices.push(a, b, c);
    else this.out.indices.push(a, c, b);
  }

  board({ s, t, at, lift, sink, colour, wall, on = false, upright = false }: Board, out: (p: Point) => Point): void {
    const E = 0.02;
    const spots = t.map((v) =>
      s.map((u) => {
        const p = at(u, v);
        const [ua, ub, va, vb] = [clamp(u - E, 0, 1), clamp(u + E, 0, 1), clamp(v - E, 0, 1), clamp(v + E, 0, 1)];
        const n = unit(cross(minus(at(ub, v), at(ua, v)), minus(at(u, vb), at(u, va))));
        const normal: Point = dot(n, out(p)) < 0 ? [-n[0], -n[1], -n[2]] : n;
        const off = upright ? unit([0, normal[1], normal[2]]) : normal;
        return { p, n: normal, off, face: along(p, off, lift) };
      }),
    );
    for (let j = 0; j + 1 < t.length; j++)
      for (let i = 0; i + 1 < s.length; i++) {
        const c = colour(i, j);
        const q = [spots[j]![i]!, spots[j]![i + 1]!, spots[j + 1]![i + 1]!, spots[j + 1]![i]!].map(({ face, n }) => this.put(face, n, c));
        this.face(q[0]!, q[1]!, q[2]!, spots[j]![i]!.n);
        this.face(q[0]!, q[2]!, q[3]!, spots[j]![i]!.n);
      }
    const [I, J] = [s.length - 1, t.length - 1];
    const loop = [...s.slice(1).map((_, i) => spots[0]![i]!), ...t.slice(1).map((_, j) => spots[j]![I]!), ...s.slice(1).map((_, i) => spots[J]![I - i]!), ...t.slice(1).map((_, j) => spots[J - j]![0]!)];
    const middle = spots[J >> 1]![I >> 1]!.p;
    const rings = loop.map((v, k) => {
      const [a, b] = [loop.at(k - 1)!, loop[(k + 1) % loop.length]!];
      const side = (from: typeof v, to: typeof v): Point => {
        const c = unit(cross(minus(to.p, from.p), v.off));
        return dot(c, minus(v.p, middle)) < 0 ? [-c[0], -c[1], -c[2]] : c;
      };
      const w = unit(along(side(a, v), side(v, b), 1));
      const edge = along(v.face, w, BEVEL);
      return { w, ids: [this.put(v.face, v.n, wall), this.put(along(edge, v.off, -BEVEL), on ? v.n : w, wall), this.put(along(edge, v.off, -lift - sink(v.p)), w, wall)] };
    });
    rings.forEach((r, k) => {
      const q = rings[(k + 1) % rings.length]!;
      for (const h of [0, 1]) {
        this.face(r.ids[h]!, q.ids[h]!, q.ids[h + 1]!, r.w);
        this.face(r.ids[h]!, q.ids[h + 1]!, r.ids[h + 1]!, r.w);
      }
    });
  }
}

/** The trunk's bones at each height, the mean of the cloth there. */
const mixOf = (cuts: readonly (readonly [Cut, Cut][])[], bones: PlateCloth["bones"]): Mix => {
  const rows = cuts.map((row) => {
    const sum = new Map<number, number>();
    for (const cut of row.flat()) {
      if (Math.abs(cut.p[0]) > 0.11) continue;
      for (const [v, share] of [[cut.a, 1 - cut.t], [cut.b, cut.t]] as const) for (const [bone, w] of bones(v)) sum.set(bone, (sum.get(bone) ?? 0) + w * share);
    }
    const all = [...sum.values()].reduce((s, w) => s + w, 0);
    return new Map([...sum].map(([b, w]) => [b, w / all]));
  });
  // A mix for each millimetre there is a vertex at.
  const known = new Map<number, readonly Share[]>();
  const at = (j: number): readonly Share[] => {
    const sum = new Map<number, number>();
    for (let k = Math.max(0, Math.ceil(j - 3)); k <= Math.min(ROWS - 1, j + 3); k++) for (const [b, v] of rows[k]!) sum.set(b, (sum.get(b) ?? 0) + v * (3 - Math.abs(k - j)));
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const all = top.reduce((s, [, w]) => s + w, 0) || 1;
    return top.map(([b, w]) => [b, w / all] as const);
  };
  return (y) => {
    const mm = Math.round((y - LOW) * 1000);
    const mix = known.get(mm) ?? at(clamp(mm / (STEP * 1000), 0, ROWS - 1));
    known.set(mm, mix);
    return mix;
  };
};

const even = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => i / n);
/** 0 to 1 in `n` steps between a binding `edge` wide at either end. */
const bound = (n: number, edge: number): number[] => [0, ...even(n).map((v) => edge + v * (1 - 2 * edge)), 1];
const ahead = (z: number) => (): Point => [0, 0, z];

/** The carrier, its plate and the webbing on it, in front or behind. */
const boards = (w: Writer, side: Side, sign: 1 | -1): void => {
  const top = (x: number): number => (sign > 0 ? CARRIER.neck + CARRIER.rise * smooth(Math.abs(x), 0.004, 0.06) : CARRIER.back);
  const on = (x: number, y: number): Point => [x, y, side.over(x, y)];
  const s = bound(16, CARRIER.trim / (2 * CARRIER.half[0]));
  const t = bound(11, CARRIER.trim / 0.27);
  const binding = (i: number, j: number): Rgb => (i === 0 || j === 0 || i === s.length - 2 || j === t.length - 2 ? TRIM : BASE);
  const wide = (y: number): number => CARRIER.half[0] + (CARRIER.half[1] - CARRIER.half[0]) * y;
  w.board(
    {
      s,
      t,
      at: (u, v) => {
        const x = (2 * u - 1) * wide(v);
        return on(x, CARRIER.hem + v * (top(x) - CARRIER.hem));
      },
      lift: CARRIER.lift,
      sink: ([x, y, z]) => INTO + Math.abs(z - side.raw(x, y)),
      colour: binding,
      wall: TRIM,
    },
    ahead(sign),
  );
  const high = (x: number): number => PANEL.top - 0.8 * Math.max(0, Math.abs(x) - PANEL.corner);
  w.board(
    {
      s: even(12),
      t: even(8),
      at: (u, v) => {
        const x = (2 * u - 1) * PANEL.half;
        return on(x, PANEL.hem + v * (high(x) - PANEL.hem));
      },
      lift: PANEL.lift,
      sink: () => -CARRIER.lift + 0.002,
      colour: () => BASE,
      wall: TRIM,
      on: true,
    },
    ahead(sign),
  );
  const seams = WEBBING.stitches.flatMap((x) => [x - 0.0012, x + 0.0012]);
  const across = [-WEBBING.half, ...seams, WEBBING.half].map((x) => x / (2 * WEBBING.half) + 0.5);
  for (const y of WEBBING.rows)
    w.board(
      {
        s: across,
        t: even(1),
        at: (u, v) => on((2 * u - 1) * WEBBING.half, y + (v - 0.5) * WEBBING.tall),
        lift: WEBBING.lift,
        sink: () => -PANEL.lift + 0.001,
        colour: (i) => (i % 2 === 1 ? STITCH : WEB),
        wall: STITCH,
        on: true,
      },
      ahead(sign),
    );
};

const TURNS = 37;
/** Distances in a table by rows (`k`) and angles, 0 to `turn`. */
const spin = (table: Grid, k: number, angle: number, turn: number): number => {
  const [r, a] = [clamp(k, 0, table.length - 1.001), clamp((angle / turn) * (TURNS - 1), 0, TURNS - 1.001)];
  const [i, j] = [Math.floor(r), Math.floor(a)];
  const row = (q: readonly number[]): number => q[j]! + (q[j + 1]! - q[j]!) * (a - j);
  return row(table[i]!) + (row(table[i + 1]!) - row(table[i]!)) * (r - i);
};

/** The straps over the shoulders. */
const straps = (w: Writer, cloth: PlateCloth, front: Side, back: Side): void => {
  const LEVEL = 1.16;
  const [from, step, n] = [0.04, 0.008, 12];
  const middle = (front.over(0.075, LEVEL) + back.over(0.075, LEVEL)) / 2;
  for (const sign of [1, -1]) {
    const across = cutsAt(cloth, 0, sign > 0 ? from : -from - (n - 1) * step, step, n);
    const table = evened(widened(
      (sign > 0 ? across : across.reverse()).map((row, k) => {
        const x = sign * (from + k * step);
        const points: [number, number][] = row.flatMap((c) => c.flatMap(({ p }) => (p[1] > LEVEL && p[1] < 1.32 ? [[p[2], p[1]] as [number, number]] : [])));
        for (const y of [LEVEL - 0.04, LEVEL, 1.2, 1.24]) for (const f of [front, back]) points.push([f.over(x, y), y]);
        return hullRound(points, middle, LEVEL, Math.PI, TURNS);
      }),
    ));
    const reach = (x: number, a: number): number => spin(table, (x - from) / step, a, Math.PI);
    const start = (a0: number, dir: number): number => {
      let a = a0;
      while (LEVEL + reach(STRAP.ends, a) * Math.sin(a) < STRAP.from) a += dir * 0.01;
      return a;
    };
    const [a0, a1] = [start(0, 1), start(Math.PI, -1)];
    w.board(
      {
        s: [0, 0.14, 0.5, 0.86, 1],
        t: even(16),
        at: (u, v) => {
          const x = STRAP.ends + (STRAP.top - STRAP.ends) * Math.sin(Math.PI * v) ** 0.6 + (2 * u - 1) * STRAP.half;
          const a = a0 + (a1 - a0) * v;
          const r = reach(x, a);
          return [sign * x, LEVEL + r * Math.sin(a), middle + r * Math.cos(a)];
        },
        lift: STRAP.lift,
        sink: () => INTO,
        colour: (i) => (i === 0 || i === 3 ? TRIM : BASE),
        wall: TRIM,
        upright: true,
      },
      ([, y, z]) => [0, y - LEVEL, z - middle],
    );
  }
};

/** The bands round the sides, from under the front to under the back, and their buckles. */
const bands = (w: Writer, cuts: readonly (readonly [Cut, Cut][])[], front: Side, back: Side): void => {
  const y0 = BAND.low;
  const middle = (front.over(0, y0) + back.over(0, y0)) / 2;
  const rows = 5;
  const tall = BAND.high - BAND.low;
  for (const sign of [1, -1]) {
    const table = evened(
      Array.from({ length: rows }, (_, k) => {
        const row = cuts[Math.round((y0 + (k / (rows - 1)) * tall - LOW) / STEP)]!;
        const points = row.flatMap((c) => c.flatMap(({ p }) => (Math.abs(p[0]) < 0.2 ? [[p[2], sign * p[0]] as [number, number]] : [])));
        return hullRound(points, middle, 0, Math.PI, TURNS);
      }),
    );
    const start = (a0: number, dir: number): number => {
      let a = a0;
      while (spin(table, 2, a, Math.PI) * Math.sin(a) < BAND.from) a += dir * 0.01;
      return a;
    };
    const [a0, a1] = [start(0, 1), start(Math.PI, -1)];
    const at = (low: number, high: number, from: number, to: number) => (u: number, v: number): Point => {
      const y = low + v * (high - low);
      const a = a0 + (a1 - a0) * (from + u * (to - from));
      const r = spin(table, ((y - y0) / tall) * (rows - 1), a, Math.PI);
      return [sign * r * Math.sin(a), y, middle + r * Math.cos(a)];
    };
    const out = ([x, , z]: Point): Point => [x, 0, z - middle];
    w.board({ s: even(12), t: [0, 0.11, 0.5, 0.89, 1], at: at(BAND.low, BAND.high, 0, 1), lift: BAND.lift, sink: () => INTO, colour: (_, j) => (j === 0 || j === 3 ? TRIM : BASE), wall: TRIM }, out);
    w.board({ s: even(3), t: even(1), at: at(BAND.low + 0.018, BAND.high - 0.018, BUCKLE.from, BUCKLE.to), lift: BUCKLE.lift, sink: () => -BAND.lift + 0.001, colour: () => WEB, wall: STITCH, on: true }, out);
  }
};

/** The vest over a figure's top, or null when there is no cloth where it lies. */
export const plateOver = (cloth: PlateCloth): PlateShape | null => {
  const cuts = cutsAt(cloth, 1, LOW, STEP, ROWS);
  if (cuts.slice(4, 28).some((row) => row.length === 0)) return null;
  const [front, back] = [sideOf(cuts, 1), sideOf(cuts, -1)];
  const w = new Writer(mixOf(cuts, cloth.bones));
  bands(w, cuts, front, back);
  boards(w, front, 1);
  boards(w, back, -1);
  straps(w, cloth, front, back);
  return w.out;
};
