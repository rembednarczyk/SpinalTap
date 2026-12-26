import re
P='packages/engine/src/npr/'
def sub(f,*prs):
    t=open(P+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:80]); t=t.replace(a,b)
    open(P+f,'w').write(t)
sub('wall-paint.ts',
(''' * together. Three patterns of the vision's plaster (`docs/plany/karta-wizji.md`, "Ściana"), fixed to the world: a house's
 * colour in patches, violet streaks down it, and the edge of every light on it drawn by the brush. The rest of the vision's
 * wall (the net, the bare brick, the stucco) is P3a-3. The ground has nothing of it but the marks of its joints. The numbers of
 * the colour are the vision's, in linear light as it holds its walls; the game holds the screen's values, where half the
 * light is 0.73 of the colour, so they are applied there with the film's gamma.
 */''',''' * together. The patterns of the vision's plaster (`docs/plany/karta-wizji.md`, "Ściana"; `gl.js` of the trial), fixed to the
 * world: a house's colour in patches, violet streaks down it, the brush's strokes in the colour and in the edge of every
 * light, and the shadow in patches of plum, navy and rust. The ground, the roofs and the shutters have the strokes alone. The
 * rest of the vision's wall (the net, the bare brick, the stucco) is P3a-3. The numbers are the vision's, in linear light as
 * it holds its walls; the game holds the screen's values, where half the light is 0.73 of the colour, so they are applied
 * there with the film's gamma.
 */'''),
('/** The sampler of the patterns: r the vision\'s noise of 14 cells, g its brush strokes; tiled. */','/** The sampler of the patterns: r the vision\'s noise of 14 cells, g the shades of its brush strokes, b how the paint lies in them; tiled. */'),
('''  /** What the patches and the streaks take of a wall's light on the average (a twelfth), given back: how dark a street is, the dusk decides (P1b). */
  even: 1.09,
''','''  /** By day the streaks are this much of the night's and the patches so many times as deep: in an even light the streaks are a pattern, and a patch is what is left of the brush. */
  day: { patch: 1.7, streak: 0.6 },
  /** What the patches and the streaks take of a wall's light on the average, given back at night and by day: how dark a street is, the dusk decides (P1b). */
  even: [1.09, 1.07],
  /** The strokes in a surface's colour: the broad and the fine ones' shades, and the paint in the broad ones, from and how much more at the most. */
  dab: { broad: 0.34, fine: 0.16, from: 0.74, more: 0.52 },
  /**
   * A wall in the shade, where no light has an edge to move: all of it under the one brightness of the screen, none over
   * the other. Its paint counts by \\`power\\` instead of the film's gamma: the vision's toe spreads the dark by as much, the
   * game's film leaves it as the dusk has it. Patches of 9 and 5 m go from the one colour to the next.
   */
  shade: {
    from: 0.12, to: 0.36, power: 0.8,
    size: [9, 5], plum: "#443c66", navy: "#344668", rust: "#5a3c56", toNavy: [0.35, 0.65], toRust: [0.55, 0.8], rustShare: 0.8,
    /** How much of the house's own hue comes back: the dusk's grey and the film's plum make all of them alike. */
    own: 0.5,
    /** The least light on a wall, and from which brightness on none is added: only a wall's, so that who stands before it stays dark. */
    floor: [0.03, 0.06],
  },
  /** Where the boards hang, under the top of the ground floor (m): the middle, half the height and the edge. The wall there is plain, or its paint would run down behind the letters. */
  board: { under: 0.45, half: 0.65, edge: 0.05 },
'''.replace('\\`','`')),
('  setts: [1, 2.5],\n','''  setts: [0.5, 1.8],
  /** Where the setts are too fine, every fourth course of them is left as a faint broken line: metres apart, its half width, how dark, the pixels between two of them from which it is drawn and all there, and how long its dashes are. */
  course: { every: 0.48, half: 0.035, dark: 0.16, seen: [2, 5], dash: 1.1, on: 0.6 },
'''),
)
t=open(P+'wall-paint.ts').read()
a=t.index('const f = (n: number)'); b=t.index('/** The vision\'s noise and strokes, `size` texels')
new='''const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const W = WALL_PAINT;
const GAMMA = f(Number((1 / FILM.gamma).toFixed(6)));
/** The eye's brightness of a colour of the screen (`film-curve.ts`). */
const SEEN = `vec3(${SEEN_LUMA.map(f).join(", ")})`;

/** A colour of the vision's shade over the mean of the three, in linear light: the patches turn the hue, and the mean of the shade is the dusk's. */
const shadeOver = ((): ((hex: string) => string) => {
  const linear = (hex: string): number[] => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** FILM.gamma);
  const { plum, navy, rust, rustShare } = W.shade;
  // How often the vision's noise makes each of them, over a tile.
  const [toNavy, toRust] = [0.47, 0.25 * rustShare];
  const mean = linear(plum).map((p, i) => (p + (linear(navy)[i]! - p) * toNavy) * (1 - toRust) + linear(rust)[i]! * toRust);
  return (hex) => `vec3(${linear(hex).map((x, i) => f(Number((x / mean[i]!).toFixed(4)))).join(", ")})`;
})();

/** Before everything that paints: the marks of a drawing's lines, the paint of a surface, and the bands of light, whose edge it moves. */
export const WALL_PAINT_GLSL = /* glsl */ `
#ifdef PAINTED
uniform sampler2D ${PAINT_SAMPLER};
/** How much of a line of the surface's own drawing there is: it lies on the paint, the brush does not go over it (\\`PAINT_MARKS_GLSL\\`). */
float drawnLine = 0.0;

/** How well the old town's setts can be seen here: far off they are finer than the picture. */
float settsSeen = 1.0;
/** And every fourth course of them. */
float coursesSeen = 0.0;
/** Sets them, w = their plane (m). Asked at every pixel, or there were no \\`fwidth\\`. */
void settsClear(vec2 w) {
  vec2 px = max(fwidth(w), vec2(0.00001));
  settsSeen = smoothstep(${W.setts.map(f).join(", ")}, 0.12 / max(px.x, px.y));
  coursesSeen = smoothstep(${W.course.seen.map(f).join(", ")}, ${f(W.course.every)} / px.y) * (1.0 - settsSeen);
}

/** The strokes of the broad brush in the colour, about 1; s = what \\`paintSampler\\` holds there. In linear light. */
float dabOf(vec3 s) {
  return (1.0 + ${f(W.dab.broad)} * (s.g - 0.5)) * (${f(W.dab.from)} + ${f(W.dab.more)} * s.b);
}
/** The same on a plain surface (the ground, a roof), q in metres. */
float dabAt(vec2 q) {
  return pow(dabOf(texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[0])}, ${f(W.soft)}).rgb), ${f(W.shade.power)});
}
#ifdef FACADE
/** Where the brush has moved the edge of a light to, -0.29 .. 0.29. */
float brushEdge = 0.0;
/** The strokes at this point of a wall, for the shutters. */
float wallDab = 1.0;
/** The paint a wall has in the shade alone, the brightness of the one it has anywhere, and the house's own hue: for \\`wallShade\\`. */
vec3 shadeCoat = vec3(1.0);
float coatLight = 1.0;
vec3 ownHue = vec3(1.0);

/** A wall's paint: its colour in patches with streaks and strokes on it; q = along and up it from its foot, meta = as \\`facadeDecode\\` reads it, night 0..1. */
vec3 wallPaint(vec3 albedo, vec2 q0, vec2 meta, vec3 n, vec3 p, float night) {
  // Not a roof, however steep: its style is over the walls' (facadeDecode). It has the strokes alone.
  if (abs(n.y) > 0.5 || mod(floor(meta.y + 0.0005), ${MONUMENT_MARK}.0) > 15.5) return albedo * dabAt(p.xz);
  vec2 q = vec2(dot(p.xz, normalize(vec2(-n.z, n.x) + vec2(0.00001, 0.0))), p.y);
  // Neighbours have other patches.
  float house = floor(fract(meta.y) * 256.0) * 0.137;
  float patch1 = texture2D(${PAINT_SAMPLER}, q / ${f(W.patch.size)} + house, ${f(W.soft)}).r;
  float streak = texture2D(${PAINT_SAMPLER}, q / vec2(${W.streak.size.map(f).join(", ")}) + house, ${f(W.soft)}).r;
  vec3 broad = texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[0])}, ${f(W.soft)}).rgb;
  float fine = texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[1])} + 0.3, ${f(W.soft)}).g - 0.5;
  float hue = texture2D(${PAINT_SAMPLER}, q / ${f(W.shade.size[0])} + 0.13, ${f(W.soft)}).r;
  float rust = texture2D(${PAINT_SAMPLER}, q / ${f(W.shade.size[1])} + 0.6, ${f(W.soft)}).r;
  // Behind a board the wall is plain. A trim has no storey, and no board hangs on it.
  float storey = mod(floor(meta.x + 0.0005), 128.0) / 10.0;
  float open = storey < 0.05 ? 1.0 : smoothstep(${f(W.board.half)}, ${f(W.board.half + W.board.edge)}, abs(q0.y - storey * 1.25 + ${f(W.board.under)}));
  brushEdge = (broad.g - 0.5) * ${f(W.brush.reach[0])} + fine * ${f(W.brush.reach[1])};
  float dab = mix(1.0, dabOf(broad) * (1.0 + ${f(W.dab.fine)} * fine), open);
  wallDab = pow(dab, ${f(W.shade.power)});
  shadeCoat = mix(mix(${shadeOver(W.shade.plum)}, ${shadeOver(W.shade.navy)}, smoothstep(${W.shade.toNavy.map(f).join(", ")}, hue)), ${shadeOver(W.shade.rust)}, ${f(W.shade.rustShare)} * smoothstep(${W.shade.toRust.map(f).join(", ")}, rust)) * dab;
  float deep = mix(${f(W.day.patch)}, 1.0, night);
  vec3 k = (1.0 + deep * (${f(W.patch.from - 1)} + ${f(W.patch.more)} * patch1)) * mix(vec3(1.0), vec3(${W.streak.tint.map(f).join(", ")}), smoothstep(${f(W.streak.from)}, ${f(W.streak.to)}, streak) * open * mix(${f(W.day.streak)}, 1.0, night)) * dab;
  k = mix(${f(W.even[1])}, ${f(W.even[0])}, night) * pow(k, vec3(${GAMMA}));
  coatLight = dot(k, ${SEEN});
  ownHue = albedo / max(dot(albedo, ${SEEN}), 0.001);
  return albedo * k;
}

/** The light of a wall as the brush leaves it in the shade: no black hole, the house's own hue, and paint enough to be seen there. */
vec3 wallShade(vec3 color) {
  float l = dot(color, ${SEEN});
  float dark = 1.0 - smoothstep(${f(W.shade.from)}, ${f(W.shade.to)}, l);
  // By the light on it, not by its paint, or the lift would take the paint away.
  float bare = max(l / coatLight, 0.001);
  float lift = max(1.0 - bare * ${f(Number((1 / W.shade.floor[1]).toFixed(4)))}, 0.0);
  color *= 1.0 + ${f(W.shade.floor[0])} * lift * lift / bare;
  return color * pow(shadeCoat, vec3(dark * ${f(Number((W.shade.power - 1 / FILM.gamma + 1 / FILM.gamma).toFixed(4)))})) * pow(max(ownHue, 0.05), vec3(dark * ${f(W.shade.own)}));
}

/** The place on a wall whose light a point has: the light falling off up it comes in steps with a ragged edge. */
vec2 brushedAt(vec2 q) {
  return vec2(q.x + brushEdge * ${f(W.light.along)}, (floor(q.y / ${f(W.light.step)} + brushEdge * ${f(W.light.up)}) + 0.5) * ${f(W.light.step)});
}
#endif
#endif
`;

'''
t=t[:a]+new+t[b:]
open(P+'wall-paint.ts','w').write(t)
