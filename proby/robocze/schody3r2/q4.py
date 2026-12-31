p='packages/sim/test/fixtures/terrain-bake.ts'
s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,a
    s=s.replace(a,b)
r('''/** Ground a pad digs this much under the import's is a cellar's, not the slope a flight climbs (m). */''','''/** Ground a pad digs this much under the import's at a flight's end is a cellar's, not the slope the flight climbs (m). */''')
r('''/** Whether a building's or a yard's levelled ground (`PADS`) reaches (x, z), its cells of the import's 5 m too: a flight by the cellars under the Trybunał took their floor's slope for the Rynek's. */''','''/** Whether a building's or a yard's levelled ground (`PADS`) reaches (x, z), its cells of the import's 5 m too. */''')
r('''  const grounds = new Map<string, RunGround>();
''','''  // A way by the cellars under the Trybunał climbs the Rynek's ground, the import's: it took the slope to their floor for that.
  const dug = new Set([...runs].flatMap(([id, [ax, az, bx, bz]]) => ([[ax!, az!], [bx!, bz!]] as const).some(([x, z]) => onPad(x, z) && rawHeight(x, z) - (height(x, z) ?? Infinity) > DUG) ? [id.split("/")[0]!] : []));
  const heightBy = (id: string) => (dug.has(id.split("/")[0]!) ? rawHeight : height);
  const grounds = new Map<string, RunGround>();
''')
r('''    const corners = own.flatMap(([, r], i) => (i === 0 ? [height(r[0]!, r[1]!), height(r[2]!, r[3]!)] : [height(r[2]!, r[3]!)]));''','''    const climbed = heightBy(way);
    const corners = own.flatMap(([, r], i) => (i === 0 ? [climbed(r[0]!, r[1]!), climbed(r[2]!, r[3]!)] : [climbed(r[2]!, r[3]!)]));''')
r('''    if ([a, b].some((p) => onPad(p.x, p.z) && rawHeight(p.x, p.z) - (height(p.x, p.z) ?? Infinity) > DUG)) return [];
''','')
r('ys: stationsOf(a, b, height, grounds.get(id))','ys: stationsOf(a, b, heightBy(id), grounds.get(id))')
open(p,'w').write(s)
p='packages/engine/src/renderer/mapcity/terrain-fine.ts'
s=open(p).read()
r('export const FLAT_WITHIN = 0.005;','export const FLAT_WITHIN = 0.001;')
r(''' it: drawn whole in its finest parts it cost a phone 180 thousand triangles, most of them in one plane. Under the thinnest of
 * the surfaces' lifts, so no terrain shows through what is laid on it, nor a gap where a larger square meets smaller ones.''',''' it: drawn whole in its finest parts it cost a phone 180 thousand triangles, most of them in one plane. No more than two pieces of
 * paving may lie apart where they overlap (`OVERLAP_STEP` of the glitch scan): where a larger square meets smaller ones each reads its own.''')
open(p,'w').write(s)
p='packages/engine/test/terrain-fine.test.ts'
s=open(p).read()
r('expect(FLAT_WITHIN).toBe(0.005);','expect(FLAT_WITHIN).toBe(0.001);')
s=s.replace('0.0049','0.0009').replace('0.0051','0.0011').replace('within half a centimetre','within a millimetre')
open(p,'w').write(s)
