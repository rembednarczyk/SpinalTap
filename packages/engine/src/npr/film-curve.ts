import { Color3 } from "../babylon";

/**
 * The colour of the vision's film (ADR-0143 P1d-1, `docs/plany/karta-wizji.md`): its toe, curve, S, saturation and the
 * plum of its shadows. The brightness is anchored: the dusk (P1b) decides how dark the street is, so up to `anchor[0]` a
 * pixel keeps its own, and from there on it follows the vision's curve, laid between that and the vision's own crossing,
 * `anchor[1]`. The curve only rises, so what was in the shadow stays in it. In the dark the curve goes channel by channel,
 * as the vision has it, and deepens the colours; the lights keep the hue the district gives them, or an orange window
 * would turn yellow.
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
  /** In linear light: three times the brightness that counts as shadow (0.12 on the screen, 0.0095 here), and where the vision's curve crosses its input. */
  anchor: [0.03, 0.1008],
  /** Brightness from which a colour keeps its own hue, and from which it is all its own. */
  hue: [0.1, 0.3],
  shadow: { tint: [0.96, 0.94, 1.1], add: "#14102c", share: 0.05, until: 0.3 },
  light: { tint: [1.04, 0.985, 1], from: 0.35, to: 0.9 },
  /**
   * The picture's darker rim: how much of the light goes, from and to which way out (the corner is at 0.89), wider than
   * high. Only of the light over `anchor[0]`: the vision's street is bright enough to lose some shadow there, the dusk's is not.
   */
  rim: { share: 0.5, from: 0.3, to: 1.05, out: [1.2, 1.32] },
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
/** The vision's tint of the shadows at an unchanged brightness: the dusk's own is dark enough, and a figure stands out against it. */
const SHADE = each(FILM.shadow.tint, (x) => x / luma(FILM.shadow.tint));
/** The plum added to the shadows, in linear light. */
const PLUM = each([ADD.r, ADD.g, ADD.b], (x) => x ** FILM.gamma * FILM.shadow.share);

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;

/** `film(rgb, light)`: a colour of the screen as the vision's film shows it, with `filmRim(uv)` of its light. The same steps as `filmed`. */
export const FILM_GLSL = /* glsl */ `
float filmLuma(vec3 c) {
  return dot(c, ${vec3(FILM.luma)});
}

vec3 filmCurve(vec3 x) {
  vec3 y = clamp((x * (${f(FILM.curve[0])} * x + ${f(FILM.curve[1])})) / (x * (${f(FILM.curve[2])} * x + ${f(FILM.curve[3])}) + ${f(FILM.curve[4])}), 0.0, 1.0);
  return mix(y, y * y * (3.0 - 2.0 * y), ${f(FILM.s)});
}

/** The light left at a place of the picture, uv 0..1. */
float filmRim(vec2 uv) {
  return 1.0 - ${f(FILM.rim.share)} * smoothstep(${f(FILM.rim.from)}, ${f(FILM.rim.to)}, length((uv - 0.5) * vec2(${FILM.rim.out.map(f).join(", ")})));
}

vec3 film(vec3 screen, float light) {
  vec3 c = pow(max(screen, 0.0), vec3(${f(FILM.gamma)}));
  float l = filmLuma(c);
  float lit = l > ${f(FROM)} ? mix(${f(FROM)}, l, light) : l;
  c *= lit / max(l, 0.00001);
  l = lit;
  float bright = l > ${f(FROM)} ? ${f(FILM_LAY.gain)} * filmCurve(vec3(l * l / (l + ${f(FILM.toe)}))).x + ${f(FILM_LAY.lift)} : l;
  vec3 own = max(mix(vec3(l), c, ${f(FILM.saturation)}), 0.0);
  c = filmCurve(own * l / (l + ${f(FILM.toe)}));
  c = mix(c * bright / max(filmLuma(c), 0.00001), own * bright / max(l, 0.00001), smoothstep(${f(FILM.hue[0])}, ${f(FILM.hue[1])}, bright));
  c /= max(max(c.r, max(c.g, c.b)), 1.0);
  c = mix(c, c * ${vec3(SHADE)} + ${vec3(PLUM)}, 1.0 - smoothstep(0.0, ${f(FILM.shadow.until)}, bright));
  c = mix(c, c * ${vec3(FILM.light.tint)}, smoothstep(${f(FILM.light.from)}, ${f(FILM.light.to)}, bright));
  return pow(clamp(c, 0.0, 1.0), vec3(${f(1 / FILM.gamma)}));
}
`;

/** The same on the CPU in the middle of the picture, for the colours the passes after the paint are handed (the haze in the far ink). */
export const filmed = (screen: Rgb): Rgb => {
  const lin = each(screen, (x) => Math.max(x, 0) ** FILM.gamma);
  const l = luma(lin);
  const bright = l > FROM ? FILM_LAY.gain * grey(l) + FILM_LAY.lift : l;
  const own = each(lin, (x) => Math.max(l + (x - l) * FILM.saturation, 0));
  const deep = each(own, (x) => curve((x * l) / (l + FILM.toe)));
  const [up, plain] = [bright / Math.max(luma(deep), 0.00001), bright / Math.max(l, 0.00001)];
  const keep = smooth(FILM.hue[0], FILM.hue[1], bright);
  const mixed = each(deep, (x, i) => x * up + ((own[i] as number) * plain - x * up) * keep);
  // Over the top of the screen a colour gives up brightness, not hue.
  const over = Math.max(...mixed, 1);
  const dark = 1 - smooth(0, FILM.shadow.until, bright);
  const light = smooth(FILM.light.from, FILM.light.to, bright);
  const c = each(mixed, (x, i) => {
    const y = x / over;
    const shaded = y + (y * SHADE[i as 0 | 1 | 2] + PLUM[i as 0 | 1 | 2] - y) * dark;
    return shaded * (1 + (FILM.light.tint[i as 0 | 1 | 2] - 1) * light);
  });
  return each(c, (x) => clamp01(x) ** (1 / FILM.gamma));
};

/** A colour of the light rig through the film, as a hex colour again. */
export const filmedHex = (hex: string): string => {
  const c = Color3.FromHexString(hex);
  return new Color3(...filmed([c.r, c.g, c.b])).toHexString();
};
