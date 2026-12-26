import re
p='src/npr/wall-paint.ts'; s=open(p).read()
def r(a,b,c=1):
    global s
    assert s.count(a)==c,(s.count(a),a); s=s.replace(a,b)
r('''    own: 0.4,
''','''    own: 0.4,
    /** A house of brick or of brown plaster (red over green in its paint, from and from which on wholly) stays of the one colour: patches of plum and navy turned it to rust and mould. */
    warm: [1.03, 1.09],
''')
r('''edge: 0.05, least: 2 },
''','''edge: 0.05, least: 2, calm: 0.5 },
  /** A trim (the frame of a window, a cornice) is of stucco: no strokes, this much of the patches and the streaks, and what gives their light back. */
  trim: { patch: 0.4, streak: 0.66, even: 1.05 },
  /** A roof has no light on it whose edge would show the brush: soft patches in its shade, metres of a tile of them and how deep; the haze before a far house takes them too, by \\`haze\\`. */
  roof: { size: 11, deep: 1.3, day: 0.4, haze: 0.9 },
''')
r('''vec3 ownHue = vec3(1.0);

''','''vec3 ownHue = vec3(1.0);
/** The haze before a house in the patches of its paint: far off nothing else is left of them. */
float hazeWash = 1.0;

''')
r('''  brushEdge = (broad.g - 0.5)''','''  // The patches end softly there, and only where there is a shop to have a board.
  float code = mod(floor(meta.y + 0.0005), ${MONUMENT_MARK}.0);
  float calm = code < 7.5 || storey < ${f(W.board.least)} ? 1.0 : smoothstep(${f(W.board.half)}, ${f(W.board.half + W.board.calm)}, abs(q0.y - storey * 1.25 + ${f(W.board.under)}));
  float trim = 1.0 - step(0.5, code);
  patch1 = mix(0.5, patch1, calm * mix(1.0, ${f(W.trim.patch)}, trim));
  hazeWash = 1.0 + ${f(W.roof.haze)} * (patch1 - 0.5);
  brushEdge = (broad.g - 0.5)''')
r('''  float dab = mix(1.0, 1.0 + ${f(W.dab.broad)} * (broad.g - 0.5) + ${f(W.dab.fine)} * fine, open);''','''  float laidOn = open * (1.0 - trim);
  float dab = mix(1.0, 1.0 + ${f(W.dab.broad)} * (broad.g - 0.5) + ${f(W.dab.fine)} * fine, laidOn);''')
r('''* broad.b), open);''','''* broad.b), laidOn);''')
r('''rust));
  float deep''','''rust));
  ownHue = albedo / max(dot(albedo, ${EYE}), 0.001);
  shadeHue = mix(vec3(1.0), shadeHue, calm * (1.0 - trim) * (1.0 - smoothstep(${W.shade.warm.map(f).join(", ")}, ownHue.r / max(ownHue.g, 0.001))));
  // The brush would run a frame together with its window and the wall.
  if (trim > 0.5) drawnLine = 1.0;
  float deep''')
r('''streak) * open * mix(${f(W.day.streak)}, 1.0, night));''','''streak) * open * mix(${f(W.day.streak)}, 1.0, night) * mix(1.0, ${f(W.trim.streak)}, trim));''')
r('''night) * pow(k, vec3(${GAMMA}));''','''night) * mix(1.0, ${f(W.trim.even)}, trim) * pow(k, vec3(${GAMMA}));''')
r('''  ownHue = albedo / max(dot(albedo, ${EYE}), 0.001);
  return albedo * k;''','''  return albedo * k;''')
r('''  color *= 1.0 + ${f(W.shade.floor[0])}''','''  // The hue as well, or every stroke would have its own.
  float hued = 1.0 - smoothstep(${f(W.shade.from)}, ${f(W.shade.to)}, bare);
  color *= 1.0 + ${f(W.shade.floor[0])}''')
r('vec3(dark * ${f(W.shade.hue)})','vec3(hued * ${f(W.shade.hue)})')
r('vec3(dark * ${f(W.shade.own)})','vec3(hued * ${f(W.shade.own)})')
r('''/** The place on a wall whose light''','''/** A roof as the brush leaves it: soft patches, whole in the shade. */
vec3 roofShade(vec3 color, vec3 p) {
  float cloud = texture2D(${PAINT_SAMPLER}, (p.xz + vec2(0.37, 0.61) * p.y) / ${f(W.roof.size)}, ${f(W.soft)}).r - 0.5;
  hazeWash = 1.0 + ${f(W.roof.haze)} * cloud;
  float dark = 1.0 - smoothstep(${f(W.shade.from)}, ${f(W.shade.to)}, dot(color, ${EYE}));
  return color * (1.0 + ${f(W.roof.deep)} * mix(${f(W.roof.day)}, 1.0, dark) * cloud);
}

/** The place on a wall whose light''')
r('''  if (abs(n.y) < 0.5) color = mix(wallShade(color), color, glass.a);
''','''  if (abs(n.y) < 0.5) color = mix(wallShade(color), color, glass.a);
  else color = roofShade(color, vWorldPos);
''')
open(p,'w').write(s)
p='src/npr/toon-shader.ts'; s=open(p).read()
r('''  color = mix(color, fogColor, clamp(fog, 0.0, 1.0));
''','''#if defined(PAINTED) && defined(FACADE)
  color = mix(color, fogColor * hazeWash, clamp(fog, 0.0, 1.0));
#else
  color = mix(color, fogColor, clamp(fog, 0.0, 1.0));
#endif
''')
open(p,'w').write(s)
