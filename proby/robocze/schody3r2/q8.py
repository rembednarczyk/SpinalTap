def ed(p,pairs):
    s=open(p).read()
    for a,b,*n in pairs:
        assert s.count(a)==(n[0] if n else 1),(p,a,s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
ed('packages/engine/src/renderer/mapcity/terrain-fine.ts',[
(''' * How far off the finer heights a square laid whole may lie (m). A''',''' * How far off the finer heights a square of the terrain laid whole may lie (m), and one of what is laid on it. A'''),
(''' No more than two pieces of
 * paving may lie apart where they overlap (`OVERLAP_STEP` of the glitch scan): where a larger square meets smaller ones each reads its own.''',''' The terrain's
 * stays under the thinnest of the surfaces' lifts with the paving's, so it shows through none; two pieces of paving lie no farther
 * apart where they overlap (`OVERLAP_STEP` of the glitch scan), as where a larger square meets smaller ones each reads its own.'''),
('export const FLAT_WITHIN = 0.001;','export const TERRAIN_WITHIN = 0.005;\nexport const LAID_WITHIN = 0.001;'),
('(`parts` a side) from (i, j), `side` parts wide, as large','(`parts` a side) from (i, j), `side` parts wide, `within` of them, as large'),
('side: number): FineSquare[] => {\n','side: number, within: number): FineSquare[] => {\n'),
('> FLAT_WITHIN) return false','> within) return false'),
('i + p, j + q, half)));','i + p, j + q, half, within)));'),
('fineSquares(own, parts, i, j, wide)) {','fineSquares(own, parts, i, j, wide, TERRAIN_WITHIN)) {'),
('p * wide, q * wide, wide).map','p * wide, q * wide, wide, LAID_WITHIN).map'),
])
p='packages/engine/test/terrain-fine.test.ts'
s=open(p).read()
import re
i=s.index('describe("the squares a cell with finer heights'); h,t=s[:i],s[i:]
t=t.replace('  const heights = (parts','  const squaresOf = (own: readonly number[], parts: number, i: number, j: number, side: number) => fineSquares(own, parts, i, j, side, LAID_WITHIN);\n  const heights = (parts',1)
t=re.sub(r'(?<!=> )fineSquares\(heights','squaresOf(heights',t); t=t.replace('=> fineSquares(heights','=> squaresOf(heights')
t=t.replace('expect(FLAT_WITHIN).toBe(0.001);','expect([LAID_WITHIN, TERRAIN_WITHIN]).toEqual([0.001, 0.005]);')
h=h.replace('{ FLAT_WITHIN, drapeFine, fineSquares }','{ LAID_WITHIN, TERRAIN_WITHIN, drapeFine, fineSquares }')
a='''  it("shares its corners between'''
assert t.count(a)==1
t=t.replace(a,'''  it("is the terrain's up to half a centimetre off, where the paving on it is within a millimetre", () => {
    const g = ridged();
    // The vertices of the terrain drawn with a bump `d` high in its finer cell, and the squares the paving there is laid in.
    const drawn = (d: number) => {
      const own = heights(8, (i, j) => (i === 3 && j === 5 ? d : 0));
      const t = { ...g, heights: g.heights.map(() => 0), fine: { parts: 8, cells: new Map([[1 * 4 + 2, own]]) } };
      const sink = new MeshSink();
      planTerrain(sink, t);
      return [sink.vertexCount, drapeFine([t], DRAPE_GRID)!.at(2, 1)!.length] as const;
    };
    const [flat] = drawn(0);
    expect([drawn(0.0009), drawn(0.0049)[0], drawn(0.0049)[1] > 1]).toEqual([[flat, 1], flat, true]);
    expect(drawn(0.0051)[0]).toBeGreaterThan(flat);
  });

'''+a)
open(p,'w').write(h+t)
