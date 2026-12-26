p='packages/engine/src/npr/neon-look.ts'; s=open(p).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r('wine: "#502033", plum: "#46284a",','wine: "#502033", berry: "#501f44", plum: "#46284a", brushed: "#2d3d4c",')
r('''`wine` a tan, a red or a brick one, `plum` every other cold one
   * (by its `seed`: two blue houses side by side are no longer one).''','''`wine` a tan, a red or a brick one, `berry` a clear ochre one, `plum`
   * every other cold one (by its `seed`: two blue houses side by side are no longer one). Under the brush, whose film turns the
   * shadows to plum, a grey one is \`brushed\`, or it ends as violet as its neighbour.'''.replace('\\`','`'))
a=s.index('  float ochre = smoothstep('); b=s.index('  float share = ',a)
s=s[:a]+'''  float ochre = smoothstep(${L.knee.bright.clear.map(f).join(", ")}, clear);
  seen *= mix(1.0, mix(mix(${f(L.knee.bright.wine)}, ${f(L.knee.bright.ochre)}, ochre * (1.0 - glow)), mix(${f(L.knee.bright.violet)}, 1.0, glow), blue), red);
  float cold = step(${f(L.sky.cold[1])}, hue.g / max(hue.r, 0.001));
#if defined(PAINTED)
  vec3 grey = mix(${hueOf(L.house.brushed)}, ${hueOf(L.house.slate)}, cold);
#else
  vec3 grey = ${hueOf(L.house.slate)};
#endif
  vec3 house = mix(mix(grey, ${hueOf(L.house.plum)}, cold * step(seed, ${f(L.house.seed)})), mix(mix(${hueOf(L.house.wine)}, ${hueOf(L.house.berry)}, ochre), ${hueOf(L.house.violet)}, blue), red);
'''+s[b:]
open(p,'w').write(s)
