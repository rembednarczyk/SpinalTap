import { FILM } from "./film-curve";
import { NEON_FIELD } from "./neon-field";
import { NEON_LOOK } from "./neon-look";

/**
 * The light of the neons on the street and in the mist over it (ADR-0143 P1d-2, `?look=neony`), from the grid the walls have
 * it from (`neon-field.ts`). The street takes one reading, in the walls' steps. The mist takes a few along the way to the
 * eye, off the grid's own mean over `NEON_FIELD.mist` metres: the vision marches 30 steps in a pass of its own and blurs
 * them, a mean this wide needs neither. After the vision's "vol" (`docs/plany/karta-wizji.md`, "Mgła barwna"); all in linear light.
 */

/** The define of every surface the mist lies before: all but the characters and what they hold. */
export const NEON_AIR = "NEON_AIR";
export const NEON_AIR_SAMPLER = "neonMist";

export const NEON_AIR_LOOK = {
  /** Readings on the way on a computer and on a phone, how far they go (m) and how they thin out with it. */
  steps: { full: 8, lite: 3 },
  far: 96,
  thin: 1.6,
  /** The vision's share of the light that a metre of the mist throws to the eye, by its mean density. */
  light: 0.0032 * 0.9,
  /** What the strong light by a sign is held back by. */
  held: 0.25,
  /** How high over the street the mist lies (m), and its share that does not thin out with the height. */
  high: 13,
  even: 0.25,
  /** The street: how much of the point lights' pools the grid's light takes the place of, and of their glints. */
  street: { gain: 1, pools: 0.75 },
  /** The vents' steam: the vision's share of the light round it, what holds it back, and its own violet. */
  steam: { light: 0.62, held: 0.35, own: "#6a5c90", least: 0.22 },
} as const;

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(6))));
const A = NEON_AIR_LOOK;
const F = NEON_FIELD;

export const NEON_AIR_GLSL = /* glsl */ `
#ifdef NEON_AIR
uniform highp sampler3D ${NEON_AIR_SAMPLER};
/** The street's height at the eye, the readings on the way, the mist's strength by night, 0. */
uniform vec4 neonAir;

/** The neons' light the mist between the eye and a place throws to the eye, linear. */
vec3 neonHaze(vec3 p, float dist) {
  vec3 ray = (p - cameraPosition) / max(dist, 0.001);
  float far = min(dist, ${f(A.far)});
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
    sum += l.rgb * (to - from) * lies / (1.0 + ${f(A.held)} * l.a);
    from = to;
  }
  return sum * ${f(A.light)} * neonAir.z;
}
#endif
`;

/** Before the point lights: the street has their light from the grid. */
export const NEON_STREET_LAMP_GLSL = `
#if defined(NEON) && defined(MAP_GROUND)
    lamp *= 1.0 - ${f(A.street.pools)} * neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
#endif`;

/** The street in the neons' light, before the haze. */
export const NEON_STREET_GLSL = /* glsl */ `#if defined(NEON) && defined(MAP_GROUND)
  color = neonWall(color, albedo, neonAround(vWorldPos + n * ${f(NEON_LOOK.off)}) * ${f(A.street.gain)}, neonKnown(vWorldPos) * clamp(selfLit * 2.0 - 1.0, 0.0, 1.0));
#endif
`;

/** The mist over whatever is there, after the haze. */
export const NEON_MIST_GLSL = /* glsl */ `#ifdef NEON_AIR
  color = pow(pow(max(color, 0.0), vec3(${f(FILM.gamma)})) + neonHaze(vWorldPos, dist), vec3(${f(1 / FILM.gamma)}));
#endif
`;
