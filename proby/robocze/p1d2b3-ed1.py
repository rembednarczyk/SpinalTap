B='packages/engine/src/'
def ed(p,*rs):
    s=open(B+p).read()
    for a,b in rs:
        assert s.count(a)==1,(p,s.count(a),a[:80]); s=s.replace(a,b)
    open(B+p,'w').write(s)
s=open(B+'npr/neon-air.ts').read()
i=s.index('  /**\n   * The street: its light over'); j=s.index('  /** The vents\' steam')
s=s[:i]+'''  /**
   * The street at night has one colour between the lights (`night`), so light there as its own brightness times `dark`, less and less of it by
   * `knee`: the point lights' pools go flat. In a light it goes over to that one's hue, all of it from a light of `full` on, no clearer than
   * `clear`, and gets `strong` of its brightness on top, in the walls' steps with so soft an `edge` and `stepped` of it in them.
   * The stone is drawn over all of it: its slabs by `drawn` as strong as by day, their joints `joint` darker still.
   * `pools`, `glints`: how much of the point lights' pools and of their glints it takes the place of.
   */
  street: { night: "#4a3a6b", dark: 4, knee: 20, full: 0.45, clear: 0.46, strong: 0.05, edge: 0.75, stepped: 0.55, drawn: 1.6, joint: 0.1, pools: 0.85, glints: 0.85 },
  /** A dark pane lets the mist before it through: `share` of it, `most` of its light at the most (linear), in the wall's own hue so clear; its bars, darker than these, stay drawn. */
  pane: { share: 0.3, most: 0.0016, clear: 0.55, bars: [0.008, 0.03] },
'''+s[j:]
i=s.index('/** The street\'s colour with the neons\' light'); j=s.index('#endif\n#ifdef NEON_AIR\n')
s=s[:i]+'''/** The slabs and joints \\`groundPaint\\` drew, as a factor: the light lies under them. */
float streetDrawn = 1.0;

/** The street's colour with the neons' light \\`l\\` on it, known = \\`neonKnown\\` by night. */
vec3 neonStreet(vec3 color, vec4 l, float known) {
  float light = l.a;
  float steps = ${NEON_LOOK.steps.map(([from, more]) => `${f(more)} * smoothstep(${f(from * (1 - A.street.edge))}, ${f(from * (1 + A.street.edge))}, light)`).join(" + ")};
  float more = mix(light / (1.0 + 0.3 * light) * ${f(NEON_LOOK.even)}, steps, ${f(A.street.stepped)}) * ${f(A.street.strong)};
  vec3 hue = pow(l.rgb / max(max(l.r, max(l.g, l.b)), 0.0001), vec3(${f(1 / FILM.gamma)}));
  float clear = 1.0 - min(hue.r, min(hue.g, hue.b));
  hue = 1.0 - (1.0 - hue) * ${f(A.street.clear)} * smoothstep(0.0, 0.5, clear) / max(clear, 0.001);
  float seen = dot(color, ${vec3s(SEEN)}) / max(streetDrawn, 0.2) * ${f(A.street.dark)};
  seen /= 1.0 + ${f(A.street.knee / A.street.dark)} * seen;
  float its = dot(hue, ${vec3s(SEEN)});
  seen = pow(pow(seen, ${f(FILM.gamma)}) + more * pow(its, ${f(FILM.gamma)}), ${f(1 / FILM.gamma)});
  vec3 to = mix(${hueOf(A.street.night)}, hue / its, smoothstep(0.0, ${f(A.street.full)}, light));
  return mix(color, to * seen * streetDrawn, known);
}
'''+s[j:]
s=s.replace('''  return pow(sum / top, vec3(${f(A.clear)})) * top * ${f(A.light)} * neonAir.z;
}
''','''  return pow(sum / top, vec3(${f(A.clear)})) * top * ${f(A.light)} * neonAir.z;
}
#ifdef FACADE
/** The house's colour behind a pane (\\`neonHouse\\`). */
vec3 neonBehind = vec3(1.0);

/** What of the mist \\`haze\\` lies on a dark pane of the brightness \\`own\\`. */
vec3 neonPane(vec3 haze, float own) {
  float light = dot(haze, ${vec3s(SEEN)}) * ${f(A.pane.share)};
  light /= 1.0 + light / ${f(A.pane.most)};
  float top = max(max(neonBehind.r, max(neonBehind.g, neonBehind.b)), 0.0001);
  vec3 hue = mix(vec3(1.0), pow(max(neonBehind, 0.0) / top, vec3(${f(FILM.gamma)})), ${f(A.pane.clear)});
  return hue / dot(hue, ${vec3s(SEEN)}) * light * smoothstep(${A.pane.bars.map(f).join(", ")}, own);
}
#endif
''')
i=s.index('/** The street in the neons\' light, before the haze. */')
s=s[:i]+'''/** The street in the neons' light, before the haze. */
export const NEON_STREET_GLSL = /* glsl */ `#if defined(NEON) && defined(MAP_GROUND)
  color = neonStreet(color, neonOnGround(vWorldPos.xz), neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
#endif
`;

/** At the end of \\`groundPaint\\`: what it drew on the stone (its factor \\`k\\`, the joints \\`line\\`); a sett's joints are in \\`k\\` alone. */
export const NEON_DRAWN_GLSL = `#ifdef NEON
  streetDrawn = code > 3.5 && code < 4.5 ? k : pow(max(k, 0.0), ${f(A.street.drawn)}) * (1.0 - ${f(A.street.joint)} * line);
#endif
`;

/** The mist over whatever is there, after the haze. */
export const NEON_MIST_GLSL = /* glsl */ `#ifdef NEON_AIR
  vec3 haze = neonHaze(vWorldPos, dist);
#if defined(NEON) && defined(FACADE)
  haze = mix(haze, neonPane(haze, dot(glass.rgb, ${vec3s(SEEN)})), glass.a * (1.0 - facadeGlow));
#endif
  color = pow(pow(max(color, 0.0), vec3(${f(FILM.gamma)})) + haze, vec3(${f(1 / FILM.gamma)}));
#endif
`;
'''
s=s.replace('const vec3 = (hex: string): string => `vec3(${[1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255)).join(", ")})`;\n','')
s=s.replace('`groundPaint`','`groundPaint`').replace('\\`groundPaint\\`: what','`groundPaint`: what').replace('(its factor \\`k\\`, the joints \\`line\\`)','(its factor `k`, the joints `line`)').replace("a sett's joints are in \\`k\\` alone","a sett's joints are in `k` alone")
s=s.replace('light: 0.0032 * 35,','light: 0.0032 * 20,').replace('clear: 1.4,','clear: 1.1,')
open(B+'npr/neon-air.ts','w').write(s)
ed('npr/neon-look.ts',('''    color = mix(house, color, glass.a);
  }
''','''    color = mix(house, color, glass.a);
#ifdef NEON_AIR
    neonBehind = house;
#endif
  }
'''))
ed('npr/toon-city.ts',('''#ifdef PAINTED
  drawnLine = line;
  k *= dabAt(w);
''','''${NEON_DRAWN_GLSL}#ifdef PAINTED
  drawnLine = line;
  k *= dabAt(w);
'''))
ed('npr/neon-field.ts',
('  readonly by?: "shop" | "lamp" | "own" | "venue";','  readonly by?: "shop" | "lamp" | "own" | "venue" | "rod";'),
("A shop front, a cyan one of a venue, a street lamp or a sign of the game's own;","A shop front, a cyan one of a venue, a street lamp, a sign of the game's own or a curtain's rod;"),
("any other front and a street lamp give","any other front, a street lamp and a curtain's rod give"),
('lamp: { street: 0.2, air: 0.6, tell: 1 } }','lamp: { street: 0.2, air: 0.4, tell: 1 }, rod: { street: 2, air: 6, tell: 3 } }'),
('const f = s.by ? its : its ** F.low;','const f = s.by && s.by !== "rod" ? its : its ** F.low;'),
('''  /** How far round the eye (m, along the axes) the light is of here: to the nearest block not written since it came in, `fade`'s end at the most. */
  written(): number {''','''  /** How far round the eye (m, along the axes, or `straight`) the light is of here: to the nearest block not written since it came in, `fade`'s end at the most. */
  written(straight = false): number {'''),
('far = Math.min(far, Math.max(off(x, bx), off(z, bz)));','far = Math.min(far, straight ? Math.hypot(off(x, bx), off(z, bz)) : Math.max(off(x, bx), off(z, bz)));'))
ed('renderer/mapcity/neon-sources.ts',('power: P.rod.power, reach: P.rod.reach }];','power: P.rod.power, reach: P.rod.reach, by: "rod" }];'))
ed('npr/toon-neon.ts',
('    air.w = Math.max(0, Math.min(NEON_AIR_LOOK.far, NEON_FIELD.fade[1] * at.w - (NEON_FIELD.fade[1] - NEON_FIELD.fade[0])));','''    // The mist looks no further than its own way: it is up long before the corners of the window are.
    const far = Math.min(NEON_AIR_LOOK.far, field.written(true));
    air.w = Number.isFinite(slice) ? Math.min(far, (jumped ? 0 : air.w) + (NEON_AIR_LOOK.far * dt) / RISE) : far;'''))
