/*
 * How the toon shader lights a surface and paints its shade, parts of `main` in `TOON_FRAGMENT` in the order they run (ADR-0142 C0):
 * what the shading of the characters changes stands here, the city's own light in `dusk-look.ts` and `neon-*.ts`.
 */

/** Number of point lights the toon shader evaluates per fragment. */
export const MAX_POINT_LIGHTS = 8;

/** The key of what has a `fill` (the characters), from the camera's side: added to `lit`, and to `moon`, the share of the lit paint. */
export const LIGHT_KEY_GLSL = /* glsl */ `  if (fill > 0.0) {
    vec3 key = normalize(v + vec3(0.0, 0.35, 0.0));
    // Wrapped: anything roughly facing the camera lands in the lit band (flat anime faces).
    float k = band(max(dot(n, key), 0.0) * 0.6 + 0.4 * step(0.0, dot(n, v)));
    lit += fillColor * k * fill;
    moon = max(moon, k * fill * 0.8);
  }
`;

/** The street's lamps: each a band of `lit`, and its highlight on what is glossy in `spec`. */
export const LIGHT_LAMPS_GLSL = /* glsl */ `  for (int i = 0; i < ${MAX_POINT_LIGHTS}; i++) {
    if (float(i) >= pointCount) break;
    vec3 toL = pointPos[i].xyz - vWorldPos;
    float d = length(toL);
    vec3 l = toL / max(d, 0.0001);
    float att = clamp(1.0 - d / pointPos[i].w, 0.0, 1.0);
    att *= att;
    vec4 clip = pointClip[i];
    att *= step(clip.x, vWorldPos.x) * step(vWorldPos.x, clip.z) * step(clip.y, vWorldPos.z) * step(vWorldPos.z, clip.w);
    att *= step(pointClipY[i].x, vWorldPos.y) * step(vWorldPos.y, pointClipY[i].y);
    float ndl = max(dot(n, l), 0.0);
#ifdef DUSK
    lit += pointColor[i].rgb * pointColor[i].a * (fill > 0.0 ? band(ndl * att * 1.8) : band(duskPool(ndl * att * 1.8)) * lamp);
#else
    lit += pointColor[i].rgb * pointColor[i].a * band(ndl * att * 1.8);
#endif
    // A face turned from the light gets no highlight of it: else a lamp over a ceiling glows
    // on its underside along the eye's line to it (G-490).
    if (g > 0.0 && ndl > 0.0) {
      vec3 h = normalize(l + v);
      float s = pow(max(dot(n, h), 0.0), shine) * att;
      spec += pointColor[i].rgb * pointColor[i].a * smoothstep(0.18, 0.22, s) * g;
    }
  }
`;

/** The flash of a shot. */
export const LIGHT_FLASH_GLSL = /* glsl */ `  if (flashLight.w > 0.0) {
    vec3 toF = flashLight.xyz - vWorldPos;
    float fd = length(toF);
    float fatt = clamp(1.0 - fd / 9.0, 0.0, 1.0);
    lit += vec3(1.0, 0.78, 0.45) * flashLight.w * band(max(dot(n, toF / max(fd, 0.001)), 0.0) * fatt * fatt * 2.0) * 1.6;
  }

`;

/** The paint, lit or in the shade. */
export const LIGHT_PAINT_GLSL = /* glsl */ `  // Shadow side takes a cool tint instead of just getting darker (cel paint convention).
  vec3 paint = mix(albedo * shadeColor, albedo, clamp(moon, 0.0, 1.0));
`;

/** The light on the edges turned from the eye. */
export const LIGHT_RIM_GLSL = /* glsl */ `  float fres = 1.0 - max(dot(n, v), 0.0);
#ifdef DUSK
  // In the dark a character's rim is painted, below, not added: added, it turns white on a light cloth.
  if (fill > 0.0) fres *= 1.0 - duskNow.x;
#endif
  color += mix(rimColor, rimTint.rgb, rimTint.a) * smoothstep(0.66, 0.7, fres) * rimStrength * (0.35 + 0.65 * moon);
#ifdef DUSK
  // What the city's surfaces mirror keeps its colour.
  color = fill > 0.0 ? duskRim(color, rimTint.rgb, dot(n, v), dist) : duskCold(color - spec, fogColor) + spec;
#endif
`;
