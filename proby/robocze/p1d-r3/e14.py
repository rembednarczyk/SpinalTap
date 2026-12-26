def sub(f,*prs):
    t=open(f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(f,'w').write(t)
P='packages/engine/src/npr/wall-paint.ts'
t=open(P).read()
a=t.index('  /**\n   * Metres of a tile along and up the wall in the streaks'); b=t.index('  /** By day the streaks',a)
t=t[:a]+'''  /** Metres of a tile along and up the wall in the streaks, the noise from which they begin and are whole, and their paint. */
  streak: { size: [1.9, 17], from: 0.52, to: 0.8, tint: [0.5, 0.46, 0.58] },
'''+t[b:]
open(P,'w').write(t)
sub(P,('''  soft: 1.5,
''','''  soft: 1.5,
  /**
   * Far off a stroke, a streak or a patch of the shade is a few pixels wide, and all that is left of it is a dark crumb on the
   * wall, too big for the brush to take. As a cell of its pattern goes from so many pixels to so many, it is read this much coarser.
   */
  far: { wide: [6, 3], soft: 3 },
'''),
('''  float thinStreak = 1.0 - smoothstep(${f(W.streak.wide[1])}, ${f(W.streak.wide[0])}, ${f(W.streak.cell)} / max(fwidth(q0.x), 0.00001));
''',''),
('mix(${f(W.soft)}, ${f(W.streak.far)}, thinStreak)).r;','farSoft(${f(W.streak.size[0] / CELLS.noise)}, px)).r;'),
('''  float patch1 = texture2D(''','''  float px = max(fwidth(q0.x), 0.00001);
  float patch1 = texture2D('''),
('''  vec3 broad = texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[0])}, ${f(W.soft)}).rgb;
  float fine''','''  vec3 broad = texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[0])}, farSoft(${f(W.brush.size[0] / CELLS.broad)}, px)).rgb;
  float fine'''),
('+ 0.6, ${f(W.soft)}).r;','+ 0.6, farSoft(${f(W.shade.size[1] / CELLS.noise)}, px)).r;'),
('''/** A wall's paint: its colour''','''/** How coarse a pattern is read whose cell is so many metres, with px of them to a pixel. */
float farSoft(float cell, float px) {
  return mix(${f(W.far.soft)}, ${f(W.soft)}, smoothstep(${f(W.far.wide[1])}, ${f(W.far.wide[0])}, cell / px));
}

/** A wall's paint: its colour'''),
('''const W = WALL_PAINT;
''','''const W = WALL_PAINT;
/** How many cells the patterns have to a side of their tile. */
const CELLS = { noise: 14, broad: 9, fine: 21 } as const;
'''),
('octaves(size, 14, 0.5, hash)','octaves(size, CELLS.noise, 0.5, hash)'),
('strokesOf(size, 9, 0.35, 0, hash), strokesOf(size, 21,','strokesOf(size, CELLS.broad, 0.35, 0, hash), strokesOf(size, CELLS.fine,'),
)
t=open(P).read()
t=t.replace("const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));","const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));")
open(P,'w').write(t)
T='packages/engine/test/wall-paint.test.ts'; t=open(T).read()
a=t.index('  it("leaves no crumbs of a streak'); b=t.index('  it("lies fixed on the wall whichever',a)
t=t[:a]+'''  it("leaves no crumbs far off: what is a few pixels wide there is read coarser yet, each by the size of its own cells", () => {
    // Pixels in a metre of the wall: a streak is 0.136 m wide, a stroke 0.344, a patch of rust 0.357.
    const at = (perMetre: number) => wall(() => [0.5, 0.5], { px: 1 / perMetre }).soft as number[];
    expect(at(6.05 / (1.9 / 14))).toEqual([1.5, 1.5, 1.5, 1.5, 1.5, 1.5]);
    expect(at(2.95 / (1.9 / 14))).toEqual([1.5, 3, 1.5, 1.5, 1.5, 1.5]);
    expect(at(2.95 / (5 / 14))).toEqual([1.5, 3, 3, 1.5, 1.5, 3]);
    const [, , broad, , , rust] = at(4.5 / (3.1 / 9));
    expect(broad).toBeCloseTo(2.25, 6);
    expect(rust).toBeLessThan(broad!);
    expect(rust).toBeGreaterThan(1.5);
  });

'''+t[b:]
def r(a,b):
    global t
    assert t.count(a)==1,a[:80]; t=t.replace(a,b)
r('tint: [0.5, 0.46, 0.58], cell: 0.136, wide: [6, 3], far: 3 }, day','tint: [0.5, 0.46, 0.58] }, day')
r('soft: 1.5, line: 0.35,','soft: 1.5, far: { wide: [6, 3], soft: 3 }, line: 0.35,')
open(T,'w').write(t)
