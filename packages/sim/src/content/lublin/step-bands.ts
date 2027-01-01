import { type GroundPoint, type TerrainGrid, breakCells, pointInRingEvenOdd, terrainHeightAt } from "@seki/core";
import { type RunGround, STEEPEST, runHeight } from "./step-landings";

/**
 * The ground under the map's flights of steps, level across each (G-2278). A flight's treads are
 * level from side to side at the height of the ground on its axis, and the import's ground falls
 * across the hillside: at the uphill side it lay over the treads (up to half of a flight, 1.5 m
 * deep), at the downhill side the treads stood 1.6 m over it. Under a flight the ground takes the
 * height it has on the axis there, as `CASTLE_RAMPS` under the castle's: up and down the flight it is
 * the map's. A cut and fill in one, where a retaining wall by the uphill side would mend that side alone.
 * Pattern: a road's corridor graded across its axis (cross slope 0), the bank kept in the first metre off it.
 */
export interface StepBand {
  /** The run of the way it is on, end to end. */
  readonly a: GroundPoint;
  readonly b: GroundPoint;
  /** The ground on the run's axis every `(length + 2 PAST) / (ys.length - 1)` m, from `PAST` before `a` to `PAST` past `b`. */
  readonly ys: readonly number[];
  /** The pieces of ground its steps are drawn on. */
  readonly rings: readonly (readonly GroundPoint[])[];
  /** Whether at `a` and at `b` the way's steps end and a path or a street goes off round their corner (`fill`). */
  readonly open?: readonly [boolean, boolean];
}

/** The cell of the ground under the flights (m): a point moved changes the ground up to a cell's diagonal off, so with `SIDE` nothing past 1 m of a flight. */
export const BAND_CELL = 0.3125;
/** How far off a flight the ground is as level across as under it (m): the cells its edge crosses take their corners from there. */
const FLAT = 0.2;
/** From where off a flight's side the ground is the map's (m). */
const SIDE = 0.55;
/** From where past a flight's end it is (m): farther than off its side, for whoever comes up to it across a slope keeps walking (`MAX_WALK_SLOPE`). */
const END = 1;
/** How steeply the ground under a flight falls to a lower one beside it, of another way (rise over run): with the flight's own grade, less than a walker climbs (`MAX_WALK_SLOPE`). */
const FALL = 0.5;
/** How far from a flight the ground under another may fall to it (m): over 1.2 m, the most two flights of 3 m differ by across a bend. */
const MEET = 2.5;
/** Two runs whose ends lie this near meet at a bend of their way (m): the tables round to 0.1 m. */
const JOINT = 0.15;
/** The most the ground is raised over the map's at an open end of a flight (m): the path along the foot of one fell off a ledge of 0.6 m at its lower side. */
export const FILL = 0.05;
/** How far past its ends a run's ground is known (m). */
export const PAST = 1.5;
/** The most between two heights of a run's ground (m): the finest grid the importer or `terrain.ts` lays under steps has 1.25 m. */
const STATION = 0.625;
/** A run whose ground lies nowhere farther than this off its axis's, across it, is left as it is (m). */
export const LEVEL = 0.005;

const lengthOf = (a: GroundPoint, b: GroundPoint): number => Math.hypot(b.x - a.x, b.z - a.z);

/**
 * The heights `ys` at `at(i)` along a run eased where they climb between its landings' ends more steeply than `STEEPEST`, as the
 * map's ground does over a terrace's edge: there a walker stopped halfway up. A run steeper than that from end to end climbs evenly.
 */
const soften = (ys: (number | null)[], at: (i: number) => number, [t0, y0]: readonly [number, number | null], [t1, y1]: readonly [number, number | null]): void => {
  if (y0 === null || y1 === null) return;
  const most = Math.max(STEEPEST, Math.abs(y1 - y0) / (t1 - t0));
  const on = ys.flatMap((y, i) => (y !== null && at(i) > t0 && at(i) < t1 ? [{ i, t: at(i), y }] : []));
  // Within reach of both ends at that grade, then no higher than it lets the ground on either side be.
  const held = on.map(({ t, y }) => Math.min(y0 + most * (t - t0), y1 + most * (t1 - t), Math.max(y0 - most * (t - t0), y1 - most * (t1 - t), y)));
  for (const p of on) ys[p.i] = Math.min(...on.map((q, k) => held[k]! + most * Math.abs(p.t - q.t)));
};

/**
 * The ground `height` on the run's axis at a band's stations, to the millimetre; past the map's edge (null) as high as at
 * the last one on it. With `ground` it is level by the way's bends (`bendGround`), past them too, and climbs between them
 * as the map's does, or evenly where a bend's height is not the map's.
 */
export const stationsOf = (a: GroundPoint, b: GroundPoint, height: (x: number, z: number) => number | null, ground?: RunGround): number[] => {
  const len = lengthOf(a, b);
  const n = Math.ceil((len + 2 * PAST) / STATION);
  const on = (t: number) => height(a.x + ((b.x - a.x) * t) / len, a.z + ((b.z - a.z) * t) / len);
  const read = Array.from({ length: n + 1 }, (_, i) => {
    const t = -PAST + (i * (len + 2 * PAST)) / n;
    return ground ? runHeight(ground, len, on, t) : on(t);
  });
  const [from, to] = ground ? [ground.level[0], len - ground.level[1]] : [0, len];
  if (to - from > 1e-6) soften(read, (i) => -PAST + (i * (len + 2 * PAST)) / n, [from, ground ? ground.ends[0] : on(0)], [to, ground ? ground.ends[1] : on(len)]);
  const known = read.flatMap((y, i) => (y === null ? [] : [i]));
  const [first, last] = [known[0] ?? 0, known[known.length - 1] ?? 0];
  return read.map((_, i) => Math.round((read[Math.max(first, Math.min(last, i))] ?? 0) * 1000) / 1000);
};

/** The ground's height on a band's axis `t` m along its run. */
const onAxis = (s: StepBand, len: number, t: number): number => {
  const n = s.ys.length - 1;
  const at = Math.max(0, Math.min(n, ((t + PAST) * n) / (len + 2 * PAST)));
  const i = Math.min(n - 1, Math.floor(at));
  return s.ys[i]! + (s.ys[i + 1]! - s.ys[i]!) * (at - i);
};

/** The most the ground is raised over the map's `t` m along a run `len` long: `FILL` at an open end of it, more by `FALL` a metre in from there. */
const fill = ({ open }: StepBand, len: number, t: number): number =>
  FILL + FALL * Math.min(open?.[0] ? Math.max(0, t) : Infinity, open?.[1] ? Math.max(0, len - t) : Infinity);

/** Distance from (x, z) to a ring, 0 in it. */
const offRing = (ring: readonly GroundPoint[], x: number, z: number): number => {
  if (pointInRingEvenOdd(x, z, ring)) return 0;
  let d = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [a, b] = [ring[i]!, ring[(i + 1) % ring.length]!];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return d;
};

/** A band with what each point asks of it: its length, how far across its rings lie and the runs that meet it at a bend, with how far along it that is. */
interface Laid {
  readonly s: StepBand;
  readonly len: number;
  readonly half: number;
}
const LAID = new WeakMap<StepBand, Laid>();
const laidOf = (s: StepBand): Laid => {
  let l = LAID.get(s);
  if (!l) {
    const len = lengthOf(s.a, s.b);
    l = { s, len, half: Math.max(...s.rings.flat().map((p) => Math.abs((p.z - s.a.z) * (s.b.x - s.a.x) - (p.x - s.a.x) * (s.b.z - s.a.z)) / len)) };
    LAID.set(s, l);
  }
  return l;
};
const alongOf = ({ s, len }: Laid, x: number, z: number): number => ((x - s.a.x) * (s.b.x - s.a.x) + (z - s.a.z) * (s.b.z - s.a.z)) / len;

/** At which end of `p` and of `q` they meet at a bend (0 at `a`, 1 at `b`), or null: two flights of one way. */
const bendOf = (p: StepBand, q: StepBand): readonly [number, number] | null => {
  for (const [i, e] of [p.a, p.b].entries()) for (const [k, f] of [q.a, q.b].entries()) if (lengthOf(e, f) < JOINT) return [i, k];
  return null;
};

/**
 * How much higher or lower than their bend the flight `q` makes the ground at (x, z) under the flight `p` it meets there: by
 * the inner side of a bend both climb from it, and one's landing cut across the other's climb was a ledge of 0.5 m where a run
 * is too short to climb after a whole landing (`STEEPEST`). Each flight's climb counts from the bend on its own side, so the
 * ground goes on from one to the other with no step whichever way it is walked.
 */
const besideBend = (p: Laid, q: Laid, x: number, z: number): number => {
  const at = bendOf(p.s, q.s);
  if (!at) return 0;
  const t = alongOf(q, x, z);
  const [from, to] = at[1] === 0 ? [0, Math.max(0, Math.min(q.len, t))] : [q.len, Math.max(0, Math.min(q.len, t))];
  // Round a bend sharper than a right angle the next flight comes back along this one: only on it.
  const off = Math.abs((z - q.s.a.z) * (q.s.b.x - q.s.a.x) - (x - q.s.a.x) * (q.s.b.z - q.s.a.z)) / q.len;
  const [px, pz, qx, qz] = [p.s.b.x - p.s.a.x, p.s.b.z - p.s.a.z, q.s.b.x - q.s.a.x, q.s.b.z - q.s.a.z];
  const back = (px * qx + pz * qz) * (at[0] === at[1] ? -1 : 1) < 0;
  return back && off > q.half ? 0 : onAxis(q.s, q.len, to) - onAxis(q.s, q.len, from);
};

const REACHES = new WeakMap<StepBand, ReturnType<typeof bandReach>>();
/** Does (x, z) lie in the box of the ground the band may move? Past it no ring is asked how far off it is (G-2324). */
const inReach = (s: StepBand, x: number, z: number): boolean => {
  let b = REACHES.get(s);
  if (!b) REACHES.set(s, (b = bandReach(s)));
  return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
};

/**
 * Height at (x, z) with the bands laid, from the height `h` there. Where two flights of different ways
 * lie by each other the lower ground of the two, so no tread of either lies under it, and the higher one's falls to it
 * as a slope (`FALL`): a step between them stopped whoever walked by the side of the flight. Two that meet at a bend
 * share the ground by it (`besideBend`).
 */
export const bandHeight = (x: number, z: number, h: number, bands: readonly StepBand[]): number => {
  const near = bands.flatMap((s) => {
    if (!inReach(s, x, z)) return [];
    const d = Math.min(...s.rings.map((r) => offRing(r, x, z)));
    if (d >= MEET) return [];
    const l = laidOf(s);
    return [{ l, d, t: alongOf(l, x, z) }];
  });
  let [under, on] = [Infinity, false];
  let [most, sum, sumY] = [0, 0, 0];
  for (const { l, d, t } of near) {
    const { s, len } = l;
    // Past a bend its ground is the bend's, and what the next flight makes of it.
    const ends = bands.flatMap((q) => (q === s ? [] : [bendOf(s, q)?.[0]]));
    const held = Math.max(ends.includes(0) ? 0 : -Infinity, Math.min(ends.includes(1) ? len : Infinity, t));
    const y = Math.min(onAxis(s, len, held), h + fill(s, len, t)) + bands.reduce((more, q) => (q === s ? more : more + besideBend(l, laidOf(q), x, z)), 0);
    if (d <= FLAT) on = true;
    // Beside a flight, not past its ends: there the way's next one is, on the same ground (`besideBend`).
    if (d <= FLAT || (t >= 0 && t <= len && !near.some((q) => q.d <= FLAT && q.l !== l && bendOf(s, q.l.s)))) under = Math.min(under, y + FALL * Math.max(0, d - FLAT));
    if (d <= FLAT || d >= END) continue;
    // Past an end the bank is `END` long, off a side `SIDE`, round a corner from the one to the other.
    const past = Math.min(1, Math.max(0, -t, t - len) / d);
    const reach = SIDE + (END - SIDE) * past * past;
    const w = Math.max(0, (reach - d) / (reach - FLAT));
    most = Math.max(most, w);
    sum += w;
    sumY += w * y;
  }
  if (on) return under;
  return most > 0 ? h + (sumY / sum - h) * most : h;
};

/** The farthest the ground `height` lies off a run's axis's, across it, over its rings, from the axis to their edges (m). */
export const crossFall = (s: Omit<StepBand, "ys">, height: (x: number, z: number) => number | null): number => {
  const len = lengthOf(s.a, s.b);
  const [ux, uz] = [(s.b.x - s.a.x) / len, (s.b.z - s.a.z) / len];
  let most = 0;
  for (const ring of s.rings)
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length]!;
      const n = Math.max(1, Math.ceil(lengthOf(p, q) / 0.25));
      for (let k = 0; k < n; k++) {
        const [x, z] = [p.x + ((q.x - p.x) * k) / n, p.z + ((q.z - p.z) * k) / n];
        const t = (x - s.a.x) * ux + (z - s.a.z) * uz;
        const [ax, az] = [s.a.x + ux * t, s.a.z + uz * t];
        const axis = height(ax, az);
        // The ground bends at its cells: halfway to the edge it may lie higher than at it.
        for (const f of [0.25, 0.5, 0.75, 1]) {
          const y = height(ax + (x - ax) * f, az + (z - az) * f);
          if (y !== null && axis !== null) most = Math.max(most, Math.abs(y - axis));
        }
      }
    });
  return most;
};

/** The box of the ground a band may move, under another's flight too. */
export const bandReach = (s: Pick<StepBand, "rings">): { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number } => {
  const [xs, zs] = [s.rings.flatMap((r) => r.map((p) => p.x)), s.rings.flatMap((r) => r.map((p) => p.z))];
  return { minX: Math.min(...xs) - MEET, maxX: Math.max(...xs) + MEET, minZ: Math.min(...zs) - MEET, maxZ: Math.max(...zs) + MEET };
};

/**
 * The grid `g` with finer heights (`BAND_CELL`) in the cells the bands move, and in those with finer heights already
 * (the castle's stairs', their surface kept). A cell a breakline crosses stays: it has the wall's step.
 */
export const levelBands = (g: TerrainGrid, bands: readonly StepBand[]): TerrainGrid => {
  if (bands.length === 0) return g;
  const parts = Math.round(g.cell / BAND_CELL);
  const side = g.cell / parts;
  const broken = g.breaks ? breakCells(g) : undefined;
  const boxed = bands.map((s) => ({ s, box: bandReach(s) }));
  const cells = new Map<number, readonly number[]>();
  for (let r = 0; r + 1 < g.rows; r++) {
    for (let c = 0; c + 1 < g.cols; c++) {
      const key = r * (g.cols - 1) + c;
      const [x0, z0] = [g.originX + c * g.cell, g.originZ + r * g.cell];
      const near = broken?.has(key) ? [] : boxed.flatMap(({ s, box }) => (box.minX <= x0 + g.cell && box.maxX >= x0 && box.minZ <= z0 + g.cell && box.maxZ >= z0 ? [s] : []));
      let moved = g.fine?.cells.has(key) ?? false;
      if (near.length === 0 && !moved) continue;
      const own: number[] = [];
      for (let j = 0; j <= parts; j++)
        for (let i = 0; i <= parts; i++) {
          const [x, z] = [x0 + i * side, z0 + j * side];
          const h = terrainHeightAt(g, x, z);
          const y = bandHeight(x, z, h, near);
          moved ||= y !== h;
          own.push(y);
        }
      if (moved) cells.set(key, own);
    }
  }
  return cells.size > 0 ? { ...g, fine: { parts, cells } } : g;
};
