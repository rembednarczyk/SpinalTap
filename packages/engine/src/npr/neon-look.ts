import { FILM, SEEN } from "./film-curve";
import { NEON_FIELD } from "./neon-field";

/**
 * The light of the neons on the walls (ADR-0143 P1d-2, `?look=neony`), compiled into the facades with NEON: one reading of
 * the light in the air (`neon-field.ts`) at a pixel of a wall. The vision's four steps of light (`docs/plany/karta-wizji.md`,
 * "Światło neonów na powierzchniach"), its share that leaves a wall its own paint, and its lighter stucco. The vision holds
 * linear light, the game the screen's values, so the light is added in linear light.
 */

/** The define of the facades' program. */
export const NEON = "NEON";
export const NEON_SAMPLER = "neonField";

export const NEON_LOOK = {
  /** Metres before the wall the light is read at. */
  off: 0.42,
  /** How square to the wall the light falls on the average: the grid keeps no direction. */
  fall: 0.75,
  /** The steps: where each begins and what it adds; half the width of its edge is this share of it, and this many pixels at the least. */
  steps: [[0.18, 0.06], [0.46, 0.24], [1.18, 0.46], [3.4, 0.8]],
  edge: 0.08,
  soft: 2.5,
  /** How much of the light is in the steps; the rest goes on evenly, `even` strong. */
  stepped: 0.84,
  even: 0.55,
  /** All of it over the vision's. */
  gain: 1.15,
  /** The light's colour goes over to this pale one by `pale`, and `own` of it shows a wall its own paint. */
  white: [0.8, 0.74, 0.78],
  pale: 0.2,
  own: 0.3,
  /** Between the lights a wall is left this much of the dusk's cold grey: it keeps its own colour, only darker. */
  cold: 0.25,
  /**
   * The vision's shade: plum, navy on a wall of a cold paint (its green over its red, from and from which on wholly) and rust
   * on a warm one (red over green). It turns the hue of what is under these brightnesses by `share`, as bright as it was.
   */
  shade: { plum: "#443c66", navy: "#344668", rust: "#5a3c56", cold: [1, 1.08], warm: [1.03, 1.2], from: 0.1, to: 0.34, share: 0.8 },
  /** The light of the lit sky in that shade, over a wall's own paint, in linear light: the vision has 0.25 of it. */
  sky: 0.3,
  /** The dusk brings a pastel wall down to a mid tone; the neons light it as much brighter than that as this power of it, or a pale front would blaze. */
  pastel: 0.7,
  /** The stucco at night over the wall: a trim, and the lintels, sills and jambs drawn round the windows, so wide (m). */
  trim: 1.35,
  frame: 0.13,
  /** The light of a wall's own shop fronts goes up to the third floor, so many metres over the ground floor, and this strong. */
  spill: { reach: 9, gain: 1 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const vec3 = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const L = NEON_LOOK;
const F = NEON_FIELD;
const EYE = vec3(SEEN);
/** A colour as linear light. */
const linear = (hex: string): string => vec3([1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** FILM.gamma));
/** A colour of the shade as the screen has it, its strongest part at 1. */
const shade = (hex: string): string => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return vec3(c.map((x) => x / Math.max(...c)));
};

export const NEON_GLSL = /* glsl */ `
#ifdef NEON
uniform highp sampler3D ${NEON_SAMPLER};
/** The eye's x, the middle of the grid's height, the eye's z, and how much of the light has come up. */
uniform vec4 neonAt;

/** How much of the light in the air is known at a place, 0..1. */
float neonKnown(vec3 p) {
  vec3 d = abs(p - neonAt.xyz);
  return neonAt.w * (1.0 - smoothstep(${F.fade.map(f).join(", ")}, max(d.x, d.z))) * (1.0 - smoothstep(${f(F.tall / 2 - 5)}, ${f(F.tall / 2 - 1)}, d.y));
}

/** The light in the air at a place, linear: its colour times its strength, and its strength. */
vec4 neonAround(vec3 p) {
  vec4 l = texture(${NEON_SAMPLER}, p * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)}));
  return l * l * ${f(F.most)};
}

/** The lighter stucco of a front at night: a trim, and a frame round every window that has none of its own. */
float neonStucco(vec2 q, vec2 meta, vec3 n, float dist) {
  if (abs(n.y) > 0.5) return 0.0;
  float storey; float bay; float style; float shop; float seed;
  facadeDecode(meta, storey, bay, style, shop, seed);
  // Without windows as well are an attic, a gable, a tower: their seed lies further on in its bin (PLAIN_WALL).
  if (style + shop < 0.5) return fract(fract(meta.y) * 256.0) < 0.65 ? 1.0 : 0.0;
  if (style > 3.5 || storey < 0.05 || q.y < storey * 1.25 || bay < 0.05) return 0.0;
  float ground = storey * 1.25;
  float u = fract(q.x / bay);
  float fy = fract((q.y - ground) / storey);
  float wide = ${f(L.frame)};
  float framed = facadeWindow(style, 0.5 + sign(u - 0.5) * max(abs(u - 0.5) - wide / bay, 0.0), clamp(fy + sign(0.52 - fy) * min(wide / storey, abs(0.52 - fy)), 0.0, 1.0));
  return framed * (1.0 - facadeWindow(style, u, fy)) * (1.0 - smoothstep(50.0, 130.0, dist));
}

/** One step of light with a soft edge. */
float neonStep(float light, float from, float px) {
  float w = max(${f(L.edge)} * from, px);
  return smoothstep(from - w, from + w, light);
}

/** A wall's colour with the neons' light on it; paint = the wall's own, not dimmed by the dusk, known = \`neonKnown\` by night. */
vec3 neonWall(vec3 color, vec3 paint, vec3 p, vec3 n, float known) {
  vec4 l = neonAround(p + n * ${f(L.off)});
  float light = l.a * ${f(L.fall)};
  float px = min(${f(L.soft)} * fwidth(light), 0.5 * light);
#if defined(PAINTED)
  light *= 1.0 + 0.8 * brushEdge;
#endif
  float steps = ${L.steps.map(([from, more]) => `${f(more)} * neonStep(light, ${f(from)}, px)`).join(" + ")};
  float even = light / (1.0 + 0.3 * light);
  vec3 hue = l.rgb / max(max(l.r, max(l.g, l.b)), 0.0001);
  hue = mix(hue, ${vec3(L.white)}, ${f(L.pale)});
  vec3 own = pow(paint, vec3(${f(FILM.gamma)}));
  vec3 sky = own * ${linear(L.shade.plum)} * ${f(L.sky)};
  own = mix(own * hue, own * dot(hue, vec3(0.3, 0.5, 0.2)) * 1.15, ${f(L.own)});
  vec3 lit = pow(max(color, 0.0), vec3(${f(FILM.gamma)})) + own * mix(even * ${f(L.even)}, steps, ${f(L.stepped)}) * ${f(L.gain)} * known + sky * known;
  return pow(lit, vec3(${f(1 / FILM.gamma)}));
}

/** A wall's shade between the lights: its hue turned to the plum, the navy or the rust its paint asks for. */
vec3 neonShade(vec3 color, vec3 paint, float known) {
  float l = dot(color, ${EYE});
  float warmth = paint.r / max(paint.g, 0.001);
  vec3 hue = mix(${shade(L.shade.plum)}, ${shade(L.shade.navy)}, smoothstep(${L.shade.cold.map(f).join(", ")}, 1.0 / max(warmth, 0.001)));
  hue = color * mix(hue, ${shade(L.shade.rust)}, smoothstep(${L.shade.warm.map(f).join(", ")}, warmth));
  hue *= l / max(dot(hue, ${EYE}), 0.0001);
  return mix(color, hue, ${f(L.shade.share)} * known * (1.0 - smoothstep(${f(L.shade.from)}, ${f(L.shade.to)}, l)));
}
#endif
`;

/** Round the dusk's own paint, which darkens the pastels: \`before\` keeps how much, \`after\` has the stucco. */
export const NEON_PAINT_GLSL = {
  before: `#ifdef NEON
  float neonNight = clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
  float neonDim = dot(albedo, ${EYE});
#endif
`,
  after: `#ifdef NEON
  neonDim /= max(dot(albedo, ${EYE}), 0.001);
  albedo *= 1.0 + ${f(L.trim - 1)} * neonNight * neonStucco(vUV, vUV2, n, dist);
#endif
`,
} as const;

/** After the light of the shop fronts, before the brush's shade: the wall without its panes; a roof has none of it. */
export const NEON_MAIN_GLSL = /* glsl */ `#ifdef NEON
  if (abs(n.y) < 0.5) {
    float known = neonKnown(vWorldPos) * neonNight;
    vec3 wall = neonWall(neonShade(color, albedo, known), min(albedo * pow(neonDim, ${f(L.pastel)}), vec3(1.0)), vWorldPos, n, known);
    color = mix(wall, color, glass.a);
  }
#endif
`;

/** How much of the dusk's grey is left on a wall, as GLSL. */
export const NEON_COLD = f(L.cold);

/** How much of a shop front's light is left up its wall, as GLSL. */
export const NEON_SPILL = `${f(L.spill.gain)} * pow(1.0 - clamp((q.y - ground + 0.6) / ${f(L.spill.reach)}, 0.0, 1.0), 2.0)`;
