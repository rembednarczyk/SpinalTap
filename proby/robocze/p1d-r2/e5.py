P='packages/engine/src/npr/'
def sub(f,*prs):
    t=open(P+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(P+f,'w').write(t)
sub('toon-shader.ts',
('''#ifdef PAINTED
  // Not a roof: it has no paint of a wall.
  if (abs(n.y) < 0.5) color = mix(wallShade(color), color, glass.a);
#endif
#endif
''','''${WALL_SHADE_GLSL}#endif
'''),
('import { WALL_PAINT, WALL_PAINT_GLSL } from','import { WALL_PAINT, WALL_PAINT_GLSL, WALL_SHADE_GLSL } from'))
sub('wall-paint.ts',('/** The vision\'s noise, strokes and','''/** After the light of the lamps and of the shop fronts, before the haze: the shade of a wall, not of its panes nor of a roof. */
export const WALL_SHADE_GLSL = /* glsl */ `#ifdef PAINTED
  if (abs(n.y) < 0.5) color = mix(wallShade(color), color, glass.a);
#endif
`;

/** The vision's noise, strokes and'''))
sub('paint-look.ts',
('''  line: [0.12, 0.25],
} as const satisfies {''','''  line: [0.12, 0.25],
  /**
   * A line goes on along itself, a speck ends all round: where the least of the four differences is this share of the
   * greatest, from and to, it is a crumb of the plaster's grain, and the brush takes it.
   */
  speck: [0.5, 0.8],
} as const satisfies {'''),
('line: readonly number[] };','line: readonly number[]; speck: readonly number[] };'),
('''  much *= 1.0 - smoothstep(${PAINT.line.map(f).join(", ")}, max(max(line.x, line.y), max(line.z, line.w)));
''','''  float most = max(max(line.x, line.y), max(line.z, line.w));
  float least = min(min(line.x, line.y), min(line.z, line.w));
  much *= 1.0 - smoothstep(${PAINT.line.map(f).join(", ")}, most) * (1.0 - smoothstep(${PAINT.speck.map(f).join(", ")}, least / max(most, 0.001)));
'''),
)
