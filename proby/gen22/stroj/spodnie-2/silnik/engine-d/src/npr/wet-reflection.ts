/**
 * What the wet street mirrors of the probe (ADR-0036, G-1126): the probe's glow over a haze cut,
 * in flat cel steps of brightness, the hue kept as the ratio of the channels (value scaling, as V
 * in HSV), and a dim reflection grey: water in the dark mirrors the overcast sky, colour only
 * where a neon or a sign is bright in it. Cut and stepped per channel, as before, the warm haze
 * over the city, (0.40, 0.25, 0.20), came out pure red (1/6, 0, 0): dark red puddles like blood.
 */

/** The probe's haze under this brightness is cut away: the sky's own glow mirrors nothing. */
export const WET_REFLECT_CUT = 0.18;
/** Steps of brightness in a unit (cel paint). */
export const WET_REFLECT_STEPS = 6;
/** Stepped brightness from which a reflection starts and ends taking its colour. */
export const WET_REFLECT_TINTED = [0.15, 0.5] as const;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The reflection the wet ground adds for a probe texel `rgb` (0..1 each), before strength and angle. */
export const wetReflection = (rgb: readonly [number, number, number]): [number, number, number] => {
  const v = Math.max(rgb[0], rgb[1], rgb[2]);
  const lit = Math.floor(Math.max(v - WET_REFLECT_CUT, 0) * WET_REFLECT_STEPS + 0.3) / WET_REFLECT_STEPS;
  const tint = smooth(WET_REFLECT_TINTED[0], WET_REFLECT_TINTED[1], lit);
  const k = 1 / Math.max(v, 1e-3);
  return [0, 1, 2].map((i) => lit * (1 + (rgb[i]! * k - 1) * tint)) as [number, number, number];
};

/** The same in GLSL: `wetReflection(raw)`. */
export const WET_REFLECTION_GLSL = /* glsl */ `
vec3 wetReflection(vec3 raw) {
  float v = max(raw.r, max(raw.g, raw.b));
  float lit = floor(max(v - ${WET_REFLECT_CUT.toFixed(2)}, 0.0) * ${WET_REFLECT_STEPS.toFixed(1)} + 0.3) / ${WET_REFLECT_STEPS.toFixed(1)};
  float tint = smoothstep(${WET_REFLECT_TINTED[0].toFixed(2)}, ${WET_REFLECT_TINTED[1].toFixed(2)}, lit);
  return lit * mix(vec3(1.0), raw / max(v, 0.001), tint);
}
`;
