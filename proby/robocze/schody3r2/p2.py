p='packages/sim/src/content/lamp-hosts.ts'
s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r('STANDING_LAMPS, SpatialHash, type StreetPropItem }','STANDING_LAMPS, SpatialHash, type StreetPropItem, lampPierHalf }')
r('''  readonly half: number;
}
''','''  readonly half: number;
  /** How far from \`a\` and from \`b\` a lamp's foot stays (m): its pier's half where the wall ends there, none where it runs on. */
  readonly ends: readonly [number, number];
}
'''.replace('\\`','`'))
r('''    const half = BARRIER_THICKNESS[w.kind] / 2;
''','''    const half = BARRIER_THICKNESS[w.kind] / 2;
    // Past a wall's end its pier stood half in the air (G-2279). At the chunk's edge the wall may run on in the next one, at another wall's point in that one.
    const inset = (i: number): number => {
      const [x, z] = [w.line[i] as number, w.line[i + 1] as number];
      const cut = Math.min(Math.abs(x - c.bounds.minX), Math.abs(x - c.bounds.maxX), Math.abs(z - c.bounds.minZ), Math.abs(z - c.bounds.maxZ)) <= BARRIER_SLACK;
      const meets = (c.barriers ?? []).some((o) => LAMP_HOSTS.has(o.kind) && o.line.some((v, k) => k % 2 === 0 && (o !== w || k !== i) && Math.hypot(v - x, (o.line[k + 1] as number) - z) < half));
      return cut || meets ? 0 : lampPierHalf(w.kind);
    };
''')
r('grid.insert({ a, b, half }','grid.insert({ a, b, half, ends: [i === 2 ? inset(0) : 0, i + 2 >= w.line.length ? inset(i) : 0] }')
r('''/** The point of segment a-b nearest (x, z). */
const nearestOn = (s: HostSegment, x: number, z: number): GroundPoint => {
  const [dx, dz] = [s.b.x - s.a.x, s.b.z - s.a.z];
  const t = Math.max(0, Math.min(1, ((x - s.a.x) * dx + (z - s.a.z) * dz) / (dx * dx + dz * dz || 1)));
''','''/** The point of segment a-b nearest (x, z), `from` and `to` metres off its ends at the least (its middle, where it is too short). */
const nearestOn = (s: HostSegment, x: number, z: number, [from, to]: readonly [number, number] = [0, 0]): GroundPoint => {
  const [dx, dz] = [s.b.x - s.a.x, s.b.z - s.a.z];
  const len = Math.hypot(dx, dz) || 1;
  const [lo, hi] = from + to < len ? [from / len, 1 - to / len] : [0.5, 0.5];
  const t = Math.max(lo, Math.min(hi, ((x - s.a.x) * dx + (z - s.a.z) * dz) / (len * len)));
''')
r('''best = { p, d };''','''best = { p: nearestOn(s, item.x, item.z, s.ends), d };''')
open(p,'w').write(s)

# Site: runs of steps out of the class
p='tools/osm-import/src/props-site.ts'
s=open(p).read()
r('''/** More than half the width of the map's widest flight (m), the castle's stairs' of 10.4 m. */
const STEPS_HALF = 8;

''','')
r('''  /** The runs of the chunks' steps ways, each once, read on the first ask. */
  private stepRuns: readonly { readonly ax: number; readonly az: number; readonly len: number; readonly ux: number; readonly uz: number }[] | undefined;

''','')
i=s.index("  /** The ways (unit vectors) the straight runs of steps within"); j=s.index("  /** Whether p lies on a flight of steps. */")
s=s[:i]+s[j:]
open(p,'w').write(s)
p='tools/osm-import/src/props-steps.ts'
s=open(p).read()
r('''/** How far past a flight's ends its lane goes on''','''/** A straight run of a steps way: its start, its length and which way it goes (a unit vector). */
interface StepRun {
  readonly ax: number;
  readonly az: number;
  readonly len: number;
  readonly ux: number;
  readonly uz: number;
}

/** The runs of a site's chunks' steps ways, each once, read on the first ask. */
const RUNS = new WeakMap<object, readonly StepRun[]>();
const runsOf = (site: Pick<Site, "chunks">): readonly StepRun[] => {
  const kept = RUNS.get(site);
  if (kept) return kept;
  const runs = [...new Map(site.chunks.flatMap((c) => c.stepRuns ?? []).map((s) => [s.id, s.run])).values()].map(([ax, az, bx, bz]) => {
    const len = Math.hypot(bx! - ax!, bz! - az!);
    return { ax: ax!, az: az!, len, ux: (bx! - ax!) / len, uz: (bz! - az!) / len };
  });
  RUNS.set(site, runs);
  return runs;
};

/** More than half the width of the map's widest flight (m), the castle's stairs' of 10.4 m. */
const STEPS_HALF = 8;

/** The straight runs of steps within `r` of p along them, off their ends too. */
export const stepRunsNear = (site: Pick<Site, "chunks">, p: Pt, r: number): readonly StepRun[] =>
  runsOf(site).filter((s) => {
    const t = (p.x - s.ax) * s.ux + (p.z - s.az) * s.uz;
    return t > -r && t < s.len + r && Math.abs((p.z - s.az) * s.ux - (p.x - s.ax) * s.uz) < STEPS_HALF;
  });

/** How far past a flight's ends its lane goes on''')
r('site.stepRunsNear(q, LANE_PAST)','stepRunsNear(site, q, LANE_PAST)')
open(p,'w').write(s)
p='tools/osm-import/test/props-steps.test.ts'
s=open(p).read()
r('import { LANE_PAST, inStepsLane, stepsRule }','import { LANE_PAST, inStepsLane, stepRunsNear, stepsRule }')
r('new Site([chunk]).stepRunsNear({ x, z }, r)','stepRunsNear(new Site([chunk]), { x, z }, r)')
r('new Site([chunk]).stepRunsNear({ x: 0, z: 5 }, 2)','stepRunsNear(new Site([chunk]), { x: 0, z: 5 }, 2)')
r('''  stepRunsNear: (p: Pt, r: number) => (p.x > -r && p.x < 4 + r ? [{ ux: 1, uz: 0 }] : []),
''','''  chunks: [{ stepRuns: [{ id: "w1/0", run: [0, 0, 4, 0] }] }],
''')
r('stepRunsNear: () => [{ ux: 0, uz: 1 }] }','chunks: [{ stepRuns: [{ id: "w1/0", run: [30, 40, 30, 44] }] }] }')
r('stepRunsNear: () => [] }','chunks: [] }')
open(p,'w').write(s)
