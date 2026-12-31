p='packages/sim/src/content/lublin/step-bands.ts'
s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r('import { type RunGround, runHeight } from "./step-landings";','import { type RunGround, STEEPEST, runHeight } from "./step-landings";')
r('''/** How steeply the ground under a flight falls to a lower one beside it (rise over run): with the flight's own grade, less than a walker climbs (`MAX_WALK_SLOPE`). */
const FALL = 0.5;''','''/**
 * How steeply the ground under a flight falls to a lower one by it, whichever way it is walked (rise over run): less than a
 * walker climbs (`MAX_WALK_SLOPE`), and over a flight's own grade (`STEEPEST`), so one going up from the other's landing keeps it.
 */
const FALL = 0.6;''')
r('''/** The most the ground is raised over the map's at an open end''','''/** Every how far along its run a flight's ground is told to the flights by it (m). */
const SECTION = 0.25;
/** Two runs whose ends lie this near meet at a bend of their way (m): the tables round to 0.1 m. */
const JOINT = 0.15;
/** The most the ground is raised over the map's at an open end''')
r('''export const FILL = 0.05;
''','''export const FILL = 0.05;
/** How much more it may be raised a metre farther in from there (rise over run). */
const FILLED = 0.5;
''')
r('''`FILL` at an open end of it, more by `FALL` a metre in from there. */''','''`FILL` at an open end of it, more by `FILLED` a metre in from there. */''')
r('FILL + FALL * Math.min(open','FILL + FILLED * Math.min(open')
r('''  const known = read.flatMap(''','''  const [from, to] = ground ? [ground.level[0], len - ground.level[1]] : [0, len];
  if (to - from > 1e-6) soften(read, (i) => -PAST + (i * (len + 2 * PAST)) / n, [from, ground ? ground.ends[0] : on(0)], [to, ground ? ground.ends[1] : on(len)]);
  const known = read.flatMap(''')
r('''/**
 * The ground `height` on the run's axis at a band's stations,''','''/**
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
 * The ground `height` on the run's axis at a band's stations,''')
i=s.index('/**\n * Height at (x, z) with the bands laid'); j=s.index('/** The farthest the ground `height` lies off')
s=s[:i]+'''/** A flight's ground `t` m along its run at the height `y`, and where across it (`v`, from and to) its rings lie there. */
interface Section {
  readonly t: number;
  readonly y: number;
  readonly spans: readonly (readonly [number, number])[];
}
const SECTIONS = new WeakMap<StepBand, readonly Section[]>();
const sectionsOf = (s: StepBand): readonly Section[] => {
  const kept = SECTIONS.get(s);
  if (kept) return kept;
  const len = lengthOf(s.a, s.b);
  const [ux, uz] = [(s.b.x - s.a.x) / len, (s.b.z - s.a.z) / len];
  const rings = s.rings.map((r) => r.map((p) => ({ t: (p.x - s.a.x) * ux + (p.z - s.a.z) * uz, v: (p.z - s.a.z) * ux - (p.x - s.a.x) * uz })));
  const ts = rings.flat().map((p) => p.t);
  const [first, last] = [Math.min(...ts) + 1e-3, Math.max(...ts) - 1e-3];
  const n = Math.max(1, Math.ceil((last - first) / SECTION));
  const out = Array.from({ length: n + 1 }, (_, i) => {
    const t = first + ((last - first) * i) / n;
    const spans = rings.flatMap((r) => {
      const vs = r.flatMap((p, k) => {
        const q = r[(k + 1) % r.length]!;
        return p.t <= t !== q.t <= t ? [p.v + ((q.v - p.v) * (t - p.t)) / (q.t - p.t)] : [];
      });
      return vs.length > 0 ? [[Math.min(...vs), Math.max(...vs)] as const] : [];
    });
    return { t, y: onAxis(s, len, t), spans };
  });
  SECTIONS.set(s, out);
  return out;
};

/** How high the ground by the band `s` may lie at (x, z) to fall to it as a slope (`FALL`), whichever way it is walked. */
const slopeTo = (s: StepBand, x: number, z: number): number => {
  const len = lengthOf(s.a, s.b);
  const [ux, uz] = [(s.b.x - s.a.x) / len, (s.b.z - s.a.z) / len];
  const [t, v] = [(x - s.a.x) * ux + (z - s.a.z) * uz, (z - s.a.z) * ux - (x - s.a.x) * uz];
  let y = Infinity;
  for (const c of sectionsOf(s)) for (const [lo, hi] of c.spans) y = Math.min(y, c.y + FALL * Math.max(0, Math.hypot(t - c.t, Math.max(0, lo - v, v - hi)) - FLAT));
  return y;
};

const joined = (p: StepBand, q: StepBand): boolean => [p.a, p.b].some((e) => [q.a, q.b].some((f) => lengthOf(e, f) < JOINT));

/**
 * Height at (x, z) with the bands laid, from the height `h` there. Where two flights meet at a bend
 * the lower ground of the two, so no tread of either lies under it, and the higher one's falls to it
 * as a slope (`FALL`): a step between them stopped whoever walked by the side of the flight.
 */
export const bandHeight = (x: number, z: number, h: number, bands: readonly StepBand[]): number => {
  const near = bands.flatMap((s) => {
    const d = Math.min(...s.rings.map((r) => offRing(r, x, z)));
    if (d >= MEET) return [];
    const len = lengthOf(s.a, s.b);
    const t = ((x - s.a.x) * (s.b.x - s.a.x) + (z - s.a.z) * (s.b.z - s.a.z)) / len;
    return [{ s, d, t, past: Math.max(0, -t, t - len), y: Math.min(onAxis(s, len, t), h + fill(s, len, t)) }];
  });
  let [under, on] = [Infinity, false];
  let [most, sum, sumY] = [0, 0, 0];
  for (const { s, d, past, y: own } of near) {
    if (d >= END) continue;
    // To a flight beside it, and past the ends of the one it meets at a bend: past the ends of any other the ground is another's.
    const y = near.reduce((least, q) => (q.s !== s && q.y < least && (q.past === 0 || joined(s, q.s)) ? Math.min(least, slopeTo(q.s, x, z)) : least), own);
    if (d <= FLAT) {
      [under, on] = [Math.min(under, y), true];
      continue;
    }
    // Past an end the bank is `END` long, off a side `SIDE`, round a corner from the one to the other.
    const round = Math.min(1, past / d);
    const reach = SIDE + (END - SIDE) * round * round;
    const w = Math.max(0, (reach - d) / (reach - FLAT));
    most = Math.max(most, w);
    sum += w;
    sumY += w * y;
  }
  if (on) return under;
  return most > 0 ? h + (sumY / sum - h) * most : h;
};

'''+s[j:]
open(p,'w').write(s)

p='packages/sim/src/content/lublin/step-landings.ts'
s=open(p).read()
s+='''
/** How far a landing's outer corner may stick out of its bend, over half the steps' width: at a right angle 1.41, past it the bank's. */
const CORNER = 1.6;

/**
 * The outer corner of the landing where the run `q` goes off the end of `p` at a bend: from the bend to the ends of the two
 * runs' outer sides and the point their sides meet at. The steps are cut square there, and in the notch between them the ground
 * fell to the map's, 1 m deep: whoever took the bend wide stood in it. Null where the runs go on nearly straight.
 */
export const outerCorner = (p: StepRun, q: StepRun): GroundPoint[] | null => {
  const turn = 2 * Math.atan(overlap(p, q) / Math.max(p.half, q.half, 1e-6));
  if (turn < STRAIGHT) return null;
  const [lp, lq] = [lengthOf(p), lengthOf(q)];
  const [px, pz, qx, qz] = [(p.b.x - p.a.x) / lp, (p.b.z - p.a.z) / lp, (q.b.x - q.a.x) / lq, (q.b.z - q.a.z) / lq];
  const side = px * qz - pz * qx > 0 ? -1 : 1;
  const half = Math.min(p.half, q.half);
  const at = (x: number, z: number, d: number): GroundPoint => ({ x: Math.round((p.b.x + x * d) * 1000) / 1000, z: Math.round((p.b.z + z * d) * 1000) / 1000 });
  const [nx, nz] = [-(pz + qz) * side, (px + qx) * side];
  const n = Math.hypot(nx, nz) || 1;
  return [p.b, at(-pz * side, px * side, half), at(nx / n, nz / n, half * Math.min(CORNER, 1 / Math.cos(turn / 2))), at(-qz * side, qx * side, half)];
};
'''
s=s.replace('''const SHARPEST = 2.2;
''','''const SHARPEST = 2.2;
/** The least bend with an outer corner to fill (radians): at less the notch is under a hand wide. */
const STRAIGHT = 0.2;
''')
open(p,'w').write(s)

p='packages/sim/test/fixtures/terrain-bake.ts'
s=open(p).read()
r('import { type RunGround, bendGround } from','import { type RunGround, bendGround, outerCorner } from')
r('''  const grounds = new Map<string, RunGround>();
''','''  const grounds = new Map<string, RunGround>();
  const outer = new Map<string, GroundPoint[][]>();
''')
r('''    bendGround(own.map(([id, r]) => ({ a: { x: r[0]!, z: r[1]! }, b: { x: r[2]!, z: r[3]! }, half: halfOf(id, r) })), corners.map((y) => y!)).forEach((g, i) => grounds.set(own[i]![0], g));
''','''    const way = own.map(([id, r]) => ({ a: { x: r[0]!, z: r[1]! }, b: { x: r[2]!, z: r[3]! }, half: halfOf(id, r) }));
    bendGround(way, corners.map((y) => y!)).forEach((g, i) => grounds.set(own[i]![0], g));
    // A landing's outer corner is both its flights': one of them may lie on level ground and have none laid.
    way.slice(1).forEach((q, i) => {
      const corner = outerCorner(way[i]!, q);
      if (corner) for (const [id] of [own[i]!, own[i + 1]!]) outer.set(id, [...(outer.get(id) ?? []), corner]);
    });
''')
r('''ys: stationsOf(a, b, height, grounds.get(id)), rings: own, open''','''ys: stationsOf(a, b, height, grounds.get(id)), rings: [...own, ...(outer.get(id) ?? [])], open''')
open(p,'w').write(s)
