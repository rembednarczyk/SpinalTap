import { Constants, RawTexture, type Scene } from "../babylon";
import { MONUMENT_MARK } from "./dusk-look";
import { FILM } from "./film-curve";

/**
 * The painted walls of the trial look (ADR-0143 P1d-1, `?look=farba`): what the brush of `paint-look.ts` has to run
 * together. Three patterns of the vision's plaster (`docs/plany/karta-wizji.md`, "Ściana"), fixed to the world: a house's
 * colour in patches, violet streaks down it, and the edge of every light on it drawn by the brush. The rest of the vision's
 * wall (the net, the bare brick, the stucco) is P3a-3. The ground has nothing of it but the marks of its joints. The numbers of
 * the colour are the vision's, in linear light as it holds its walls; the game holds the screen's values, where half the
 * light is 0.73 of the colour, so they are applied there with the film's gamma.
 */

/** The define of the facades' and the ground's programs under the paint. */
export const PAINTED = "PAINTED";
/** The sampler of the patterns: r the vision's noise of 14 cells, g its brush strokes; tiled. */
export const PAINT_SAMPLER = "paintSampler";

export const WALL_PAINT = {
  /** Metres of a tile of the noise in the patches of a house's colour, and what they do to it: from, and how much more at the most. */
  patch: { size: 11, from: 0.8, more: 0.4 },
  /** Metres of a tile along and up the wall in the streaks, the noise from which they begin and are whole, and their paint. */
  streak: { size: [1.9, 17], from: 0.52, to: 0.8, tint: [0.5, 0.46, 0.58] },
  /** What the patches and the streaks take of a wall's light on the average (a twelfth), given back: how dark a street is, the dusk decides (P1b). */
  even: 1.09,
  /** Metres of a tile of the broad strokes and of the fine ones, and how far each moves the edge of a light: ±0.21 and ±0.08. */
  brush: { size: [3.1, 0.83], reach: [0.42, 0.16], share: 0.8 },
  /** The light that falls off up a wall comes in steps so high (m), and the brush moves their edges by so many metres per unit of its reach. */
  light: { step: 0.9, up: 2.2, along: 2 },
  /** How many times finer than the brush the patterns may be, in steps of their mipmaps: what is finer would only glitter as the street goes by. */
  soft: 1.5,
  /** A line of a surface's own drawing (a joint) is one to the brush from this strength on. */
  line: 0.35,
  /** Pixels a sett has to be deep to be drawn: from, and from which it is all there. */
  setts: [1, 2.5],
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const W = WALL_PAINT;

/** Before everything that paints: the marks of a drawing's lines, the wall's paint, and the bands of light, whose edge it moves. */
export const WALL_PAINT_GLSL = /* glsl */ `
#ifdef PAINTED
/** How much of a line of the surface's own drawing there is: it lies on the paint, the brush does not go over it (\`PAINT_MARKS_GLSL\`). */
float drawnLine = 0.0;

/** How well the old town's setts can be seen here: far off they are finer than the picture, and one colour. */
float settsSeen = 1.0;
/** Sets it, w = their plane (m). Asked at every pixel, or there were no \`fwidth\`. */
void settsClear(vec2 w) {
  vec2 px = fwidth(w);
  settsSeen = smoothstep(${W.setts.map(f).join(", ")}, 0.12 / max(max(px.x, px.y), 0.00001));
}
#ifdef FACADE
uniform sampler2D ${PAINT_SAMPLER};
/** Where the brush has moved the edge of a light to, -0.29 .. 0.29. */
float brushEdge = 0.0;

/** A wall's paint: its colour in patches with streaks down it, meta.y = the house's seed. */
vec3 wallPaint(vec3 albedo, vec2 meta, vec3 n, vec3 p) {
  // Not a roof, however steep: its style is over the walls' (facadeDecode).
  if (abs(n.y) > 0.5 || mod(floor(meta.y + 0.0005), ${MONUMENT_MARK}.0) > 15.5) return albedo;
  vec2 q = vec2(dot(p.xz, normalize(vec2(-n.z, n.x) + vec2(0.00001, 0.0))), p.y);
  // Neighbours have other patches.
  float house = floor(fract(meta.y) * 256.0) * 0.137;
  float patch1 = texture2D(${PAINT_SAMPLER}, q / ${f(W.patch.size)} + house, ${f(W.soft)}).r;
  float streak = texture2D(${PAINT_SAMPLER}, q / vec2(${W.streak.size.map(f).join(", ")}) + house, ${f(W.soft)}).r;
  brushEdge = (texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[0])}, ${f(W.soft)}).g - 0.5) * ${f(W.brush.reach[0])} + (texture2D(${PAINT_SAMPLER}, q / ${f(W.brush.size[1])} + 0.3, ${f(W.soft)}).g - 0.5) * ${f(W.brush.reach[1])};
  vec3 k = (${f(W.patch.from)} + ${f(W.patch.more)} * patch1) * mix(vec3(1.0), vec3(${W.streak.tint.map(f).join(", ")}), smoothstep(${f(W.streak.from)}, ${f(W.streak.to)}, streak));
  return albedo * ${f(W.even)} * pow(k, vec3(${f(Number((1 / FILM.gamma).toFixed(6)))}));
}

/** The place on a wall whose light a point has: the light falling off up it comes in steps with a ragged edge. */
vec2 brushedAt(vec2 q) {
  return vec2(q.x + brushEdge * ${f(W.light.along)}, (floor(q.y / ${f(W.light.step)} + brushEdge * ${f(W.light.up)}) + 0.5) * ${f(W.light.step)});
}
#endif
#endif
`;

/** The vision's noise and strokes, `size` texels to a side: r and g of `PAINT_SAMPLER`, 0..1. */
export const paintPattern = (size: number): { readonly noise: Float32Array; readonly strokes: Float32Array } => {
  const fract = (x: number): number => x - Math.floor(x);
  const hash = (x: number, y: number): number => {
    let [a, b, c] = [fract(x * 0.1031), fract(y * 0.1031), fract(x * 0.1031)];
    const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
    [a, b, c] = [a + d, b + d, c + d];
    return fract((a + b) * c);
  };
  const noise = new Float32Array(size * size);
  // Six octaves in the vision; the ones finer than two texels are left to the mean.
  let [cells, weight] = [14, 0.5];
  for (let o = 0; o < 6; o++, cells *= 2, weight *= 0.52) {
    const shift = o * 17;
    const grid = 2 * cells <= size ? Float32Array.from({ length: cells * cells }, (_, i) => hash(i % cells, Math.floor(i / cells))) : null;
    for (let y = 0; y < size; y++) {
      const v = (((y + 0.5) / size + 0.5) * cells + shift) % cells;
      const [j, fy] = [Math.floor(v), ease(fract(v))];
      for (let x = 0; x < size; x++) {
        const at = y * size + x;
        if (!grid) {
          noise[at]! += weight * 0.5;
          continue;
        }
        const u = (((x + 0.5) / size + 0.5) * cells + shift) % cells;
        const [i, fx] = [Math.floor(u), ease(fract(u))];
        const [i1, j1] = [(i + 1) % cells, (j + 1) % cells];
        const [a, b] = [grid[j * cells + i]!, grid[j * cells + i1]!];
        const [c, d] = [grid[j1 * cells + i]!, grid[j1 * cells + i1]!];
        noise[at]! += weight * (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy);
      }
    }
  }
  for (let i = 0; i < noise.length; i++) noise[i] = Math.max(0, Math.min(1, (noise[i]! - 0.22) * 1.75));
  const [broad, fine] = [strokesOf(size, 9, 0.35, 0, hash), strokesOf(size, 21, -0.5, 0.37, hash)];
  return { noise, strokes: broad.map((x, i) => x + (fine[i]! - x) * 0.35) };
};

const ease = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10);

/** Strokes of a flat brush, one to a cell of `cells`, turned round `turn`: over each other by their roll, the last one's shade wins. */
const strokesOf = (size: number, cells: number, turn: number, shift: number, hash: (x: number, y: number) => number): Float32Array => {
  const out = new Float32Array(size * size).fill(0.5);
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
      if (Math.max(Math.abs(along) - 1.25 - fray * 0.55, (Math.abs(across) - 0.52) * 2.2) >= 0) continue;
      out[(((y % size) + size) % size) * size + (((x % size) + size) % size)] = shade;
    }
  }
  return out;
};
const fract01 = (x: number): number => x - Math.floor(x);

/** Texels to a side of the patterns: 4 cm of a wall in the patches, 1.2 cm in the broad strokes. */
const SIZE = 256;

/** The patterns on the graphics card, made once for a scene's materials: 0.35 MB with its mipmaps. */
export const paintTexture = (scene: Scene): RawTexture => {
  const { noise, strokes } = paintPattern(SIZE);
  const data = new Uint8Array(4 * SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) data.set([Math.round(noise[i]! * 255), Math.round(strokes[i]! * 255), 0, 255], 4 * i);
  const t = new RawTexture(data, SIZE, SIZE, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Constants.TEXTURE_TRILINEAR_SAMPLINGMODE);
  t.name = "wall-paint";
  t.wrapU = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 4;
  return t;
};
