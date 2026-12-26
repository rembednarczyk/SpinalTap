import re
def sub(f,*prs):
    t=open(f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(f,'w').write(t)
P='packages/engine/src/npr/'
t=open(P+'toon-city.ts').read()
a=t.index('\n/** A wall\'s detail layer under the paint'); b=t.index('`;\n',a)+3; t=t[:a]+t[b:]
a=t.index('#ifdef PAINTED\n  // Coarser yet'); b=t.index('#else\n',a)+6; e=t.index('#endif\n',b); t=t[:a]+t[b:e]+t[e+7:]
open(P+'toon-city.ts','w').write(t)
sub(P+'wall-paint.ts',('''  /** The same for the drawn grain of the wall's own surface (`detailTex` has 1): a crack or a joint stays, a pore goes. */
  grain: 2.5,
''',''),
('''  /** Metres of a tile along and up the wall in the streaks, the noise from which they begin and are whole, and their paint. */
  streak: { size: [1.9, 17], from: 0.52, to: 0.8, tint: [0.5, 0.46, 0.58] },
''','''  /**
   * Metres of a tile along and up the wall in the streaks, the noise from which they begin and are whole, and their paint.
   * One is a cell of the noise wide, \\`cell\\` m: under so many pixels of it, from and to, the pattern is read \\`far\\` mipmaps
   * coarser, or all that is left of a streak would be a dark crumb on the wall, too big for the brush to take.
   */
  streak: { size: [1.9, 17], from: 0.52, to: 0.8, tint: [0.5, 0.46, 0.58], cell: 0.136, wide: [6, 3], far: 3 },
'''.replace('\\`','`')),
('''+ house, ${f(W.soft)}).r;
  vec3 broad''','''+ house, mix(${f(W.soft)}, ${f(W.streak.far)}, thinStreak)).r;
  vec3 broad'''),
('''  float streak = texture2D(''','''  float thinStreak = 1.0 - smoothstep(${f(W.streak.wide[1])}, ${f(W.streak.wide[0])}, ${f(W.streak.cell)} / max(fwidth(q0.x), 0.00001));
  float streak = texture2D('''),
)
T='packages/engine/test/wall-paint.test.ts'; t=open(T).read()
a=t.index('  it("reads the grain of the wall'); b=t.index('  it("is every wall\'s, by the style\'s code'); t=t[:a]+t[b:]
t=t.replace('import { TOON_FRAGMENT } from "../src/npr/toon-shader";\n','').replace('soft: 1.5, grain: 2.5,','soft: 1.5,')
def r(a,b):
    global t
    assert t.count(a)==1,a[:80]; t=t.replace(a,b)
r('tint: [0.5, 0.46, 0.58] }, day','tint: [0.5, 0.46, 0.58], cell: 0.136, wide: [6, 3], far: 3 }, day')
open(T,'w').write(t)
