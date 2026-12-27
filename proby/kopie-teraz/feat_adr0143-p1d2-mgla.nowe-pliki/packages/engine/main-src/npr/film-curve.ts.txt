/**
 * The colour of the vision's film (ADR-0143 P1d-1, `docs/plany/karta-wizji.md`): its toe, curve, S and saturation, and the
 * plum of its shadows. The brightness is anchored: the dusk (P1b) decides how dark the street is, so up to `anchor[0]` a
 * pixel keeps its own, and from there on it follows the vision's curve, laid between that and the vision's own crossing,
 * `anchor[1]`; only the near black is lifted a little (`shadow.floor`), far under what counts as shadow, so that a floor of
 * a house in the dark is not a hole. The curve only rises, so what was in the shadow stays in it. In the middle tones the
 * curve goes channel by channel, as the vision has it, and deepens the colours. The lights keep the hue the district gives
 * them, or an orange window would turn yellow, and the shadows theirs, or the dusk's cold grey would turn navy blue: they
 * lean to the plum of the district's own ambient light (`filmShade`) instead.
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
  /** Brightness up to which a shadow keeps its own as well, and from which the curve deepens it. */
  deep: [0.01, 0.05],
  shadow: {
    /** What makes plum of a district's ambient light, a factor: Krakowskie's violet leans to red, the old town's teal stays cold. */
    lean: [1.25, 0.95, 1],
    /** How far a shadow goes over to it, and between which brightnesses of the screen it comes to do so less and less. */
    share: 0.6,
    /** Metres from which a shadow keeps its haze's navy instead, to which, and the share left there: a whole town in plum turned pink. */
    far: [60, 160, 0.05],
    until: [0.15, 0.35],
    /** A green or a rusty shadow has a colour of its own: how far blue is under the strongest channel where it begins to keep it, and where it is all its own. */
    warm: [-0.1, 0.15],
    /** What the black is lifted to, and from which brightness of the screen on nothing is lifted. */
    floor: [0.028, 0.06],
  },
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

/** The eye's brightness of a colour of the screen: what the shadows are measured by, so their hue turns and their share of the picture does not. */
export const SEEN = [0.2126, 0.7152, 0.0722] as const;
const seen = (c: Rgb): number => c[0] * SEEN[0] + c[1] * SEEN[1] + c[2] * SEEN[2];

/**
 * `#rrggbb` as channels 0..1 and back, by hand: the dusk's look reads this module, and the scan's makers load the dusk's
 * in plain Node, where Babylon does not load (`tools/code-health/test/scan-loads.test.ts`).
 */
const ofHex = (hex: string): Rgb => each([1, 3, 5], (i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const toHex = (c: Rgb): string => `#${each(c, (x) => Math.round(x * 255)).map((x) => x.toString(16).padStart(2, "0")).join("").toUpperCase()}`;

/** The hue the shadows of a district lean to, at brightness 1, in the screen's values: that of its ambient light, turned to plum. */
export const filmShade = (ambient: string): Rgb => {
  const c = each(ofHex(ambient), (x, i) => Math.max(x, 0.02) * (FILM.shadow.lean[i] as number));
  return each(c, (x) => x / seen(c));
};

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;

/** `film(rgb, light)`: a colour of the screen as the vision's film shows it, with `filmRim(uv)` of its light. The same steps as `filmed`. */
export const FILM_GLSL = /* glsl */ `
/** The hue of the district's shadows (\`filmShade\`). */
uniform vec3 filmTone;
/** How far off the pixel is, 0..1 (\`FILM.shadow.far\`). */
float filmFar = 0.0;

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
  c = mix(c * bright / max(filmLuma(c), 0.00001), own * bright / max(l, 0.00001), max(smoothstep(${f(FILM.hue[0])}, ${f(FILM.hue[1])}, bright), 1.0 - smoothstep(${FILM.deep.map(f).join(", ")}, bright)));
  c /= max(max(c.r, max(c.g, c.b)), 1.0);
  c = mix(c, c * ${vec3(FILM.light.tint)}, smoothstep(${f(FILM.light.from)}, ${f(FILM.light.to)}, bright));
  c = pow(clamp(c, 0.0, 1.0), vec3(${f(1 / FILM.gamma)}));
  l = dot(c, ${vec3(SEEN)});
  float cold = 1.0 - smoothstep(${FILM.shadow.warm.map(f).join(", ")}, 1.0 - c.b / max(max(c.r, c.g), 0.001));
  c = mix(c, l * filmTone, mix(${f(FILM.shadow.share)}, ${f(FILM.shadow.far[2])}, filmFar) * cold * (1.0 - smoothstep(${FILM.shadow.until.map(f).join(", ")}, l)));
  float black = max(1.0 - l * ${f(1 / FILM.shadow.floor[1])}, 0.0);
  return min(c + filmTone * ${f(FILM.shadow.floor[0])} * black * black, 1.0);
}
`;

/** The same on the CPU in the middle of the picture and near by, for the colours the passes after the paint are handed (the haze in the far ink). */
export const filmed = (screen: Rgb, shade: Rgb): Rgb => {
  const lin = each(screen, (x) => Math.max(x, 0) ** FILM.gamma);
  const l = luma(lin);
  const bright = l > FROM ? FILM_LAY.gain * grey(l) + FILM_LAY.lift : l;
  const own = each(lin, (x) => Math.max(l + (x - l) * FILM.saturation, 0));
  const deep = each(own, (x) => curve((x * l) / (l + FILM.toe)));
  const [up, plain] = [bright / Math.max(luma(deep), 0.00001), bright / Math.max(l, 0.00001)];
  const keep = Math.max(smooth(FILM.hue[0], FILM.hue[1], bright), 1 - smooth(FILM.deep[0], FILM.deep[1], bright));
  const mixed = each(deep, (x, i) => x * up + ((own[i] as number) * plain - x * up) * keep);
  // Over the top of the screen a colour gives up brightness, not hue.
  const over = Math.max(...mixed, 1);
  const shown = each(mixed, (x) => x / over);
  const light = smooth(FILM.light.from, FILM.light.to, bright);
  const c = each(shown, (x, i) => clamp01(x * (1 + ((FILM.light.tint[i] as number) - 1) * light)) ** (1 / FILM.gamma));
  const { share, until, warm, floor } = FILM.shadow;
  const s = seen(c);
  const lean = share * (1 - smooth(warm[0], warm[1], 1 - c[2] / Math.max(c[0], c[1], 0.001))) * (1 - smooth(until[0], until[1], s));
  const black = Math.max(1 - s / floor[1], 0);
  return each(c, (x, i) => Math.min(x + (s * (shade[i] as number) - x) * lean + (shade[i] as number) * floor[0] * black * black, 1));
};

/** A colour of the light rig through the film, as a hex colour again. */
export const filmedHex = (hex: string, ambient: string): string => toHex(filmed(ofHex(hex), filmShade(ambient)));
