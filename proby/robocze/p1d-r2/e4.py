P='packages/engine/src/npr/'
def sub(f,*prs):
    t=open(P+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(P+f,'w').write(t)
sub('film-curve.ts',('const SEEN = [0.2126, 0.7152, 0.0722] as const;','export const SEEN = [0.2126, 0.7152, 0.0722] as const;'))
sub('wall-paint.ts',
('import { FILM } from "./film-curve";','import { FILM, SEEN } from "./film-curve";'),
('''const SEEN = `vec3(${SEEN_LUMA.map(f).join(", ")})`;''','''const EYE = `vec3(${SEEN.map(f).join(", ")})`;'''),
('/** The paint a wall has in the shade alone,','/** What the shade adds to a wall\'s paint,'),
(', rust)) * dab;\n',''', rust));
  // In the shade the strokes count by its power, and not by the film's gamma alone.
  shadeCoat = pow(shadeCoat, vec3(${f(W.shade.power)})) * pow(dab, ${f(Number((W.shade.power - 1 / FILM.gamma).toFixed(6)))});
'''),
('dot(k, ${SEEN})','dot(k, ${EYE})'),('dot(albedo, ${SEEN})','dot(albedo, ${EYE})'),('dot(color, ${SEEN})','dot(color, ${EYE})'),
('return color * pow(shadeCoat, vec3(dark * ${f(Number((W.shade.power - 1 / FILM.gamma + 1 / FILM.gamma).toFixed(4)))})) * pow(','return color * mix(vec3(1.0), shadeCoat, dark) * pow('),
)
sub('toon-shader.ts',
('  albedo = wallPaint(albedo, vUV2, n, vWorldPos);\n','  albedo = wallPaint(albedo, vUV, vUV2, n, vWorldPos, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));\n'),
('''(1.0 - smoothstep(0.0, 9.0, vUV.y)) * 0.22 * night * (1.0 - glass.a);
#endif
#endif
''','''(1.0 - smoothstep(0.0, 9.0, vUV.y)) * 0.22 * night * (1.0 - glass.a);
#endif
#ifdef PAINTED
  // Not a roof: it has no paint of a wall.
  if (abs(n.y) < 0.5) color = mix(wallShade(color), color, glass.a);
#endif
#endif
'''))
sub('toon-city.ts',
('''    if (shutter > 0.5) col = vec3(0.11, 0.12, 0.14) * (0.8 + 0.2 * step(0.5, fract(q.y / 0.12)));
''','''    if (shutter > 0.5) col = vec3(0.11, 0.12, 0.14) * (0.8 + 0.2 * step(0.5, fract(q.y / 0.12)));
#ifdef PAINTED
    if (shutter > 0.5) col *= wallDab;
#endif
'''),
('''    // Every stone is drawn, not its joints alone: the brush would run their shades together.
    line = fine;
''','''    // Every stone is drawn, not its joints alone: the brush would run their shades together.
    line = fine;
#ifdef PAINTED
    // To the last trace of them, or they would end at a line across the square.
    line = step(${WALL_PAINT.least}, fine);
    float course = coursesSeen * (1.0 - smoothstep(12.0, 35.0, dist)) * gridLine(w.y, ${COURSE.every}, ${COURSE.half}) * step(hash(vec2(floor(w.x / ${COURSE.dash}), floor(w.y / ${COURSE.every} + 0.5))), ${COURSE.on});
    k -= ${COURSE.dark} * course;
    line = max(line, step(${WALL_PAINT.least}, course));
#endif
'''),
('''  drawnLine = line;
#endif
  return albedo * k;
}
#endif
`;''','''  drawnLine = line;
  k *= dabAt(w);
#endif
  return albedo * k;
}
#endif
`;'''),
('import { STEP_NORM','import { STEP_NORM'),
)
t=open(P+'toon-city.ts').read()
t=t.replace('import { HOME_LIGHT, SHOP_LIGHT } from "./toon-rooms";\n','import { HOME_LIGHT, SHOP_LIGHT } from "./toon-rooms";\nimport { WALL_PAINT } from "./wall-paint";\n',1)
t=t.replace('const BALLAST = layerGlsl("gray_rocks");\n','const BALLAST = layerGlsl("gray_rocks");\nconst COURSE = WALL_PAINT.course;\n',1)
open(P+'toon-city.ts','w').write(t)
sub('wall-paint.ts',
('  line: 0.35,\n','  line: 0.35,\n  /** The setts and their courses are one as long as this much of them is left. */\n  least: 0.03,\n'),
)
sub('toon-material.ts',
('''      const paint = this.cityLook.paint && p.city === "facade" ? [[PAINT_SAMPLER, paintTexture(this.scene)] as const] : [];
''','''      const paint = this.cityLook.paint && city ? [[PAINT_SAMPLER, (this.patterns ??= paintTexture(this.scene))] as const] : [];
'''),
('  private readonly detailed = new Set<ShaderMaterial>();\n','  private readonly detailed = new Set<ShaderMaterial>();\n  /** The brush\'s patterns on the walls and the ground (ADR-0143 P1d-1), one texture for both. */\n  private patterns: BaseTexture | null = null;\n'),
)
# tekstura: kanał b
sub('wall-paint.ts',
('''/** The vision's noise and strokes, `size` texels to a side: r and g of `PAINT_SAMPLER`, 0..1. */
export const paintPattern = (size: number): { readonly noise: Float32Array; readonly strokes: Float32Array } => {
''','''/** The vision's noise, strokes and the paint in them, `size` texels to a side: r, g and b of `PAINT_SAMPLER`, 0..1. */
export const paintPattern = (size: number): { readonly noise: Float32Array; readonly strokes: Float32Array; readonly body: Float32Array } => {
'''),
('''  const noise = new Float32Array(size * size);
  // Six octaves in the vision; the ones finer than two texels are left to the mean.
  let [cells, weight] = [14, 0.5];
''','''  const noise = octaves(size, 14, 0.5, hash).map((x) => Math.max(0, Math.min(1, (x - 0.22) * 1.75)));
  const [broad, fine] = [strokesOf(size, 9, 0.35, 0, hash), strokesOf(size, 21, -0.5, 0.37, hash)];
  const mist = octaves(size, 6, 0, hash);
  return { noise, strokes: broad.shade.map((x, i) => x + (fine.shade[i]! - x) * 0.35), body: broad.body.map((x, i) => (x + mist[i]!) / 2) };
};

/** The vision's noise of six octaves from `cells` to a side on, the picture moved by `shift` of it; the octaves finer than two texels are left to the mean. */
const octaves = (size: number, first: number, moved: number, hash: (x: number, y: number) => number): Float32Array => {
  const noise = new Float32Array(size * size);
  let [cells, weight] = [first, 0.5];
'''),
('const v = (((y + 0.5) / size + 0.5) * cells + shift) % cells;\n      const [j, fy] = [Math.floor(v), ease(fract(v))];','const v = (((y + 0.5) / size + moved) * cells + shift) % cells;\n      const [j, fy] = [Math.floor(v), ease(fract01(v))];'),
('const u = (((x + 0.5) / size + 0.5) * cells + shift) % cells;\n        const [i, fx] = [Math.floor(u), ease(fract(u))];','const u = (((x + 0.5) / size + moved) * cells + shift) % cells;\n        const [i, fx] = [Math.floor(u), ease(fract01(u))];'),
('''  for (let i = 0; i < noise.length; i++) noise[i] = Math.max(0, Math.min(1, (noise[i]! - 0.22) * 1.75));
  const [broad, fine] = [strokesOf(size, 9, 0.35, 0, hash), strokesOf(size, 21, -0.5, 0.37, hash)];
  return { noise, strokes: broad.map((x, i) => x + (fine[i]! - x) * 0.35) };
};
''','''  return noise;
};
'''),
('the last one\'s shade wins. */','the last one\'s shade wins; `body` is 0 at its edge and 1 inside. */'),
('hash: (x: number, y: number) => number): Float32Array => {\n  const out = new Float32Array(size * size).fill(0.5);','hash: (x: number, y: number) => number): { readonly shade: Float32Array; readonly body: Float32Array } => {\n  const [out, body] = [new Float32Array(size * size).fill(0.5), new Float32Array(size * size).fill(0.5)];'),
('''      if (Math.max(Math.abs(along) - 1.25 - fray * 0.55, (Math.abs(across) - 0.52) * 2.2) >= 0) continue;
      out[(((y % size) + size) % size) * size + (((x % size) + size) % size)] = shade;
''','''      const edge = Math.max(Math.abs(along) - 1.25 - fray * 0.55, (Math.abs(across) - 0.52) * 2.2);
      if (edge >= 0) continue;
      const at = (((y % size) + size) % size) * size + (((x % size) + size) % size);
      out[at] = shade;
      body[at] = Math.min(1, -2 * edge);
'''),
('  return out;\n};\nconst fract01','  return { shade: out, body };\n};\nconst fract01'),
('const { noise, strokes } = paintPattern(SIZE);','const { noise, strokes, body } = paintPattern(SIZE);'),
('data.set([Math.round(noise[i]! * 255), Math.round(strokes[i]! * 255), 0, 255], 4 * i);','data.set([Math.round(noise[i]! * 255), Math.round(strokes[i]! * 255), Math.round(body[i]! * 255), 255], 4 * i);'),
)
