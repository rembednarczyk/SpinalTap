import { WEAR_SAMPLER } from "./worn-mark";

/**
 * The walls of the superstructures of 2077 (ADR-0143 P3a-3, `?look=elewacje`): sheet metal and concrete in plates, their seams and
 * rivets, plates put in from another house, and rust run down from the seams, with an edge as sharp as the bare brick's below.
 * The plates, the colours and the noise of the rust are the vision's (`docs/plany/karta-wizji.md`, "Ściana nadbudowy").
 * Paint alone: which wall, and where its top row is, one mark on a whole face tells (`plateMark`, `superstructure/frame.ts`).
 */

/** uv2.x of a plated wall: no storey, so no windows, and from 0.25 to 0.75 in place of a bay: `from` + a step for each of the code: the row over the top one, + `gear` with cabinets on it. */
export const PLATE_MARK = { from: 0.26, step: 0.004, gear: 32 } as const;

/** The mark of a wall whose top row is under row `top` (none: it goes on), with cabinets or without. */
export const plateMark = (top?: number, gear = false): number => PLATE_MARK.from + PLATE_MARK.step * (Math.max(0, Math.min(PLATE_MARK.gear - 1, top ?? PLATE_MARK.gear - 1)) + (gear ? PLATE_MARK.gear : 0));

export const SUPER_SKIN = {
  /** A plate: how wide and high (m), half its seam. */
  plate: [1.15, 1.7, 0.014],
  /** The three tones of a wall's plates, and up to which share of them the first and the second go. */
  tones: [0.8, 1, 1.22],
  shares: [0.3, 0.74],
  /** By night the dark flattens a drawing: the power of the tones and of the seams, and the light of the rust, which the violet night left a grey lilac, over a plum wall so much more, or it was red on dark red, once more as it keeps its hue under the neons, whose knee flattens it, and by day, or it was black in the shade. By day how much lighter a wall is, in the sun and turned from it, between which cosines, and how much further from its grey: under the grey sky all nine were one dark grey. */
  night: { power: 1.7, rust: [2.7, 1.9, 0.25], onPlum: 1.2, kept: 1.15, rustDay: 1.8 },
  day: { sun: 1.45, shade: 1.75, turn: [-0.2, 0.2], rich: 1.35 },
  /** One plate in how many came from another house, in one of the vision's three colours. */
  other: 0.14,
  colors: ["#3c4668", "#6a3a4c", "#36585c"],
  /** The rust, and what is oldest of it. */
  rust: "#7a4436",
  old: 0.72,
  /** The vision's noise of it: metres of a tile of the streaks and of the patches, their weights; from which sum on it is rust, and old; under a seam so much more, under the wall's top edge, over so many metres down at the least and at the most; a plate it runs the least on has `kept` less. */
  streak: { size: [1.2, 8], weight: 0.7, patch: 4, patchWeight: 0.35, from: 0.66, old: 0.8, seam: 0.07, top: 0.09, low: -0.32, run: [0.25, 1.5], kept: 0.13 },
  /** The night pulls every paint from its grey (`PANE_LOOK.rich`): the rust is so much nearer its own, or it glowed. */
  calm: 0.76,
  /** A cabinet: on one plate in how many, its halves (m), its light over the wall's. */
  cabinet: { share: 0.13, half: [0.23, 0.33], light: 1.35 },
  /** From which distance to which nothing but the tones is left (m). */
  gone: [90, 150],
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const K = SUPER_SKIN;
const S = K.streak;
const rgbOf = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const vec = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const RUST = ((c) => c.map((x) => 0.3 * c[0]! + 0.59 * c[1]! + 0.11 * c[2]! + (x - (0.3 * c[0]! + 0.59 * c[1]! + 0.11 * c[2]!)) * K.calm))(rgbOf(K.rust));

/** After the panes' helpers (`cut`, `span`, `clear`, `calm`). */
export const SUPER_SKIN_GLSL = /* glsl */ `
/** The plates of a superstructure's wall: seams dark over a lit edge, rivets down both sides of an upright one; q in the plate, off from its nearest edges. */
float plateDrawn(vec2 in2, vec2 off, float px) {
  float seam = calm(cut(-${f(K.plate[2])}, -min(off.x, off.y), px), 0.03, 0.03 / px);
  float lit = calm(span(in2.y, ${f(K.plate[2])}, ${f(3 * K.plate[2])}, px), 0.02, 0.03 / px);
  float stud = cut(-0.017, -length(vec2(off.x - 0.075, (fract(in2.y / 0.283) - 0.5) * 0.283)), px) * clear(0.034 / px);
  return 1.0 - 0.6 * seam + 0.35 * lit + 0.4 * stud;
}

/** A superstructure's wall as it is painted: its own paint in, sun the cosine between it and the sun, the plates, the odd ones and the rust out. The windows' walls (a storey in meta.x) have a seam between two windows and none through one. */
vec3 superSkin(vec3 paint, vec2 q, vec2 meta, float dist, float night, float sun) {
  // No wall at all, with no seed of a house: the carp of Neon Koi and its steel letters keep their paint.
  if (meta.x + meta.y < 0.0001) return paint;
  float storey = floor(meta.x + 0.0005) / 10.0;
  bool windows = storey > 0.05;
  float noon = mix(mix(${f(K.day.shade)}, ${f(K.day.sun)}, smoothstep(${f(K.day.turn[0])}, ${f(K.day.turn[1])}, sun)), 1.0, night);
  paint = max(mix(vec3(dot(paint, vec3(0.3, 0.59, 0.11))), paint, mix(${f(K.day.rich)}, 1.0, night)), 0.0) * noon;
  if (!windows && (meta.x < 0.25 || meta.x > 0.75)) return paint;
  float power = mix(1.0, ${f(K.night.power)}, night);
  float px = max(dist * 0.0016, 0.0015);
  float house = floor(fract(meta.y) * 256.0);
  float code = floor((meta.x - ${f(PLATE_MARK.from)}) / ${f(PLATE_MARK.step)} + 0.5);
  float gear = windows ? 0.0 : step(${f(PLATE_MARK.gear - 0.5)}, code);
  float top = windows ? 2.0 : code - ${f(PLATE_MARK.gear)} * gear;
  vec2 size = windows ? vec2(floor(fract(meta.x) * 1000.0 + 0.5) / 100.0, storey * 0.625) : vec2(${f(K.plate[0])}, ${f(K.plate[1])});
  vec2 at = q / size;
  float row = floor(at.y);
  // The next row is laid half a plate off.
  if (!windows) at.x += 0.5 * mod(row, 2.0);
  vec2 cell = vec2(floor(at.x), row);
  vec2 in2 = fract(at) * size;
  vec2 off = min(in2, size - in2);
  vec2 own = cell + vec2(house * 3.0, house);
  float seen = clear(0.4 / px);

  float r = hash(own + 3.0);
  float tone = r < ${f(K.shares[0])} ? ${f(K.tones[0])} : r < ${f(K.shares[1])} ? ${f(K.tones[1])} : ${f(K.tones[2])};
  vec3 skin = paint;
  float o = hash(own + 17.0) / ${f(K.other)};
  if (o < 1.0) {
    vec3 a = o < 0.333 ? ${vec(rgbOf(K.colors[0]))} : o < 0.667 ? ${vec(rgbOf(K.colors[1]))} : ${vec(rgbOf(K.colors[2]))};
    vec3 b = o < 0.333 ? ${vec(rgbOf(K.colors[1]))} : o < 0.667 ? ${vec(rgbOf(K.colors[2]))} : ${vec(rgbOf(K.colors[0]))};
    skin = mix(paint, (distance(normalize(a), normalize(paint)) > 0.15 ? a : b) * noon, seen);
  }
  skin *= mix(1.0, pow(tone, power), seen);

  float down = size.y - in2.y;
  float near = 1.0 - smoothstep(${f(K.gone[0])}, ${f(K.gone[1])}, dist);
#ifdef WORN
  // Rust, thickest under the wall's top edge, then under a seam; how far it runs is each plate's own.
  float eave = step(top - 1.5, row);
  float ran = hash(own + 29.0);
  float run = mix(${f(S.run[0])}, ${f(S.run[1])}, ran);
  vec2 p = q + vec2(house * 0.37 + ran * 7.0, house * 0.61 + ran * 13.0);
  float sum = ${f(S.weight)} * texture2D(${WEAR_SAMPLER}, p / vec2(${f(S.size[0])}, ${f(S.size[1])})).g + ${f(S.patchWeight)} * texture2D(${WEAR_SAMPLER}, p / ${f(S.patch)}).r
    + mix(${f(S.low)}, mix(${f(S.seam)}, ${f(S.top)}, eave) - ${f(S.kept)} * (1.0 - ran), 1.0 - smoothstep(0.0, run, down));
  float soft = 0.006 + 0.4 * px;
  float rust = cut(${f(S.from)}, sum, soft);
  skin = mix(skin, ${vec(RUST)} * mix(vec3(${f(K.night.rustDay)}), ${vec(K.night.rust)} * (paint.r > paint.b ? ${f(K.night.onPlum)} : 1.0), night) * mix(1.0, ${f(K.old)}, cut(${f(S.old)}, sum, soft)), rust * near);
  // The neons paint a wall in the one hue of its house, a rust on a navy one lilac: it keeps its own, as the bare brick does (\`wearLit\`).
  if (rust * near > 0.0) wearKeep(${vec(rgbOf(K.rust))}, rust * near, ${f(K.night.kept)});
#endif
  skin *= mix(1.0, pow(plateDrawn(in2, off, px), power), near);
#if defined(WORN) && !defined(WORN_LITE)
  if (gear > 0.5 && hash(own + 41.0) < ${f(K.cabinet.share)}) {
    vec2 half2 = vec2(${f(K.cabinet.half[0])}, ${f(K.cabinet.half[1])});
    vec2 c = in2 - size * vec2(0.5, 0.52);
    vec2 d = half2 - abs(c);
    vec2 s = half2 - abs(c - vec2(0.035, -0.05));
    float show = near * clear(0.2 / px);
    skin *= 1.0 - 0.55 * cut(0.0, min(s.x, s.y), px) * show;
    float body = cut(0.0, min(d.x, d.y), px);
    float line = max(1.0 - cut(0.014, min(d.x, d.y), px), span(c.x, 0.06, 0.075, px));
    float slits = step(c.x, 0.03) * step(-0.17, c.x) * step(0.05, c.y) * step(c.y, 0.25) * calm(cut(0.5, fract(c.y / 0.05), px / 0.05), 0.5, 0.025 / px);
    vec3 box = mix(vec3(dot(paint, vec3(0.3, 0.59, 0.11))), paint, 0.55) * ${f(K.cabinet.light)} * (1.0 - 0.6 * max(line * clear(0.03 / px), 0.7 * slits)) * (1.0 + 0.5 * cut(half2.y - 0.045, c.y, px));
    skin = mix(skin, box, body * show);
    wearBare *= 1.0 - body * show;
  }
#endif
  return skin;
}
`;
