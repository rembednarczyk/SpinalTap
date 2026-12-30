import { Constants, RawTexture, type Scene } from "../babylon";
import { MONUMENT_MARK } from "./dusk-look";
import { FILM, SEEN } from "./film-curve";
import { coatPattern } from "./wall-coat";

/**
 * The painted walls of the trial look (ADR-0143 P1d-1, `?look=farba`): what the brush of `paint-look.ts` has to run
 * together. The patterns of the vision's plaster (`docs/plany/karta-wizji.md`, "Ściana"; `gl.js` of the trial), fixed to the
 * world: a house's colour in patches, violet streaks down it, the brush's strokes in the colour and in the edge of every
 * light, and the shadow in patches of plum, navy and rust. The ground, the roofs and the shutters have the strokes alone. The
 * rest of the vision's wall (the net, the bare brick, the stucco) is P3a-3. The numbers are the vision's, in linear light as
 * it holds its walls; the game holds the screen's values, where half the light is 0.73 of the colour, so they are applied
 * there with the film's gamma.
 */

/** The define of the facades' and the ground's programs under the paint. */
export const PAINTED = "PAINTED";
/** The sampler of the patterns: r the vision's noise of 14 cells, g the shades of its brush strokes, b how the paint lies in them, a the strokes of the fronts of 2077 (`wall-coat.ts`); tiled. */
export const PAINT_SAMPLER = "paintSampler";

export const WALL_PAINT = {
  /** Metres of a tile of the noise in the patches of a house's colour, and what they do to it: from, and how much more at the most. */
  patch: { size: 11, from: 0.8, more: 0.4 },
  /** Metres of a tile along and up the wall in the streaks, the noise from which they begin and are whole, and their paint. */
  streak: { size: [1.9, 17], from: 0.52, to: 0.8, tint: [0.5, 0.46, 0.58] },
  /** By day the streaks are this much of the night's and the patches so many times as deep: in an even light the streaks are a pattern, and a patch is what is left of the brush. */
  day: { patch: 1.7, streak: 0.6 },
  /** What the patches and the streaks take of a wall's light on the average, given back at night and by day: how dark a street is, the dusk decides (P1b). */
  even: [1.088, 1.035],
  /** The strokes in a surface's colour, the broad and the fine ones; on a plain surface the broad ones alone, and they count by `power`, for it has nothing else. */
  dab: { broad: 0.34, fine: 0.16, power: 0.7 },
  /**
   * A wall in the shade, where no light has an edge to move: all of it under the one brightness of the screen, none over
   * the other. Its patches and strokes count by `power` more than the film's gamma alone gives them, and by `deep` more yet
   * in the near black: the vision's toe spreads the dark by as much, the game's film leaves it as the dusk has it. The
   * streaks do not, or a dark house would be all icicles.
   */
  shade: {
    from: 0.12, to: 0.36, power: 1.3, deep: 2, black: [0.05, 0.11],
    /** How the paint lies in a stroke, thin at its edge: from and how much more at the most, and what gives the mean of it back. */
    body: { from: 0.74, more: 0.52, even: 0.945 },
    /** Patches of 9 and 5 m go from the one colour to the next; what is left of their hue in the screen's values. */
    size: [9, 5], plum: "#443c66", navy: "#344668", rust: "#5a3c56", toNavy: [0.35, 0.65], toRust: [0.55, 0.8], rustShare: 0.8, hue: 0.3,
    /** How much of the house's own hue comes back: the dusk's grey and the film's plum make all of them alike. */
    own: 0.4,
    /** A house of brick or of brown plaster (red over green in its paint, from and from which on wholly) stays of the one colour: patches of plum and navy turned it to rust and mould. */
    warm: [1.03, 1.09],
    /** What such a house has instead: the same patches lighter and darker, by so much before `hue` takes its share. */
    tone: 2.4,
    /** The least light on a wall, and from which brightness on none is added: only a wall's, so that who stands before it stays dark. */
    floor: [0.04, 0.08],
  },
  /** Where the boards hang, under the top of the ground floor (m): the middle, half the height and the edge. The wall there is plain, or its paint would run down behind the letters. What is lower than `least` is no ground floor. The patches fade out over `calm` round it. */
  board: { under: 0.45, half: 0.65, edge: 0.05, least: 2, calm: 0.35 },
  /** A trim (the frame of a window, a cornice) is of stucco: no strokes, this much of the patches and the streaks, and what gives their light back. */
  trim: { patch: 0.4, streak: 0.8, even: 1.05 },
  /** A roof has no light on it whose edge would show the brush: soft patches in its shade, metres of a tile of them, how deep and how much coarser they are read; the haze before a far house takes them too, by `haze`, and by day they are `day` as deep. */
  roof: { size: 30, deep: 2, day: 0.4, haze: 1.6, soft: 3.5 },
  /** Metres of a tile of the broad strokes and of the fine ones, and how far each moves the edge of a light: ±0.21 and ±0.08. */
  brush: { size: [3.1, 0.83], reach: [0.42, 0.16], share: 0.8 },
  /** The light that falls off up a wall comes in steps so high (m), and the brush moves their edges by so many metres per unit of its reach. */
  light: { step: 0.9, up: 2.2, along: 2 },
  /** How many times finer than the brush the patterns may be, in steps of their mipmaps: what is finer would only glitter as the street goes by. */
  soft: 1.5,
  /**
   * Far off a stroke, a streak or a patch of the shade is a few pixels wide, and all that is left of it is a dark crumb on the
   * wall, too big for the brush to take. As a cell of its pattern goes from so many pixels to so many, it is read this much coarser.
   */
  far: { wide: [6, 3], soft: 3 },
  /** A line of a surface's own drawing (a joint) is one to the brush from this strength on. */
  line: 0.35,
  /** The setts and their courses are one as long as this much of them is left. */
  least: 0.03,
  /** Pixels a sett has to be deep to be drawn: from, and from which it is all there. */
  setts: [0.5, 1.8],
  /**
   * Where the setts are too fine, every eighth course of them is left as a faint broken line: metres apart, half its width
   * (and half a pixel at the least, or it would glitter), how dark, the pixels between two of them from which they are
   * drawn and all there, how long the dashes are and how many of them there are.
   */
  course: { every: 0.96, half: 0.03, dark: 0.16, seen: [2, 6], dash: 1.1, on: 0.6 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const W = WALL_PAINT;
/** How many cells the patterns have to a side of their tile. */
const CELLS = { noise: 14, broad: 9, fine: 21 } as const;
const GAMMA = f(Number((1 / FILM.gamma).toFixed(6)));
/** The eye's brightness of a colour of the screen (`film-curve.ts`). */
const EYE = `vec3(${SEEN.map(f).join(", ")})`;

/** A colour of the vision's shade over the mean of the three, in linear light: the patches turn the hue, and the mean of the shade is the dusk's. */
const shadeOver = ((): ((hex: string) => string) => {
  const linear = (hex: string): number[] => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** FILM.gamma);
  const { plum, navy, rust, rustShare } = W.shade;
  // How often the vision's noise makes each of them, over a tile.
  const [toNavy, toRust] = [0.58, 0.31 * rustShare];
  const mean = linear(plum).map((p, i) => (p + (linear(navy)[i]! - p) * toNavy) * (1 - toRust) + linear(rust)[i]! * toRust);
  return (hex) => `vec3(${linear(hex).map((x, i) => f(Number((x / mean[i]!).toFixed(4)))).join(", ")})`;
})();

/** Before everything that paints: the marks of a drawing's lines, the paint of a surface, and the bands of light, whose edge it moves. */
export const WALL_PAINT_GLSL = /* glsl */ `
#ifdef PAINTED
uniform sampler2D ${PAINT_SAMPLER};
/** How much of a line of the surface's own drawing there is: it lies on the paint, the brush does not go over it (\`PAINT_MARKS_GLSL\`). */
float drawnLine = 0.0;

/** How well the old town's setts can be seen here: far off they are finer than the picture. */
float settsSeen = 1.0;
/** And the courses left of them, and half the width of one (m). */
float coursesSeen = 0.0;
float courseHalf = 0.0;
/** Sets them, w = their plane (m). Asked at every pixel, or there were no \`fwidth\`. */
void settsClear(vec2 w) {
  vec2 px = max(fwidth(w), vec2(0.00001));
  settsSeen = smoothstep(${W.setts.map(f).join(", ")}, 0.12 / max(px.x, px.y));
  coursesSeen = smoothstep(${W.course.seen.map(f).join(", ")}, ${f(W.course.every)} / px.y) * (1.0 - settsSeen);
  courseHalf = max(${f(W.course.half)}, 0.5 * px.y);
}

/** The strokes in the colour of a plain surface (the ground, a roof), about 1; q in metres. */
float dabAt(vec2 q) {
  return pow(1.0 + ${f(W.dab.broad)} * (texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[0])}, ${f(W.soft)}).g - 0.5), ${f(W.dab.power)});
}
#ifdef FACADE
/** Where the brush has moved the edge of a light to, -0.29 .. 0.29. */
float brushEdge = 0.0;
/** The strokes at this point of a wall, for the shutters. */
float wallDab = 1.0;
/** The hue of the shade on a wall, the brightness of its paint over the bare wall's, how the brush laid it (in linear light), and the house's own hue: for \`wallShade\`. */
vec3 shadeHue = vec3(1.0);
float coatLight = 1.0;
float brushBody = 1.0;
float brushLight = 1.0;
vec3 ownHue = vec3(1.0);
/** The haze before a house in the patches of its paint: far off nothing else is left of them. */
float hazeWash = 1.0;
/** 1 on a trim: the light on it is as it falls, no brush has moved its edge. */
float stucco = 0.0;

/** How coarse a pattern is read whose cell is so many metres, with px of them to a pixel. */
float farSoft(float cell, float px) {
  return mix(${f(W.far.soft)}, ${f(W.soft)}, smoothstep(${f(W.far.wide[1])}, ${f(W.far.wide[0])}, cell / px));
}

/** A wall's paint: its colour in patches with streaks and strokes on it; q = along and up it from its foot, meta = as \`facadeDecode\` reads it, night 0..1. */
vec3 wallPaint(vec3 albedo, vec2 q0, vec2 meta, vec3 n, vec3 p, float night) {
  // Not a roof, however steep: its style is over the walls' (facadeDecode). It has the strokes alone.
  if (abs(n.y) > 0.5 || mod(floor(meta.y + 0.0005), ${MONUMENT_MARK}.0) > 15.5) return albedo * dabAt(p.xz);
  vec2 q = vec2(dot(p.xz, normalize(vec2(-n.z, n.x) + vec2(0.00001, 0.0))), p.y);
  // Neighbours have other patches.
  float house = floor(fract(meta.y) * 256.0) * 0.137;
  float px = max(fwidth(q0.x), 0.00001);
  float patch1 = texture2D(${PAINT_SAMPLER}, q / ${f(W.patch.size)} + house, farSoft(${f(W.patch.size / CELLS.noise)}, px)).r;
  float streak = texture2D(${PAINT_SAMPLER}, q / vec2(${W.streak.size.map(f).join(", ")}) + house, farSoft(${f(W.streak.size[0] / CELLS.noise)}, px)).r;
  vec3 broad = texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[0])}, farSoft(${f(W.brush.size[0] / CELLS.broad)}, px)).rgb;
  float fine = texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[1])} + 0.3, ${f(W.soft)}).g - 0.5;
  float hue = texture2D(${PAINT_SAMPLER}, q / ${f(W.shade.size[0])} + 0.13, ${f(W.soft)}).r;
  float rust = texture2D(${PAINT_SAMPLER}, q / ${f(W.shade.size[1])} + 0.6, farSoft(${f(W.shade.size[1] / CELLS.noise)}, px)).r;
  // Behind a board the wall is plain. A trim has no storey: no board hangs by its foot.
  float storey = mod(floor(meta.x + 0.0005), 128.0) / 10.0;
  float open = storey < ${f(W.board.least)} ? 1.0 : smoothstep(${f(W.board.half)}, ${f(W.board.half + W.board.edge)}, abs(q0.y - storey * 1.25 + ${f(W.board.under)}));
  // The patches end softly there, and only where there is a shop to have a board.
  float code = mod(floor(meta.y + 0.0005), ${MONUMENT_MARK}.0);
  float calm = code < 7.5 || storey < ${f(W.board.least)} ? 1.0 : smoothstep(${f(W.board.half)}, ${f(W.board.half + W.board.calm)}, abs(q0.y - storey * 1.25 + ${f(W.board.under)}));
  // Without windows as well are an attic, a gable, a tower: these have their seed further on in its bin (PLAIN_WALL).
  float trim = code < 0.5 && fract(fract(meta.y) * 256.0) < 0.65 ? 1.0 : 0.0;
  stucco = trim;
  patch1 = mix(0.5, patch1, calm * mix(1.0, ${f(W.trim.patch)}, trim));
  hazeWash = 1.0 + ${f(W.roof.haze)} * (patch1 - 0.5);
  brushEdge = ((broad.g - 0.5) * ${f(W.brush.reach[0])} + fine * ${f(W.brush.reach[1])}) * (1.0 - trim);
  float laidOn = open * (1.0 - trim);
  float dab = mix(1.0, 1.0 + ${f(W.dab.broad)} * (broad.g - 0.5) + ${f(W.dab.fine)} * fine, laidOn);
  float body = mix(1.0, ${f(W.shade.body.even)} * (${f(W.shade.body.from)} + ${f(W.shade.body.more)} * broad.b), laidOn);
  wallDab = pow(dab, ${f(W.dab.power)});
  shadeHue = mix(mix(${shadeOver(W.shade.plum)}, ${shadeOver(W.shade.navy)}, smoothstep(${W.shade.toNavy.map(f).join(", ")}, hue)), ${shadeOver(W.shade.rust)}, ${f(W.shade.rustShare)} * smoothstep(${W.shade.toRust.map(f).join(", ")}, rust));
  ownHue = albedo / max(dot(albedo, ${EYE}), 0.001);
  float warm = smoothstep(${W.shade.warm.map(f).join(", ")}, ownHue.r / max(ownHue.g, 0.001));
  vec3 oneHue = 0.5 * (${shadeOver(W.shade.plum)} + ${shadeOver(W.shade.navy)});
  shadeHue = mix(oneHue, mix(shadeHue, oneHue * max(1.0 + ${f(W.shade.tone)} * (0.5 * (hue + rust) - 0.5), 0.05), warm), calm * (1.0 - trim));
  // The brush would run a frame together with its window and the wall.
  if (trim > 0.5) drawnLine = 1.0;
  float deep = mix(${f(W.day.patch)}, 1.0, night);
  float laid = (1.0 + deep * (${f(W.patch.from - 1)} + ${f(W.patch.more)} * patch1)) * dab;
  vec3 k = laid * mix(vec3(1.0), vec3(${W.streak.tint.map(f).join(", ")}), smoothstep(${f(W.streak.from)}, ${f(W.streak.to)}, streak) * open * mix(${f(W.day.streak)}, 1.0, night) * mix(1.0, ${f(W.trim.streak)}, trim));
  k = mix(${f(W.even[1])}, ${f(W.even[0])}, night) * mix(1.0, ${f(W.trim.even)}, trim) * pow(k, vec3(${GAMMA}));
  coatLight = dot(k, ${EYE});
  brushLight = laid * body;
  brushBody = pow(body, ${GAMMA});
  return albedo * k;
}

/** The light of a wall as the brush leaves it in the shade: no black hole, the house's own hue, and paint enough to be seen there. */
vec3 wallShade(vec3 color) {
  float l = dot(color, ${EYE});
  float dark = 1.0 - smoothstep(${f(W.shade.from)}, ${f(W.shade.to)}, l);
  // By the light on it, not by its paint, or the lift would take the paint away.
  float bare = max(l / coatLight, 0.001);
  float lift = max(1.0 - bare * ${f(Number((1 / W.shade.floor[1]).toFixed(4)))}, 0.0);
  // The hue as well, or every stroke would have its own.
  float hued = 1.0 - smoothstep(${f(W.shade.from)}, ${f(W.shade.to)}, bare);
  color *= 1.0 + ${f(W.shade.floor[0])} * lift * lift / bare;
  float more = ${f(W.shade.power)} * dark + ${f(W.shade.deep)} * (1.0 - smoothstep(${W.shade.black.map(f).join(", ")}, bare));
  return color * pow(brushLight, more * ${GAMMA}) * mix(1.0, brushBody, dark) * pow(shadeHue, vec3(hued * ${f(W.shade.hue)})) * pow(max(ownHue, 0.05), vec3(hued * ${f(W.shade.own)}));
}

/** A roof as the brush leaves it: soft patches, whole in the shade. */
vec3 roofShade(vec3 color, vec3 p) {
  float cloud = texture2D(${PAINT_SAMPLER}, (p.xz + vec2(0.37, 0.61) * p.y) / ${f(W.roof.size)}, ${f(W.roof.soft)}).r - 0.5;
  hazeWash = 1.0 + ${f(W.roof.haze)} * cloud;
  float dark = 1.0 - smoothstep(${f(W.shade.from)}, ${f(W.shade.to)}, dot(color, ${EYE}));
  return color * (1.0 + ${f(W.roof.deep)} * mix(${f(W.roof.day)}, 1.0, dark) * cloud);
}

/** The place on a wall whose light a point has: the light falling off up it comes in steps with a ragged edge. */
vec2 brushedAt(vec2 q) {
  if (stucco > 0.5) return q;
  return vec2(q.x + brushEdge * ${f(W.light.along)}, (floor(q.y / ${f(W.light.step)} + brushEdge * ${f(W.light.up)}) + 0.5) * ${f(W.light.step)});
}
#endif
#endif
`;

/** After a wall's own drawing and the dusk's paint: its coat. */
export const WALL_COAT_GLSL = /* glsl */ `#ifdef PAINTED
  albedo = wallPaint(albedo, vUV, vUV2, n, vWorldPos, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
#endif
`;

/** Before the sun's own band, which gives the strokes' edge back after it. */
export const WALL_SUN_GLSL = /* glsl */ `#if defined(PAINTED) && defined(FACADE)
  // The sun lights a wall evenly: the strokes have no edge to move and would lie all over it. The vision's night has them.
  float strokes = brushEdge;
  brushEdge *= clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
#endif
`;

/** After the light of the lamps and of the shop fronts, before the haze: the shade of a wall, not of its panes nor of a roof. */
export const WALL_SHADE_GLSL = /* glsl */ `#ifdef PAINTED
  if (abs(n.y) < 0.5) color = mural ? color : mix(wallShade(color), color, glass.a);
  // The top of a sill or of a cornice is a trim as its front is.
  else if (mod(floor(vUV2.y + 0.0005), ${MONUMENT_MARK}.0) > 0.5) color = roofShade(color, vWorldPos);
#endif
`;

/** The haze over what is far, before a painted house in the patches of its paint. */
export const WALL_HAZE_GLSL = /* glsl */ `#if defined(PAINTED) && defined(FACADE)
  color = mix(color, fogColor * hazeWash, clamp(fog, 0.0, 1.0));
#else
  color = mix(color, fogColor, clamp(fog, 0.0, 1.0));
#endif
`;

/** The vision's hash of a cell, 0..1. */
export const patternHash = (x: number, y: number): number => {
  let [a, b, c] = [fract01(x * 0.1031), fract01(y * 0.1031), fract01(x * 0.1031)];
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  [a, b, c] = [a + d, b + d, c + d];
  return fract01((a + b) * c);
};

/** The vision's noise, strokes and the paint in them, `size` texels to a side: r, g and b of `PAINT_SAMPLER`, 0..1. */
export const paintPattern = (size: number): { readonly noise: Float32Array; readonly strokes: Float32Array; readonly body: Float32Array } => {
  const hash = patternHash;
  const noise = octaves(size, CELLS.noise, 0.5, hash).map((x) => Math.max(0, Math.min(1, (x - 0.22) * 1.75)));
  const [broad, fine] = [strokesOf(size, CELLS.broad, 0.35, 0, hash), strokesOf(size, CELLS.fine, -0.5, 0.37, hash)];
  const mist = octaves(size, 6, 0, hash);
  return { noise, strokes: broad.shade.map((x, i) => x + (fine.shade[i]! - x) * 0.35), body: broad.body.map((x, i) => (x + mist[i]!) / 2) };
};

/** The vision's noise of six octaves from `cells` to a side on, the picture moved by `shift` of it; the octaves finer than two texels are left to the mean. */
export const octaves = (size: number, first: number, moved: number, hash: (x: number, y: number) => number): Float32Array => {
  const noise = new Float32Array(size * size);
  let [cells, weight] = [first, 0.5];
  for (let o = 0; o < 6; o++, cells *= 2, weight *= 0.52) {
    const shift = o * 17;
    const grid = 2 * cells <= size ? Float32Array.from({ length: cells * cells }, (_, i) => hash(i % cells, Math.floor(i / cells))) : null;
    for (let y = 0; y < size; y++) {
      const v = (((y + 0.5) / size + moved) * cells + shift) % cells;
      const [j, fy] = [Math.floor(v), ease(fract01(v))];
      for (let x = 0; x < size; x++) {
        const at = y * size + x;
        if (!grid) {
          noise[at]! += weight * 0.5;
          continue;
        }
        const u = (((x + 0.5) / size + moved) * cells + shift) % cells;
        const [i, fx] = [Math.floor(u), ease(fract01(u))];
        const [i1, j1] = [(i + 1) % cells, (j + 1) % cells];
        const [a, b] = [grid[j * cells + i]!, grid[j * cells + i1]!];
        const [c, d] = [grid[j1 * cells + i]!, grid[j1 * cells + i1]!];
        noise[at]! += weight * (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy);
      }
    }
  }
  return noise;
};

const ease = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

/** Strokes of a flat brush, one to a cell of `cells`, turned round `turn`: over each other by their roll, the last one's shade wins; `body` is 0 at its edge and 1 inside. */
const strokesOf = (size: number, cells: number, turn: number, shift: number, hash: (x: number, y: number) => number): { readonly shade: Float32Array; readonly body: Float32Array } => {
  const [out, body] = [new Float32Array(size * size).fill(0.5), new Float32Array(size * size).fill(0.5)];
  const order = Array.from({ length: cells * cells }, (_, i) => [i % cells, Math.floor(i / cells)] as const).sort((a, b) => hash(a[0] + 3.1, a[1] + 3.1) - hash(b[0] + 3.1, b[1] + 3.1));
  const texel = cells / size;
  for (const [cx, cy] of order) {
    const h = (k: number): number => hash(cx + k, cy + k);
    const [r, shade, a] = [h(3.1), h(19.7), turn + (h(23) - 0.5) * 1.1];
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    const [mx, my] = [cx + h(7) - shift * cells, cy + h(11) - shift * cells];
    // The vision looks two cells round a point: as far as a stroke reaches (1.8 long to each side, 0.52 wide).
    const reach = Math.ceil(1.95 / texel);
    const [x0, y0] = [Math.round(mx / texel - 0.5), Math.round(my / texel - 0.5)];
    for (let y = y0 - reach; y <= y0 + reach; y++) for (let x = x0 - reach; x <= x0 + reach; x++) {
      const [dx, dy] = [(x + 0.5) * texel - mx, (y + 0.5) * texel - my];
      const [along, across] = [cos * dx + sin * dy, -sin * dx + cos * dy];
      // Its ends are frayed along the bristles.
      const bristle = across * 9 + r * 40;
      const [k, t] = [Math.floor(bristle), ease(fract01(bristle))];
      const fray = hash(k, Math.floor(r * 9)) * (1 - t) + hash(k + 1, Math.floor(r * 9)) * t;
      const edge = Math.max(Math.abs(along) - 1.25 - fray * 0.55, (Math.abs(across) - 0.52) * 2.2);
      if (edge >= 0) continue;
      const at = (((y % size) + size) % size) * size + (((x % size) + size) % size);
      out[at] = shade;
      body[at] = Math.min(1, -2 * edge);
    }
  }
  return { shade: out, body };
};
const fract01 = (x: number): number => x - Math.floor(x);

/** Texels to a side of the patterns: 4 cm of a wall in the patches, 1.2 cm in the broad strokes. */
const SIZE = 256;

/** The patterns on the graphics card, made once for a scene's materials: 0.35 MB with its mipmaps. */
export const paintTexture = (scene: Scene): RawTexture => {
  const { noise, strokes, body } = paintPattern(SIZE);
  const coat = coatPattern(SIZE, patternHash);
  const data = new Uint8Array(4 * SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) data.set([Math.round(noise[i]! * 255), Math.round(strokes[i]! * 255), Math.round(body[i]! * 255), Math.round(coat[i]! * 255)], 4 * i);
  const t = new RawTexture(data, SIZE, SIZE, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Constants.TEXTURE_TRILINEAR_SAMPLINGMODE);
  t.name = "wall-paint";
  t.wrapU = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 4;
  return t;
};
