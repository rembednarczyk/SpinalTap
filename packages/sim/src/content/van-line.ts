import type { Pt } from "./lublin/road-chains";

/*
 * The line a delivery van drives down a pedestrian street (G-2224). The street's axis is OSM's, and planters, benches and
 * figures stand on it: the van gives way to them, not they to it. Its line leaves the axis as far as its body needs, bends no
 * tighter than a van steers, and comes back. Laid once, by the import, and driven as any lane's points are.
 *
 * Pattern: path planning in the lane's own frame, a coarse choice of sides by dynamic programming and then a smooth line in
 * the corridor it leaves by quadratic programming (Werling et al. 2010; Fan et al. 2018, "Baidu Apollo EM Motion Planner");
 * the quadratic program solved by operator splitting (Stellato et al. 2020, "OSQP"). No randomness, plain arithmetic.
 */

/** Something the van keeps off: a convex outline on the map (a wall may be one side of it, two points). */
export type Outline = readonly Pt[];

/** The van's body as it keeps clear: half its width and half its length, its room round it in both (m). */
export interface VanBody {
  readonly w: number;
  readonly l: number;
}

/** The tightest the middle of the van goes round (m): a 3.5 t van's turning circle, 12 to 13 m between kerbs. */
export const VAN_RADIUS = 6;
/** The fastest its wheels are turned: how much more it bends a metre on (1/m²), lock to lock in some 7 m, 2 s at the vans' pace. */
export const VAN_STEER = 0.05;
/** The line's points lie this far apart (m), as a turn's at a junction. */
const STEP = 0.5;
/** The sides are chosen at every other point: at offsets `SIDE` apart, `SIDE` more aside a metre at most from one to the next. */
const SIDE = 0.1;
/** The furthest off the axis, in steps of `SIDE`: past half the widest deptak's carriageway is no way of a van. */
const MOST = 40;
/** The most aside a metre, in steps of `SIDE`: about 31 degrees off the axis. */
const STEEP = 6;
/** The axis's corners are rounded over about this much either side (m): a right angle to `VAN_RADIUS`. */
const ROUND = 6;

interface Frame {
  readonly x: Float64Array;
  readonly z: Float64Array;
  /** The way along, a unit. */
  readonly tx: Float64Array;
  readonly tz: Float64Array;
  /** How much it bends to the right (1/m). */
  readonly k: Float64Array;
}

/** The point at arc length `s` of a polyline, run on straight past its ends. */
const runOn = (pts: readonly Pt[], s: number): Pt => {
  let left = s;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 1e-9) continue;
    if (left <= len || i === pts.length - 1) return [a[0] + ((b[0] - a[0]) * left) / len, a[1] + ((b[1] - a[1]) * left) / len];
    left -= len;
  }
  return pts[0]!;
};

const lengthOf = (pts: readonly Pt[]): number => pts.reduce((l, p, i) => (i === 0 ? 0 : l + Math.hypot(p[0] - pts[i - 1]![0], p[1] - pts[i - 1]![1])), 0);

/** The ways along a row of points and how they bend, by the points either side. */
const frameOf = (x: Float64Array, z: Float64Array): Frame => {
  const n = x.length;
  const [tx, tz, k] = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) {
    const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
    const [dx, dz] = [x[b]! - x[a]!, z[b]! - z[a]!];
    const len = Math.hypot(dx, dz) || 1;
    [tx[i], tz[i]] = [dx / len, dz / len];
  }
  for (let i = 1; i + 1 < n; i++) {
    const [ax, az, bx, bz] = [x[i]! - x[i - 1]!, z[i]! - z[i - 1]!, x[i + 1]! - x[i]!, z[i + 1]! - z[i]!];
    const [la, lb] = [Math.hypot(ax, az), Math.hypot(bx, bz)];
    // Menger's curvature of three points: the circle through them.
    k[i] = (2 * (az * bx - ax * bz)) / (la * lb * Math.hypot(ax + bx, az + bz));
  }
  if (n > 2) [k[0], k[n - 1]] = [k[1]!, k[n - 2]!];
  return { x, z, tx, tz, k };
};

/** The points of a polyline laid `STEP` apart, evenly to its end. */
const evenly = (pts: readonly Pt[]): Pt[] => {
  const len = lengthOf(pts);
  const n = Math.max(2, Math.round(len / STEP));
  return Array.from({ length: n + 1 }, (_, i) => runOn(pts, (len * i) / n));
};

/** The axis with its corners rounded: the mean of the points round each, weighted as a bell, laid evenly again (a corner draws them together). */
const rounded = (axis: readonly Pt[]): Frame => {
  const len = lengthOf(axis);
  const reach = 3 * ROUND;
  const mean = evenly(axis).map((_, i, all): Pt => {
    const s = (len * i) / (all.length - 1);
    let [x, z, w] = [0, 0, 0];
    for (let d = -reach; d <= reach; d += STEP) {
      const [px, pz] = runOn(axis, s + d);
      const own = Math.exp(-(d * d) / (2 * ROUND * ROUND));
      [x, z, w] = [x + own * px, z + own * pz, w + own];
    }
    return [x / w, z / w];
  });
  const pts = evenly(mean);
  return frameOf(Float64Array.from(pts, (p) => p[0]), Float64Array.from(pts, (p) => p[1]));
};

/**
 * How far aside of (x, z), along (nx, nz), the van heading (tx, tz) meets an outline: from the first to the second (m), or
 * null if at no offset. Two convex bodies meet where no axis of either parts them (the separating axis theorem), and along
 * each the offsets at which it does not are a range: the range of them all.
 */
export const meets = (o: Outline, x: number, z: number, tx: number, tz: number, nx: number, nz: number, van: VanBody): readonly [number, number] | null => {
  let [from, to] = [-Infinity, Infinity];
  const axis = (ax: number, az: number): boolean => {
    let [lo, hi] = [Infinity, -Infinity];
    for (const p of o) {
      const q = (p[0] - x) * ax + (p[1] - z) * az;
      if (q < lo) lo = q;
      if (q > hi) hi = q;
    }
    const r = van.l * Math.abs(tx * ax + tz * az) + van.w * Math.abs(tz * ax - tx * az);
    [lo, hi] = [lo - r, hi + r];
    const by = nx * ax + nz * az;
    if (Math.abs(by) < 1e-9) return lo < 0 && hi > 0;
    const [a, b] = by > 0 ? [lo / by, hi / by] : [hi / by, lo / by];
    [from, to] = [Math.max(from, a), Math.min(to, b)];
    return from < to;
  };
  if (!axis(tx, tz) || !axis(tz, -tx)) return null;
  for (let i = 0; i < o.length; i++) {
    const [a, b] = [o[i]!, o[(i + 1) % o.length]!];
    const [ex, ez] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(ex, ez);
    if (len > 1e-9 && !axis(ez / len, -ex / len)) return null;
  }
  return [from, to];
};

type Near = (x: number, z: number) => readonly Outline[];

const WIDTH = 2 * MOST + 1;
const WAYS = 2 * STEEP + 1;

/** A stretch of the axis the van gets through: its first and last coarse station, and its offset at each (steps of `SIDE`). */
interface Way {
  readonly from: number;
  readonly offs: readonly number[];
}

/**
 * The sides the van goes by the outlines on, station by station: the cheapest way through (near the axis, few turns of the
 * wheel), by dynamic programming over its offset and its slant. Where nothing leads on the way ends, the van straight along
 * the street, and the next starts so at the first station with room again.
 */
const sides = (f: Frame, near: Near, van: VanBody): Way[] => {
  const n = Math.floor((f.x.length - 1) / 2) + 1;
  const states = WIDTH * WAYS;
  const out: Way[] = [];
  let costs: Float64Array[] = [];
  let back: Int8Array[] = [];
  let from = 0;
  const close = (blocked: boolean): void => {
    const cheapest = (cost: Float64Array): number => cost.reduce((b, c, i) => ((!blocked || i % WAYS === STEEP) && c < (cost[b] ?? Infinity) ? i : b), -1);
    let last = costs.length - 1;
    while (last >= 0 && cheapest(costs[last]!) < 0) last--;
    if (last >= 0) {
      let at = cheapest(costs[last]!);
      const offs: number[] = [];
      for (let k = last; k >= 0; k--) {
        const [d, w] = [Math.floor(at / WAYS), at % WAYS];
        offs.unshift(d - MOST);
        // Come here on slant `w` from the station before, where it was slanted `w - turn`.
        at = (d - (w - STEEP)) * WAYS + (w - back[k]![at]!);
      }
      out.push({ from, offs });
    }
    [costs, back] = [[], []];
  };
  for (let i = 0; i < n; i++) {
    const j = 2 * i;
    const [x, z, tx, tz] = [f.x[j]!, f.z[j]!, f.tx[j]!, f.tz[j]!];
    const free = new Uint8Array(states).fill(1);
    const outlines = near(x, z);
    for (let w = 0; w < WAYS; w++) {
      const slant = (w - STEEP) * SIDE;
      const len = Math.hypot(1, slant);
      // The right of the way (tx, tz) is (tz, -tx).
      const [hx, hz] = [(tx + tz * slant) / len, (tz - tx * slant) / len];
      for (const o of outlines) {
        const m = meets(o, x, z, hx, hz, tz, -tx, van);
        if (!m) continue;
        for (let d = Math.max(0, Math.ceil(m[0] / SIDE) + MOST); d < WIDTH && (d - MOST) * SIDE <= m[1]; d++) free[d * WAYS + w] = 0;
      }
    }
    const step = (start: boolean): { next: Float64Array; turned: Int8Array; any: boolean } => {
      const next = new Float64Array(states).fill(Infinity);
      const turned = new Int8Array(states);
      let any = false;
      for (let d = 0; d < WIDTH; d++)
        for (let w = 0; w < WAYS; w++) {
          const q = d * WAYS + w;
          if (!free[q]) continue;
          const own = 0.02 * ((d - MOST) * SIDE) ** 2 + 0.2 * ((w - STEEP) * SIDE) ** 2;
          const was = d - (w - STEEP);
          let best = start && (i === 0 || w === STEEP) ? own : Infinity;
          for (let t = -1; !start && t <= 1; t++) {
            const [ww, k] = [w - t, f.k[j]! + t * SIDE];
            if (ww < 0 || ww >= WAYS || was < 0 || was >= WIDTH || Math.abs(k) > 1 / VAN_RADIUS) continue;
            const c = costs.at(-1)![was * WAYS + ww]! + own + 3 * (t * SIDE) ** 2;
            if (c < best) [best, turned[q]] = [c, t];
          }
          next[q] = best;
          any ||= best < Infinity;
        }
      return { next, turned, any };
    };
    let s = step(back.length === 0);
    if (!s.any && back.length > 0) {
      close(true);
      s = step(true);
    }
    if (!s.any) continue;
    if (back.length === 0) from = i;
    back.push(s.turned);
    costs.push(s.next);
  }
  close(false);
  return out;
};

/** What the smooth line weighs (per m): how far off the axis it lies, how much it bends, how fast it turns the wheel. */
const [OFF, BEND, WHEEL] = [1, 300, 10000];
/** The splitting's step for the corridor and for the bend, its passes at most, and how near it comes (m). */
const [RHO_OFF, RHO_BEND, RHO_WHEEL, PASSES, NEAR] = [300, 30000, 100000, 1500, 0.0005];

/** Solves the symmetric banded system `m` (its four diagonals, the main one first), factored in place once: Cholesky's LDL. */
const banded = (m: readonly Float64Array[]): ((b: Float64Array) => void) => {
  const n = m[0]!.length;
  const w = m.length - 1;
  const [d, l] = [new Float64Array(n), m.slice(1).map((v) => Float64Array.from(v))];
  for (let i = 0; i < n; i++) {
    let sum = m[0]![i]!;
    for (let k = 1; k <= Math.min(w, i); k++) sum -= l[k - 1]![i - k]! ** 2 * d[i - k]!;
    d[i] = sum;
    for (let r = 1; r <= w && i + r < n; r++) {
      let v = m[r]![i]!;
      for (let k = 1; k + r <= w && k <= i; k++) v -= l[k + r - 1]![i - k]! * l[k - 1]![i - k]! * d[i - k]!;
      l[r - 1]![i] = v / sum;
    }
  }
  const [l1, l2, l3] = l as [Float64Array, Float64Array, Float64Array];
  // Written out for its three diagonals: it runs some thousand times a line. `b` holds three noughts past its end.
  return (b) => {
    for (let i = 1; i < Math.min(3, n); i++) for (let k = 1; k <= i; k++) b[i] = b[i]! - l[k - 1]![i - k]! * b[i - k]!;
    for (let i = 3; i < n; i++) b[i] = b[i]! - l1[i - 1]! * b[i - 1]! - l2[i - 2]! * b[i - 2]! - l3[i - 3]! * b[i - 3]!;
    for (let i = n - 1; i >= 0; i--) b[i] = b[i]! / d[i]! - l1[i]! * b[i + 1]! - l2[i]! * b[i + 2]! - l3[i]! * b[i + 3]!;
  };
};

/** One side of the corridor at each point: the offset the van may go to as it heads, and how that moves with its slant (m a unit of slant). */
interface Bank {
  readonly at: Float64Array;
  readonly lean: Float64Array;
}

/** A row of the program: the points it reads from `at` on, weighed. */
interface Row {
  readonly at: number;
  readonly of: readonly number[];
}
const read = (r: Row, v: Float64Array): number => r.of.reduce((sum, a, p) => sum + a * v[r.at + p]!, 0);

/** An offset less `lean` of the slant there: what a side of the corridor bounds. */
const banked = (n: number, i: number, lean: number): Row => {
  const [a, b] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
  const g = lean / ((b - a) * STEP);
  return { at: a, of: Array.from({ length: b - a + 1 }, (_, p) => (a + p === i ? 1 : 0) + (p === 0 ? g : 0) - (a + p === b ? g : 0)) };
};

/** The smoothest offsets between the banks, the line bending no more than `most` with the bend `k` it has of the axis. */
const smoothest = (d: Float64Array, lo: Bank, hi: Bank, k: Float64Array, most: number, steer: number): void => {
  const n = d.length;
  const [h2, h3] = [STEP ** 2, STEP ** 3];
  const m = [0, 1, 2, 3].map(() => new Float64Array(n));
  const g = new Float64Array(n);
  const add = ({ at, of }: Row, weight: number, rest: number): void =>
    of.forEach((a, p) => {
      g[at + p] = g[at + p]! - weight * a * rest;
      for (let q = p; q < of.length; q++) m[q - p]![at + p] = m[q - p]![at + p]! + weight * a * of[q]!;
    });
  // Each a row held between two numbers, `size` its weight as metres off.
  const bounds: { readonly row: Row; readonly rho: number; readonly size: number; readonly lo: number; readonly hi: number; readonly z: number }[] = [];
  const bound = (row: Row, rho: number, size: number, from: number, to: number): void => {
    add(row, rho, 0);
    bounds.push({ row, rho, size, lo: from, hi: to, z: read(row, d) });
  };
  for (let i = 0; i < n; i++) {
    add({ at: i, of: [1] }, OFF, 0);
    if (lo.at[i]! > -Infinity) bound(banked(n, i, lo.lean[i]!), RHO_OFF, 1, lo.at[i]!, Infinity);
    if (hi.at[i]! < Infinity) bound(banked(n, i, hi.lean[i]!), RHO_OFF, 1, -Infinity, hi.at[i]!);
  }
  const bend = [1 / h2, -2 / h2, 1 / h2];
  for (let i = 0; i + 2 < n; i++) {
    add({ at: i, of: bend }, BEND, k[i + 1]!);
    bound({ at: i, of: bend }, RHO_BEND, h2, -most - k[i + 1]!, most - k[i + 1]!);
  }
  const wheel = [-1 / h3, 3 / h3, -3 / h3, 1 / h3];
  for (let i = 0; i + 3 < n; i++) {
    const own = (k[i + 2]! - k[i + 1]!) / STEP;
    add({ at: i, of: wheel }, WHEEL, own);
    bound({ at: i, of: wheel }, RHO_WHEEL, h3, -steer - own, steer - own);
  }
  const solve = banded(m);
  // Three noughts past its end, so that every row reads and writes four numbers, the short ones by a weight of nought.
  const v = new Float64Array(n + 3);
  // The rows side by side in one array each: the passes are most of the import's work on the lines.
  const count = bounds.length;
  const at = Int32Array.from(bounds, (b) => b.row.at);
  const of = Float64Array.from({ length: count * 4 }, (_, i) => bounds[i >> 2]!.row.of[i & 3] ?? 0);
  const [rho, size, low, high, z] = (["rho", "size", "lo", "hi", "z"] as const).map((key) => Float64Array.from(bounds, (b) => b[key])) as [Float64Array, Float64Array, Float64Array, Float64Array, Float64Array];
  const u = new Float64Array(count);
  const push = of.map((a, i) => rho[i >> 2]! * a);
  for (let pass = 0; pass < PASSES; pass++) {
    v.fill(0);
    v.set(g);
    for (let r = 0; r < count; r++) {
      const [i, a, by] = [at[r]!, 4 * r, z[r]! - u[r]!];
      v[i]! += push[a]! * by;
      v[i + 1]! += push[a + 1]! * by;
      v[i + 2]! += push[a + 2]! * by;
      v[i + 3]! += push[a + 3]! * by;
    }
    solve(v);
    let worst = 0;
    for (let r = 0; r < count; r++) {
      const [i, a] = [at[r]!, 4 * r];
      const q = of[a]! * v[i]! + of[a + 1]! * v[i + 1]! + of[a + 2]! * v[i + 2]! + of[a + 3]! * v[i + 3]!;
      const to = Math.max(low[r]!, Math.min(high[r]!, q + u[r]!));
      worst = Math.max(worst, Math.abs(q - to) * size[r]!, Math.abs(to - z[r]!) * size[r]!);
      u[r] = u[r]! + q - to;
      z[r] = to;
    }
    if (worst < NEAR) break;
  }
  d.set(v.subarray(0, n));
};

/**
 * The room the corridor adds to the van's own (m): for the body's swing between two points of the line, and `SPENT` of it for
 * the line to use up. Where the van does not get by so after `PATIENT` rounds, a third less each round, to the least.
 */
const SPARE = { most: 0.1, least: 0.035 } as const;
const SPENT = 0.01;
const PATIENT = 5;
/** The slant the corridor's lean is read over. */
const TURN = 0.01;
/** The corridor is laid again for the line's own headings up to this many times. */
const ROUNDS = 25;

/** The line is laid straight between points as far as it bends no more than this off that (m). */
const FLAT = 0.0003;
/** A row of numbers with one more halfway between each two, on the curve through them (four-point subdivision). */
const between = (v: Float64Array): Float64Array =>
  Float64Array.from({ length: 2 * v.length - 1 }, (_, j) => {
    const i = j >> 1;
    if (j % 2 === 0) return v[i]!;
    return i === 0 || i + 2 >= v.length ? (v[i]! + v[i + 1]!) / 2 : (9 * (v[i]! + v[i + 1]!) - v[i - 1]! - v[i + 2]!) / 16;
  });

/** The points a line is drawn through: three more between each two of its own, then only those it needs. */
const drawn = (x: Float64Array, z: Float64Array): Pt[] => {
  const to = (v: number): number => Math.round(v * 10000) / 10000;
  const [xs, zs] = [between(between(x)), between(between(z))];
  const all = Array.from(xs, (v, i): Pt => [to(v), to(zs[i]!)]);
  const out: Pt[] = [all[0]!];
  let from = 0;
  for (let i = 1; i < all.length; i++) {
    const [a, b] = [all[from]!, all[i + 1]];
    const len = b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
    const on = b && all.slice(from + 1, i + 1).every((p) => Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) <= FLAT * len);
    if (on) continue;
    out.push(all[i]!);
    from = i;
  }
  return out;
};

/** A line a van drives: from one arc length of its street's axis to another, its points as close as it bends. */
export interface VanStretch {
  readonly from: number;
  readonly to: number;
  readonly points: Pt[];
}

/** The smooth line along a way through, or the coarse station of it the body does not get by so. */
const smoothed = (f: Frame, way: Way, near: Near, van: VanBody): Pt[] | number => {
  const [a, n] = [2 * way.from, 2 * (way.offs.length - 1) + 1];
  const chosen = Float64Array.from({ length: n }, (_, i) => ((way.offs[i >> 1]! + way.offs[(i + 1) >> 1]!) / 2) * SIDE);
  const spare = new Float64Array(n).fill(SPARE.most);
  const k = new Float64Array(n);
  const d = Float64Array.from(chosen);
  const placed = (off: Float64Array): Frame =>
    frameOf(
      off.map((v, i) => f.x[a + i]! + f.tz[a + i]! * v),
      off.map((v, i) => f.z[a + i]! - f.tx[a + i]! * v),
    );
  let line = placed(d);
  let stuck = 0;
  for (let round = 0; round < ROUNDS; round++) {
    const bank = (at: number): Bank => ({ at: new Float64Array(n).fill(at), lean: new Float64Array(n) });
    const [lo, hi] = [bank(-Infinity), bank(Infinity)];
    let clear = round > 0;
    const at = (i: number): void => void ([clear, stuck] = [false, clear ? i >> 1 : stuck]);
    for (let i = 0; i < n; i++) {
      const [x, z, nx, nz] = [f.x[a + i]!, f.z[a + i]!, f.tz[a + i]!, -f.tx[a + i]!];
      const [tx, tz] = [line.tx[i]!, line.tz[i]!];
      const slant = (d[Math.min(n - 1, i + 1)]! - d[Math.max(0, i - 1)]!) / ((Math.min(n - 1, i + 1) - Math.max(0, i - 1)) * STEP);
      // Longer by the way to the next point: a corner its nose or tail swings past comes by between two points.
      const roomy = { w: van.w + spare[i]!, l: van.l + (STEP * spare[i]!) / SPARE.most };
      let hit = false;
      for (const o of near(x, z)) {
        const m = meets(o, x, z, tx, tz, nx, nz, roomy);
        if (!m) continue;
        hit ||= d[i]! > m[0] + SPENT && d[i]! < m[1] - SPENT;
        // The same with the van turned a little to the right: how the side it goes by moves with its slant.
        const turned = meets(o, x, z, tx + nx * TURN, tz + nz * TURN, nx, nz, roomy) ?? m;
        const right = chosen[i]! > (m[0] + m[1]) / 2;
        const [side, end] = right ? [lo, 1] : [hi, 0];
        const lean = (turned[end]! - m[end]!) / TURN;
        const to = m[end]! - lean * slant;
        if (right ? m[1] <= lo.at[i]! + lo.lean[i]! * slant : m[0] >= hi.at[i]! + hi.lean[i]! * slant) continue;
        [side.at[i], side.lean[i]] = [to, lean];
      }
      if (hit) at(i);
      if (hit && round >= PATIENT) spare[i] = Math.max(SPARE.least, (spare[i]! * 2) / 3);
      if (Math.abs(line.k[i]!) > 1 / VAN_RADIUS || Math.abs(line.k[i]! - line.k[Math.max(0, i - 1)]!) > VAN_STEER * STEP) at(i);
      // How the line bends where its offsets add no bend of their own, read off the line as it is.
      if (i > 0 && i + 1 < n) k[i] = line.k[i]! - (d[i - 1]! - 2 * d[i]! + d[i + 1]!) / STEP ** 2;
    }
    if (clear) return drawn(line.x, line.z);
    smoothest(d, lo, hi, k, 0.95 / VAN_RADIUS, 0.8 * VAN_STEER);
    line = placed(d);
  }
  return stuck;
};

/** A way ends this many stations short of a place the body does not get by, and starts as many past it: half the van. */
const SHORT = 3;

/** The smooth lines of a way through: one along all of it, or one before and one past each place the body does not get by. */
const smoothedPieces = (f: Frame, way: Way, near: Near, van: VanBody): VanStretch[] => {
  // Too short for the bend of a line: nowhere to drive.
  if (way.offs.length < 4) return [];
  const line = smoothed(f, way, near, van);
  if (typeof line !== "number") return [{ from: 2 * way.from * STEP, to: 2 * (way.from + way.offs.length - 1) * STEP, points: line }];
  return [
    { from: way.from, offs: way.offs.slice(0, Math.max(0, line - SHORT)) },
    { from: way.from + line + 1 + SHORT, offs: way.offs.slice(line + 1 + SHORT) },
  ].flatMap((part) => smoothedPieces(f, part, near, van));
};

/**
 * The stretches of a street's axis a van drives, clear of the outlines `near` gives round a point with the room its body
 * takes in: the whole of it where it gets through, else the pieces before and past a place too narrow.
 */
export const vanLines = (axis: readonly Pt[], near: Near, van: VanBody): VanStretch[] => {
  const f = rounded(axis);
  return sides(f, near, van).flatMap((way) => smoothedPieces(f, way, near, van));
};
