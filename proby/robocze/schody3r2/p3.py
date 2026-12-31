def edit(p,rs):
    s=open(p).read()
    for a,b in rs:
        assert s.count(a)==1,(p,s.count(a),a); s=s.replace(a,b)
    open(p,'w').write(s)
edit('packages/sim/src/content/lublin/barriers.ts',[
('''/**
 * The pieces of one polyline of a barrier:''','''/** The step a flight's cut leaves by a wall from which its top is level over the terrace (m), as by a retaining wall. */
const CUT_STEP = RETAINED_STEP;

/**
 * The pieces of one polyline of a barrier:'''),
(''' * \`BARRIER_PIECE\` metres, each with the ground's height at its middle and its rise end to end.
 */'''.replace('\\`','`'),''' * `BARRIER_PIECE` metres, each with the ground's height at its middle and its rise end to end.
 * `terrace` is the ground by the line before a flight of steps was cut into it (G-2278): a fence along the
 * terrace over the flight stands at that level on the cut's edge, and a wall is as high over it, its foot in the cut.
 */'''),
('''  stepEdge: (x: number, z: number) => boolean = () => false,
): StreetPropItem[] => {''','''  stepEdge: (x: number, z: number) => boolean = () => false,
  terrace: (x: number, z: number) => number = groundY,
): StreetPropItem[] => {
  const stands = (x: number, z: number) => Math.max(groundY(x, z), terrace(x, z));
  const bars = SEE_THROUGH_BARRIERS.has(kind) && !BARRIER_OPENINGS.has(kind);'''),
('''      const foot = sides ? (fx: number, fz: number) => sides(fx, fz).low : groundY;''','''      const foot = sides ? (fx: number, fz: number) => sides(fx, fz).low : bars ? stands : groundY;'''),
('''      const top = groundY(x, z) + height;''','''      if (!sides && !bars && !BARRIER_OPENINGS.has(kind) && [p, q, { x, z }].some((o) => stands(o.x, o.z) - groundY(o.x, o.z) > CUT_STEP)) {
        const low = Math.min(foot(p.x, p.z), foot(q.x, q.z), y);
        const tall = Math.ceil((Math.max(stands(p.x, p.z), stands(q.x, q.z), stands(x, z)) + height - round2(low)) * 10 - 1e-6) / 10;
        out.push({ prop: "barrier", x: round2(x), y: round2(low), z: round2(z), yaw: Math.atan2(b.x - a.x, b.z - a.z), variant: barrierVariant({ kind, length: len / n, height: tall, rise: 0, material }) });
        continue;
      }
      const top = (sides || BARRIER_OPENINGS.has(kind) ? groundY(x, z) : stands(x, z)) + height;'''),
])
edit('packages/sim/src/content/world-barriers.ts',[
('barrierPieces(b.kind, b.height, run, groundY, material, (x, z) => edge && nearBreakline(x, z))','barrierPieces(b.kind, b.height, run, groundY, material, (x, z) => edge && nearBreakline(x, z), terraceY)'),
('import { groundY } from "./lublin/terrain";','import { groundY, terraceY } from "./lublin/terrain";'),
])
edit('packages/sim/src/content/lublin/terrain.ts',[
('''export const SHAPED_TERRAIN: ReadonlyMap<string, TerrainGrid> = lazyMap(
  MAP_CHUNKS.map((c) => c.id),
''','''/** The ground before the flights were cut level into it (`levelBands`), of the chunks with one. */
const UNCUT: ReadonlyMap<string, TerrainGrid | null> = lazyMap(
  MAP_CHUNKS.map((c) => c.id),
  (id) => (stepBandsOf(id).length > 0 ? fineUnder(TERRAIN.terrainOf(id), CASTLE_RAMPS, CASTLE_CELL) : null),
  true,
);
export const SHAPED_TERRAIN: ReadonlyMap<string, TerrainGrid> = lazyMap(
  MAP_CHUNKS.map((c) => c.id),
'''),
('''/** A point on the ground at (x, z), `up` metres above it''','''/** `groundY` as it was before a flight of steps was cut level into it (G-2278): the terrace over the cut, for what stands on its edge. */
export const terraceY = (x: number, z: number): number => {
  const c = holding(x, z).find((k) => inside(k.bounds, x, z));
  const g = c && UNCUT.get(c.id);
  return g ? deckGroundAt(x, z, terrainHeightAt(g, x, z)) : groundY(x, z);
};

/** A point on the ground at (x, z), `up` metres above it'''),
])
