/** The figures' own shadow on the sheet shading begins this much further behind what casts it, in the map's depth: a head's or a tie's on the chest under it fell in crumbs. */
const OWN_BIAS = "0.0012";

/**
 * Along the sun a surface runs deeper over the texels the filter reads, the more so the flatter the sun falls on it: past the bias it stood in its own shadow, in crumbs on a
 * smooth thigh (G-2401). So many texels' depth is let go: two and the corner between them that the filter reads, and one for the bend of the surface. What stands off
 * it by a hand's width still casts there on the map of 2048, for along so flat a light it is a metre before it; on the one of 1024 it takes some 21 cm.
 */
export const OWN_TEXELS = 4;

/** The moon's cast shadow in the toon shader (`toon-shader.ts`): reads the two depth maps of `shadow-maps.ts`. */
export const MOON_SHADOW_GLSL = /* glsl */ `#ifdef SHEET
#define MOONLIT vec2
uniform mat4 shadowMatrix;
/** How much further behind its caster the characters' own shadow begins at this pixel. */
float ownBias = ${OWN_BIAS};
/** The same on a surface turned \`sunward\` (the cosine) to the sun: by the map's depth in one of its texels. */
float ownBiasAt(float sunward) {
  vec3 across = vec3(shadowMatrix[0].x, shadowMatrix[1].x, shadowMatrix[2].x), along = vec3(shadowMatrix[0].z, shadowMatrix[1].z, shadowMatrix[2].z);
  float steep = sqrt(max(1.0 - sunward * sunward, 0.0)) / max(sunward, 0.05);
  return max(${OWN_BIAS}, ${OWN_TEXELS.toFixed(1)} * shadowParams.y * length(along) / max(length(across), 0.000001) * steep - shadowParams.x);
}
/** The two maps apart (ADR-0142): x the city's shadow, y the characters' own. */
vec2 shadowTap(vec2 uv, float d) {
  return vec2(step(d, texture2D(shadowSampler, uv).r), step(d - ownBias, texture2D(shadowMovingSampler, uv).r));
}
bool shadowEdge(vec2 x) { return (x.x > 0.0 && x.x < 4.0) || (x.y > 0.0 && x.y < 4.0); }
#else
#define MOONLIT float
/** The nearer caster of the two maps: what one map drawn with every caster holds. */
float shadowTap(vec2 uv, float d) {
  return step(d, min(texture2D(shadowSampler, uv).r, texture2D(shadowMovingSampler, uv).r));
}
bool shadowEdge(float x) { return x > 0.0 && x < 4.0; }
#endif

/**
 * 1 = lit by the moon, 0 = in shadow. PCF over a 3-texel box (4x4 taps, bilinear weights at the
 * rim): its half-way line runs much straighter along a slanted edge than a 2x2 one, which kept the
 * texels' stairs. Only where the inner 2x2 taps disagree (the edge) are the outer 12 read, so the
 * rest of the screen pays the 4 taps it always did. The result is cut back to a hard cel edge
 * about one screen pixel wide (fwidth), not a fixed share of a texel that grew into a smear up close.
 */
MOONLIT moonShadow() {
  if (shadowParams.z <= 0.0) return MOONLIT(1.0);
  vec3 p = vShadowPos.xyz / vShadowPos.w;
  vec2 uv = p.xy * 0.5 + 0.5;
  // Outside the square: lit. No early return, fwidth below needs every pixel of the quad.
  float outside = step(0.5, max(abs(uv.x - 0.5), abs(uv.y - 0.5)));
  float d = mix(p.z * 0.5 + 0.5 - shadowParams.x, -1.0, outside);
  float t = shadowParams.y;
  vec2 tc = uv / t - 0.5;
  vec2 f = fract(tc);
  vec2 g = 1.0 - f;
  vec2 base = (floor(tc) + 0.5) * t;
  MOONLIT inner = shadowTap(base, d) + shadowTap(base + vec2(t, 0.0), d) + shadowTap(base + vec2(0.0, t), d) + shadowTap(base + vec2(t, t), d);
  MOONLIT lit = inner * 0.25;
  if (shadowEdge(inner)) {
    MOONLIT rim = g.y * (g.x * shadowTap(base + vec2(-t, -t), d) + shadowTap(base + vec2(0.0, -t), d) + shadowTap(base + vec2(t, -t), d) + f.x * shadowTap(base + vec2(2.0 * t, -t), d));
    rim += f.y * (g.x * shadowTap(base + vec2(-t, 2.0 * t), d) + shadowTap(base + vec2(0.0, 2.0 * t), d) + shadowTap(base + vec2(t, 2.0 * t), d) + f.x * shadowTap(base + vec2(2.0 * t, 2.0 * t), d));
    rim += g.x * (shadowTap(base + vec2(-t, 0.0), d) + shadowTap(base + vec2(-t, t), d)) + f.x * (shadowTap(base + vec2(2.0 * t, 0.0), d) + shadowTap(base + vec2(2.0 * t, t), d));
    lit = (inner + rim) / 9.0;
  }
  MOONLIT w = clamp(fwidth(lit) * 0.6, 0.01, 0.15);
  return mix(MOONLIT(1.0), smoothstep(0.5 - w, 0.5 + w, lit), shadowParams.z);
}
`;
