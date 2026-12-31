p='packages/sim/src/content/lublin/step-bands.ts'
s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
i=s.index('/**\n * How steeply the ground under a flight falls'); j=s.index('/** How far from a flight the ground under another may fall')
s=s[:i]+'''/** How steeply the ground under a flight falls to a lower one beside it, of another way (rise over run): with the flight's own grade, less than a walker climbs (`MAX_WALK_SLOPE`). */
const FALL = 0.5;
'''+s[j:]
r('''/** Every how far along its run a flight's ground is told to the flights by it (m). */
const SECTION = 0.25;
''','')
r('''/** How much more it may be raised a metre farther in from there (rise over run). */
const FILLED = 0.5;
''','')
r('more by `FILLED` a','more by `FALL` a'); r('FILL + FILLED *','FILL + FALL *')
i=s.index("/** A flight's ground `t` m along its run at the height"); j=s.index('/** The farthest the ground `height` lies off')
s=s[:i]+'''/** A band with what each point asks of it: its length, how far across its rings lie and the runs that meet it at a bend, with how far along it that is. */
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

/**
 * Height at (x, z) with the bands laid, from the height `h` there. Where two flights of different ways
 * lie by each other the lower ground of the two, so no tread of either lies under it, and the higher one's falls to it
 * as a slope (`FALL`): a step between them stopped whoever walked by the side of the flight. Two that meet at a bend
 * share the ground by it (`besideBend`).
 */
export const bandHeight = (x: number, z: number, h: number, bands: readonly StepBand[]): number => {
  const near = bands.flatMap((s) => {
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

'''+s[j:]
open(p,'w').write(s)
