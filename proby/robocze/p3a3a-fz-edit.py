import re
R='/home/user/SpinalTap/.claude/worktrees/malunek/packages/engine/src/npr/'
def edit(fn,pairs):
    s=open(R+fn).read()
    for a,b in pairs:
        assert s.count(a)==1,(fn,s.count(a),a[:120]); s=s.replace(a,b)
    open(R+fn,'w').write(s)
s=open(R+'wall-wear.ts').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:120]); s=s.replace(a,b)
def cut(a,z):
    """wycina od a do końca z, zwraca wycinek"""
    global s
    assert s.count(a)==1,(s.count(a),a[:100]); i=s.index(a); j=s.index(z,i)+len(z); t=s[i:j]; s=s[:i]+s[j:]; return t
# odczyty tylko tam, gdzie coś niosą
r('''  float runs = ${tex(`q / vec2(${two(W.streak.size)}) + house`)}.g;
  float streak = smoothstep(${f(W.streak.from)}, ${f(W.streak.to)}, runs);
  vec4 s1 = ${tex(`q / ${f(W.brick.size[0])} + house`)};
  vec4 s2 = ${tex(`q / ${f(W.brick.size[1])} + house`)};
''','')
told=cut('''  // The wall's code: how worn it is, and where its fields of the net are.
''','''/ ${f(WALL_CODE.state)};
''')
r('''  vec2 lamp = wearLamp(n, night);
''',told+'''  bool few = state < ${f(WORN_SPOTS.whole)};
  // Each noise is read only where something of it is left: on a kept wall no damp gets over ${f(DAMP_TOP)} m.
  bool wet = storey < 0.05 || !few || q.y < ${f(DAMP_TOP)};
  float runs = wet ? ${tex(`q / vec2(${two(W.streak.size)}) + house`)}.g : 0.5;
  float streak = smoothstep(${f(W.streak.from)}, ${f(W.streak.to)}, runs);
  vec4 s2 = wet ? ${tex(`q / ${f(W.brick.size[1])} + house`)} : vec4(0.5);
  vec2 lamp = wearLamp(n, night);
''')
r('''const tex = (at''','''/** Over which height (m) no damp stands, however ragged its edge. */
const DAMP_TOP = W.damp.haze + 0.5 * W.damp.ragged + 0.06;
/** How far off a place without plaster nothing of it is left (m): its cracks, and its edge at its most ragged. */
const SPOT_REACH = 0.5 * WORN_SPOTS.rag - W.kept.crack[0];
const tex = (at''')
loss=cut('''  float red = ${f(W.brick.red)}''','''- ${f(W.brick.less)} + red;
''')
coat=cut('''  vec2 laid = wallCoat(q,''','''  vec3 k = vec3(coat * dusky);
''')
coat=coat.replace('''  vec2 laid = wallCoat(q, hang, house, s1.r, max(px.x, px.y), night);
''','''  // Under the blocks, under a field and from afar there is none of it to see.
  float fine0 = max(px.x, px.y);
  bool hidden = blocks > 0.5 && q.y < ground - 0.05 - 2.0 * fine0 || off2 < -2.0 * fine0 || fine0 > ${f(WALL_COAT.far[1])};
  vec2 laid = hidden ? vec2(${f(WALL_COAT.tone[2])}, 0.45) : wallCoat(q, hang, house, ${tex(`q / ${f(W.brick.size[0])} + house`)}.r, fine0, night);
''')
r('''  wearWall = 1.0;
  wearDeep = laid.y;
''',coat+'''  wearWall = 1.0;
  wearDeep = laid.y;
''')
r('''  // The blocks of the ground floor.
''','''  if (!wet && (blocks > 0.5 || quoin > 0.0)) s2 = ${tex(`q / ${f(W.brick.size[1])} + house`)};
  // The blocks of the ground floor.
''')
# deszcz rury i parapetów tylko w stanie wizji
a='''  // The damp down the drainpipe and from the ends of the sills.
'''
i=s.index(a); j=s.index('''  k *= 1.0 - damp * vec3(${two(W.damp.tint)});

  // The cracks''')
blk=s[i:j]
new=blk.replace(a,'''  // On a wall as worn as the vision's, the damp down the drainpipe and from the ends of the sills.
  if (!few) {
''')
assert new.count('step(${f(WORN_SPOTS.whole)}, state) * ')==2
new=new.replace('step(${f(WORN_SPOTS.whole)}, state) * ','')
h=new.split('\n'); body=h[:2]+['  '+l if l else l for l in h[2:-1]]; new='\n'.join(body)+'\n  }\n'
s=s[:i]+new+s[j:]
# ubytki
r('''  // The cracks, and the plaster off its brick.
''','''  // The cracks, and the plaster off its brick: none on the blocks and among the tracks.
  if (blocks > 0.5 || tracks) return albedo * wearLight(k, power, night);
''')
r('''  bool few = state < ${f(WORN_SPOTS.whole)};
  float edge =''','''  float edge =''')
r('''  float ragged = ${f(W.kept''','''  if (few) {
    // Off its places a kept wall has nothing more to read.
    float near = windows ? wearSpots(q, 0.5, state, bays, bay, ground, storey, floors, ends, seed0, x0, pane.y * storey, pane.z * storey) : -9.0;
    if (near < -${f(SPOT_REACH)} - 1.3 * max(px.x, px.y)) return albedo * wearLight(k, power, night);
    if (!wet) s2 = ${tex(`q / ${f(W.brick.size[1])} + house`)};
  }
'''+loss.replace('float loss = ${f(W.brick.weight[0])} * s1.r +','float loss = few ? 0.0 : ${f(W.brick.weight[0])} * ${tex(`q / ${f(W.brick.size[0])} + house`)}.r +')+'''  float ragged = ${f(W.kept''')
r('''  float bare = (1.0 - blocks) * free * smoothstep(0.1, 0.16, off2) * (tracks ? 0.0 : 1.0);
  float whole = few ? (1.0 - blocks) * (tracks ? 0.0 : 1.0) : bare;
''','''  float bare = free * smoothstep(0.1, 0.16, off2);
  float whole = few ? 1.0 : bare;
''')
# neony: tylko na zużytej ścianie
r('''vec3 wearLit(vec3 house, vec3 lit, float night) {
''','''vec3 wearLit(vec3 house, vec3 lit, float night) {
  // The rest of the city, and by day all of it, is as it was.
  if (wearLift + wearWall + wearBare <= 0.0 || night <= 0.0) return mix(house, house * wearTone, night);
''')
r('''  house = mix(house, dot(house, ${EYE}) * wearRich(wearOwn''','''  if (olive > 0.0) house = mix(house, dot(house, ${EYE}) * wearRich(wearOwn''')
r('''  float noon = wearWall * (1.0 - clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
  albedo = mix''','''  float noon = wearWall * (1.0 - clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
  if (noon > 0.0) albedo = mix''')
open(R+'wall-wear.ts','w').write(s)

# seen=0: bez dwóch odczytów
edit('wall-net.ts',[("""  float s = 0.6 * px;
  float inside = smoothstep(-s, s, -max(out2.x, out2.y));
  float here""","""  float s = 0.6 * px;
  float inside = smoothstep(-s, s, -max(out2.x, out2.y));
  // The frame outlives the ribs.
  float band = max(${f(F.frame)}, ${f(N.belt.least)} * px0);
  float rim = inside * (1.0 - smoothstep(-s, s, -max(out2.x, out2.y) - band));
  float plain = mix(mix(1.0, ${f(N.mean)}, inside), ${f(N.face)}, rim * framed);
  if (seen <= 0.0) return vec2(plain, inside);
  float here"""),("""#endif
  // The frame outlives the ribs.
  float band = max(${f(F.frame)}, ${f(N.belt.least)} * px0);
  float rim = inside * (1.0 - smoothstep(-s, s, -max(out2.x, out2.y) - band));
  float plain = mix(mix(1.0, ${f(N.mean)}, inside), ${f(N.face)}, rim * framed);
""","""#endif
""")])
# tekstura do pliku wzorów
s=open(R+'wall-wear.ts').read()
i=s.index('/** The patterns on the graphics card'); t=s[i:]; s=s[:i].rstrip()+'\n'
s=s.replace('import { Constants, RawTexture, type Scene } from "../babylon";\n','').replace('import { wearPattern } from "./wall-wear-pattern";\n','')
open(R+'wall-wear.ts','w').write(s)
p=open(R+'wall-wear-pattern.ts').read()
p='import { Constants, RawTexture, type Scene } from "../babylon";\n'+p.rstrip()+'\n\n'+t
open(R+'wall-wear-pattern.ts','w').write(p)
