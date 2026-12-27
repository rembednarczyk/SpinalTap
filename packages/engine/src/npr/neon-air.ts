import { FILM, SEEN } from "./film-curve";
import { NEON_FIELD } from "./neon-field";
import { NEON_LOOK, hueOf } from "./neon-look";

/**
 * The light of the neons on the street and in the mist over it (ADR-0143 P1d-2, `?look=neony`), from the grid the walls have
 * it from (`neon-field.ts`). The street takes one reading, in the walls' steps. The mist takes a few along the way to the
 * eye, off the grid's own mean over `NEON_FIELD.mist` metres: the vision marches 30 steps in a pass of its own and blurs
 * them, a mean this wide needs neither. After the vision's "vol" (`docs/plany/karta-wizji.md`, "Mgła barwna"); all in linear light.
 */

/** The define of every surface the mist lies before: all but the characters and what they hold. */
export const NEON_AIR = "NEON_AIR";
export const NEON_AIR_SAMPLER = "neonMist";
/** The light on the street from above (`NeonField.street`). */
export const NEON_STREET_SAMPLER = "neonOnStreet";

export const NEON_AIR_LOOK = {
  /** Readings on the way on a computer and on a phone, how far they go (m) and how they thin out with it. */
  steps: { full: 8, lite: 4 },
  far: 96,
  thin: 1.6,
  /** The vision's share of the light that a metre of the mist throws to the eye (its density is in the grid's mean, `mistDensity`); the game's lamps are a quarter as strong as the vision's or less. */
  light: 0.0032 * 35,
  /** It comes in over these metres from the eye: what is near stands clear of it, or the lamps wash the walls out. */
  near: [10, 50],
  /** What the strong light by a sign is held back by. */
  held: 3,
  /** How much clearer its colour is than the mix of all the light on the way. */
  clear: 1.4,
  /** How high over the street the mist lies (m), and its share that does not thin out with the height. */
  high: 13,
  even: 0.25,
  /**
   * The street: its light over the walls' before the steps and after them, how much clearer its hues are than the mix and how much of them is plain white, how light it lies between the lights (its brightness times `dark`, less and less of it by `knee`: the point lights' pools go flat; `under` of it goes in full light, whose colour the wet stone shows) and how much of that goes over to the night's `violet`, how much of the point lights' pools and of their glints it takes the place of, and
   * the vision's granite, whose colour the wet street throws `film` of the light back in, by how light the paint there is of the mean.
   */
  street: { gain: 1, strong: 0.48, clear: 0.95, pale: 0.04, dark: 1.8, knee: 11, under: 0.6, violet: "#2b1f58", night: 1, pools: 0.85, glints: 0.85, stone: "#6c6a72", film: 0.75, mean: 0.12, vary: [0.5, 1.5] },
  /** The vents' steam: the vision's share of the light round it, what holds it back, its own violet, and how much of what is behind it a puff hides. */
  steam: { light: 0.62, held: 0.35, own: "#6a5c90", least: 0.22, over: 0.4 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const vec3 = (hex: string): string => `vec3(${[1, 3, 5].map((i) => f(parseInt(hex.slice(i, i + 2), 16) / 255)).join(", ")})`;
const vec3s = (c: readonly number[]): string => `vec3(${c.map(f).join(", ")})`;
const A = NEON_AIR_LOOK;
const F = NEON_FIELD;

export const NEON_AIR_GLSL = /* glsl */ `
#if defined(NEON) && defined(MAP_GROUND)
uniform sampler2D ${NEON_STREET_SAMPLER};
/** The light on the street at a place of it, linear. */
vec4 neonOnGround(vec2 at) {
  vec4 l = texture2D(${NEON_STREET_SAMPLER}, at * ${f(1 / F.size)});
  return l * l * ${f(F.most)};
}

/** The street's colour with the neons' light \`l\` on it, in the walls' steps; paint = its own, known = \`neonKnown\` by night. */
vec3 neonStreet(vec3 color, vec3 paint, vec4 l, float known) {
  float light = l.a * ${f(A.street.gain)};
  float px = min(${f(NEON_LOOK.soft)} * fwidth(light), 0.5 * light);
  float steps = ${NEON_LOOK.steps.map(([from, more]) => `${f(more)} * neonStep(light, ${f(from)}, px)`).join(" + ")};
  vec3 hue = pow(l.rgb / max(max(l.r, max(l.g, l.b)), 0.0001), vec3(${f(A.street.clear)}));
  hue = mix(hue, vec3(0.8), ${f(A.street.pale)});
  vec3 own = pow(paint, vec3(${f(FILM.gamma)})) * hue;
  float seen = dot(color, ${vec3s(SEEN)}) * ${f(A.street.dark)};
  vec3 dark = mix(color, mix(color * ${f(A.street.dark)}, ${hueOf(A.street.violet)} * seen, ${f(A.street.night)}) / (1.0 + ${f(A.street.knee)} * seen), known);
  dark *= 1.0 - ${f(A.street.under)} * smoothstep(0.0, 1.0, light) * known;
  vec3 lit = pow(max(dark, 0.0), vec3(${f(FILM.gamma)})) + own * mix(light / (1.0 + 0.3 * light) * ${f(NEON_LOOK.even)}, steps, ${f(NEON_LOOK.stepped)}) * ${f(A.street.strong)} * known;
  return pow(lit, vec3(${f(1 / FILM.gamma)}));
}
#endif
#ifdef NEON_AIR
uniform highp sampler3D ${NEON_AIR_SAMPLER};
/** The street's height at the eye, the readings on the way, the mist's strength by night, how far the light in it is known (m). */
uniform vec4 neonAir;

/** The neons' light the mist between the eye and a place throws to the eye, linear. */
vec3 neonHaze(vec3 p, float dist) {
  vec3 ray = (p - cameraPosition) / max(dist, 0.001);
  float far = min(dist, neonAir.w);
  vec3 sum = vec3(0.0);
  float from = 0.0;
  for (int i = 0; i < ${A.steps.full}; i++) {
    if (float(i) >= neonAir.y) break;
    float to = far * pow((float(i) + 1.0) / neonAir.y, ${f(A.thin)});
    vec3 a = cameraPosition + ray * (0.5 * (from + to));
    vec4 l = texture(${NEON_AIR_SAMPLER}, a * vec3(${f(1 / F.size)}, ${f(1 / F.tall)}, ${f(1 / F.size)}));
    l *= l * ${f(F.most)};
    float high = a.y - neonAir.x;
    float lies = (${f(A.even)} + ${f(1 - A.even)} * exp(-max(high, 0.0) / ${f(A.high)})) * (1.0 - smoothstep(${f(F.tall - F.under - F.rise - 8)}, ${f(F.tall - F.under - F.rise - 2)}, high));
    sum += l.rgb * (to - from) * lies * smoothstep(${f(A.near[0])}, ${f(A.near[1])}, 0.5 * (from + to)) / (1.0 + ${f(A.held)} * l.a);
    from = to;
  }
  float top = max(max(sum.r, max(sum.g, sum.b)), 0.0001);
  return pow(sum / top, vec3(${f(A.clear)})) * top * ${f(A.light)} * neonAir.z;
}
#endif
`;

/** Before the point lights: the street has their light from the grid. */
export const NEON_STREET_LAMP_GLSL = `
#if defined(NEON) && defined(MAP_GROUND)
    lamp *= 1.0 - ${f(A.street.pools)} * neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
#endif`;

/** After the point lights: their glints on the street are the grid's as well. */
export const NEON_GLINT_GLSL = /* glsl */ `#if defined(NEON) && defined(MAP_GROUND)
  spec *= 1.0 - ${f(A.street.glints)} * neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
#endif
`;

/** The street in the neons' light, before the haze. */
export const NEON_STREET_GLSL = /* glsl */ `#if defined(NEON) && defined(MAP_GROUND)
  vec3 stone = ${vec3(A.street.stone)} * clamp(dot(albedo, ${`vec3(${SEEN.map(f).join(", ")})`}) / ${f(A.street.mean)}, ${A.street.vary.map(f).join(", ")});
  color = neonStreet(color, mix(albedo, stone, ${f(A.street.film)} * wetness), neonOnGround(vWorldPos.xz), neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
#endif
`;

/** The mist over whatever is there, after the haze. */
export const NEON_MIST_GLSL = /* glsl */ `#ifdef NEON_AIR
  color = pow(pow(max(color, 0.0), vec3(${f(FILM.gamma)})) + neonHaze(vWorldPos, dist), vec3(${f(1 / FILM.gamma)}));
#endif
`;
