import { Color3 } from "../babylon";

/**
 * The colour of the vision's film (ADR-0143 P1d-1, `docs/plany/karta-wizji.md`): its toe, curve, S, saturation and the
 * plum of its shadows, channel by channel as the vision has them. The brightness is anchored: the dusk (P1b) decides how
 * dark the street is, so up to `anchor[0]` a pixel keeps its own, and from there on it follows the vision's curve, laid
 * between that and the vision's own crossing, `anchor[1]`. The curve only rises, so what was in the shadow stays in it.
 */
export const FILM = {
  gamma: 2.2,
  luma: [0.27, 0.62, 0.11],
  saturation: 1.1,
  /** The toe `l / (l + toe)`. */
  toe: 0.017,
  /** `x (a x + b) / (x (c x + d) + e)`. */
  curve: [2.35, 0.1, 2.15, 0.72, 0.13],
  /** The share of `3x² - 2x³` over the curve. */
  s: 0.3,
  /** In linear light: the shadows' edge (0.2 on the screen before the grade) and where the vision's curve crosses its input. */
  anchor: [0.03, 0.1008],
  shadow: { tint: [0.96, 0.94, 1.1], add: "#14102c", share: 0.05, until: 0.3 },
  light: { tint: [1.04, 0.985, 1], from: 0.35, to: 0.9 },
} as const;

type Rgb = readonly [number, number, number];
const luma = (c: Rgb): number => c[0] * FILM.luma[0] + c[1] * FILM.luma[1] + c[2] * FILM.luma[2];
const each = (c: Rgb, of: (x: number, i: number) => number): Rgb => [of(c[0], 0), of(c[1], 1), of(c[2], 2)];
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
const smooth = (from: number, to: number, x: number): number => {
  const t = clamp01((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** The vision's curve on a channel already through the toe, linear in and out. */
const curve = (x: number): number => {
  const [a, b, c, d, e] = FILM.curve;
  const y = clamp01((x * (a * x + b)) / (x * (c * x + d) + e));
  return y + (y * y * (3 - 2 * y) - y) * FILM.s;
};
/** The vision's brightness of a grey of brightness `l`. */
const grey = (l: number): number => curve((l * l) / (l + FILM.toe));

const [FROM, TO] = FILM.anchor;
/** What lays the vision's curve between the two anchors: brightness = gain * grey + lift. */
export const FILM_LAY = ((): { readonly gain: number; readonly lift: number } => {
  const gain = (TO - FROM) / (grey(TO) - grey(FROM));
  return { gain, lift: FROM - gain * grey(FROM) };
})();

const ADD = Color3.FromHexString(FILM.shadow.add);
/** The plum added to the shadows, in linear light. */
const PLUM = each([ADD.r, ADD.g, ADD.b], (x) => x ** FILM.gamma * FILM.shadow.share);

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;

/** `film(rgb)`: a colour of the screen as the vision's film shows it. The same steps as `filmed`. */
export const FILM_GLSL = /* glsl */ `
float filmLuma(vec3 c) {
  return dot(c, ${vec3(FILM.luma)});
}

vec3 filmCurve(vec3 x) {
  vec3 y = clamp((x * (${f(FILM.curve[0])} * x + ${f(FILM.curve[1])})) / (x * (${f(FILM.curve[2])} * x + ${f(FILM.curve[3])}) + ${f(FILM.curve[4])}), 0.0, 1.0);
  return mix(y, y * y * (3.0 - 2.0 * y), ${f(FILM.s)});
}

vec3 film(vec3 screen) {
  vec3 c = pow(max(screen, 0.0), vec3(${f(FILM.gamma)}));
  float l = filmLuma(c);
  float bright = l > ${f(FROM)} ? ${f(FILM_LAY.gain)} * filmCurve(vec3(l * l / (l + ${f(FILM.toe)}))).x + ${f(FILM_LAY.lift)} : l;
  c = max(mix(vec3(l), c, ${f(FILM.saturation)}), 0.0);
  c = filmCurve(c * l / (l + ${f(FILM.toe)}));
  c *= bright / max(filmLuma(c), 0.00001);
  c = mix(c, c * ${vec3(FILM.shadow.tint)} + ${vec3(PLUM)}, 1.0 - smoothstep(0.0, ${f(FILM.shadow.until)}, bright));
  c = mix(c, c * ${vec3(FILM.light.tint)}, smoothstep(${f(FILM.light.from)}, ${f(FILM.light.to)}, bright));
  return pow(clamp(c, 0.0, 1.0), vec3(${f(1 / FILM.gamma)}));
}
`;

/** The same on the CPU, for the colours the passes after the paint are handed (the haze in the far ink). */
export const filmed = (screen: Rgb): Rgb => {
  const lin = each(screen, (x) => Math.max(x, 0) ** FILM.gamma);
  const l = luma(lin);
  const bright = l > FROM ? FILM_LAY.gain * grey(l) + FILM_LAY.lift : l;
  let c = each(lin, (x) => curve((Math.max(l + (x - l) * FILM.saturation, 0) * l) / (l + FILM.toe)));
  const up = bright / Math.max(luma(c), 0.00001);
  const dark = 1 - smooth(0, FILM.shadow.until, bright);
  const light = smooth(FILM.light.from, FILM.light.to, bright);
  c = each(c, (x, i) => {
    const y = x * up;
    const shaded = y + (y * FILM.shadow.tint[i as 0 | 1 | 2] + PLUM[i as 0 | 1 | 2] - y) * dark;
    return shaded * (1 + (FILM.light.tint[i as 0 | 1 | 2] - 1) * light);
  });
  return each(c, (x) => clamp01(x) ** (1 / FILM.gamma));
};

/** A colour of the light rig through the film, as a hex colour again. */
export const filmedHex = (hex: string): string => {
  const c = Color3.FromHexString(hex);
  return new Color3(...filmed([c.r, c.g, c.b])).toHexString();
};
