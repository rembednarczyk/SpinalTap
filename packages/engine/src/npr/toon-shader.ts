import { CUT_EDGE } from "./cut-outs";
import { KIT_DETAIL_GLSL } from "./detail-kit";
import { DETAIL_GLSL } from "./detail-layers";
import { DUSK_GLSL, DUSK_KEPT_GLSL, DUSK_WALL_GLSL, duskLamp } from "./dusk-look";
import { FIGURE_NEON_CLOTH_GLSL, FIGURE_NEON_GLSL, FIGURE_NEON_MAIN_GLSL } from "./figure-neon";
import { FACADE_GLSL, GROUND_GLSL } from "./toon-city";
import { DOOR_PANES_GLSL, DOOR_PANES_MAIN_GLSL } from "./door-panes";
import { PANES_GLSL, PANES_KEPT_GLSL, PANES_MAIN_GLSL, PANES_PAINT_GLSL, PANES_UP_GLSL } from "./toon-panes";
import { ROOMS_GLSL, ROOMS_MAIN_GLSL } from "./toon-rooms";
import { MOON_SHADOW_GLSL } from "./toon-moon-shadow";
import { NEON_AIR_GLSL, NEON_GLINT_GLSL, NEON_MIST_GLSL, NEON_STREET_GLSL, NEON_STREET_LAMP_GLSL } from "./neon-air";
import { NEON_GLSL, NEON_MAIN_GLSL, NEON_PAINT_GLSL } from "./neon-look";
import { LIGHT_FLASH_GLSL, LIGHT_KEY_GLSL, LIGHT_LAMPS_GLSL, LIGHT_PAINT_GLSL, LIGHT_RIM_GLSL, MAX_POINT_LIGHTS, SHEET_GLSL, SHEET_KEY_GLSL, SHEET_LOOK } from "./toon-shader-light";
import { SURFACE_GLSL } from "./toon-surface";
import { MURAL_AIR_GLSL, MURAL_GLSL, MURAL_LAMP_GLSL, muralPaint } from "./wall-mural";
import { WALL_COAT_GLSL, WALL_HAZE_GLSL, WALL_PAINT, WALL_PAINT_GLSL, WALL_SHADE_GLSL, WALL_SUN_GLSL } from "./wall-paint";
import { WALL_TOWN_GLSL } from "./wall-town";
import { WALL_WEAR_GLSL, WALL_WORN_AIR_GLSL, WALL_WORN_DAY_GLSL, WALL_WORN_GLSL, WALL_WORN_LOW_GLSL } from "./wall-wear";
import { PAINT_MARKS_GLSL } from "./paint-look";
import { INK_MARK_GLSL } from "./painted-ink";
import { LAMP_STREAK_GLSL } from "./lamp-streaks";
import { DRY_SHADE, SETT_JOINT_GLSL, STREET_FIELD_GLSL, WATER_GLSL, WET_DARKEN } from "./water-mask";
import { WET_LITE_GLSL, WET_LITE_MAIN_GLSL, WET_MARK_GLSL, WET_PROBE_GLSL, WET_STREAKS_GLSL } from "./wet-mirror";
import { WET_REFLECTION_GLSL } from "./wet-reflection";

export { MAX_POINT_LIGHTS } from "./toon-shader-light";
export { TOON_VERTEX } from "./toon-shader-vertex";

/**
 * Cel shading after 1990s anime: two hard light bands, a hard moon shadow (cast shadow and
 * terminator share one cool shadow colour), hard rim light, stepped highlights from street
 * lights on wet surfaces, procedural lit windows on facades and distance fog.
 */
export const TOON_FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec4 vShadowPos;
#ifdef UV1
varying vec2 vUV;
#endif
#ifdef VERTEXCOLOR
varying vec4 vColor;
#endif
#ifdef UV2
varying vec2 vUV2;
#endif
#ifdef WATER_MASK
varying vec2 vWater;
/** District tint of wet paving and standing water (ADR-0084), a multiplier near white. */
uniform vec3 wetTint;
#endif
/** How wet the streets are (ADR-0112: \`Weather.wetness\` eased): 1 the rain's look of ADR-0084, 0 dry; read by every variant. */
uniform float wetness;
#ifdef TEXTURE
uniform sampler2D baseSampler;
#endif

uniform vec3 cameraPosition;
#ifdef LINING
uniform vec3 lining;
#endif
#ifdef LEGGINGS
uniform vec3 leggings;
uniform float leggingsTop;
uniform float leggingsBare;
varying float vRestHeight;
#endif
uniform vec3 baseColor;
uniform vec3 emissiveColor;
uniform vec3 shadeColor;
uniform vec3 sunDir;
uniform vec3 sunColor;
uniform vec3 ambientColor;
uniform vec3 rimColor;
uniform float rimStrength;
/** District rim colour (ADR-0030): rgb mixed over the preset rim by a. */
uniform vec4 rimTint;
uniform float gloss;
uniform float windows;
/** Character fill light: a banded key from the camera side so faces read at night. */
uniform float fill;
uniform vec3 fillColor;
uniform vec3 fogColor;
uniform float fogDensity;
uniform vec4 pointPos[${MAX_POINT_LIGHTS}];
uniform vec4 pointColor[${MAX_POINT_LIGHTS}];
/** Ground rectangle each light reaches (min x, min z, max x, max z), as pointLightAt in toon-point-lights. */
uniform vec4 pointClip[${MAX_POINT_LIGHTS}];
/** The storey each light reaches (min y, max y). */
uniform vec2 pointClipY[${MAX_POINT_LIGHTS}];
uniform float pointCount;
uniform sampler2D shadowSampler;
/** The moving casters' depth while the statics are kept in shadowSampler (shadow-maps.ts). */
uniform sampler2D shadowMovingSampler;
/** x: depth bias, y: texel size, z: shadow strength (0 disables). */
uniform vec3 shadowParams;
/** Muzzle flash: xyz position, w intensity (0 = off). Warm, short range, no shadow. */
uniform vec4 flashLight;
/** City kit: brightness of self-lit swatches (1 at night, dimmer by day). */
uniform float selfLit;
/** Halftone fade of this mesh (body-dither.ts): 0 solid .. 1 gone. */
uniform float dither;
#ifdef ENV_REFLECT
/** Static wet-asphalt probe (ADR-0036): neon, signs, far city and sky, seen from under the street. */
uniform samplerCube envSampler;
uniform float envStrength;
#endif

${WALL_PAINT_GLSL}
float band(float x) {
#if defined(PAINTED) && defined(FACADE)
  x *= 1.0 + ${WALL_PAINT.brush.share} * brushEdge;
#endif
  return smoothstep(0.03, 0.07, x) * 0.55 + smoothstep(0.42, 0.47, x) * 0.45;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

/** World coordinates across a face: (along, up) on walls, (x, z) on floors and roofs. */
vec2 facePlane(vec3 p, vec3 n) {
  vec3 a = abs(n);
  if (a.y > 0.5) return p.xz;
  return vec2(a.x > 0.5 ? p.z : p.x, p.y);
}

/** 1 on a line of half width w (metres) at every multiple of period, 0 elsewhere; hard edged. */
float gridLine(float x, float period, float w) {
  float d = abs(fract(x / period + 0.5) - 0.5) * period;
  return 1.0 - step(w, d);
}
${MURAL_GLSL}${DETAIL_GLSL}${KIT_DETAIL_GLSL}${DUSK_GLSL}${FACADE_GLSL}${WALL_WEAR_GLSL}${WALL_TOWN_GLSL}${NEON_GLSL}${NEON_AIR_GLSL}${DUSK_WALL_GLSL}${ROOMS_GLSL}${PANES_GLSL}${DOOR_PANES_GLSL}${GROUND_GLSL}
${WATER_GLSL}${WET_REFLECTION_GLSL}
#ifdef WATER_MASK
${SETT_JOINT_GLSL}
${LAMP_STREAK_GLSL}
#endif
${WET_LITE_GLSL}${SURFACE_GLSL}${SHEET_GLSL}${MOON_SHADOW_GLSL}${FIGURE_NEON_GLSL}
void main(void) {
  // Dots of a 4 px grid grow with the fade and are left out (G-275): screen-door, no blending.
  if (dither > 0.0 && length(fract(gl_FragCoord.xy * 0.25) - 0.5) < dither * 0.71) discard;
  vec3 n = normalize(vNormal);
#ifdef SHEET
  // The far side of a lock, seen through the crack between two others: with the head's own normals it is lit as they are. Turned over it was a dot of shade in the light, rows of them down white hair.
  if (!gl_FrontFacing && !(abs(sheetKind.x) + abs(sheetKind.y) <= 0.0 && dot(n, cameraPosition - vWorldPos) > 0.0)) n = -n;
#else
  if (!gl_FrontFacing) n = -n;
#endif
  vec3 v = normalize(cameraPosition - vWorldPos);

  vec3 albedo = baseColor;
#ifdef TEXTURE
  vec4 texel = texture2D(baseSampler, vUV);
  // Read as the file has it, for what is told from it below (a garment's brightness, bare skin).
  vec3 raw = texel.rgb;
#ifdef SHEET
  texel.rgb = sheetPainted(raw);
#endif
#ifdef LINING
  // A one-piece's cut-out panels, lined: opaque cloth where the file shows bare skin.
  if (texel.a < ${CUT_EDGE}) raw = lining;
  if (texel.a < ${CUT_EDGE}) texel = vec4(lining, 1.0);
#endif
#ifdef ALPHATEST
  // Cut out (glTF MASK: iris, hair strands, ribbons, belt holes): no colour and no depth, tinted
  // or not, so what lies behind shows (G-493: the hole was painted magenta).
  if (texel.a < ${CUT_EDGE}) discard;
#endif
#ifdef TINT
  // Garment colour (ADR-0015 E7): the cloth's shading kept as brightness, the hue from baseColor.
#ifdef SHEET
  // The roots of dyed hair, black in its file, are dark in its colour: in the shade they were holes between the locks.
  albedo *= max(0.3 + 0.85 * dot(raw, vec3(0.299, 0.587, 0.114)), abs(sheetKind.x) + abs(sheetKind.y) > 0.0 ? 0.0 : ${SHEET_LOOK.roots});
#else
  albedo *= 0.3 + 0.85 * dot(raw, vec3(0.299, 0.587, 0.114));
#endif
#else
  albedo *= texel.rgb;
#endif
#ifdef LEGGINGS
  // Below the waist of the rest pose the skin is cloth: it bends with the legs and nothing shows through it.
  if (vRestHeight < leggingsTop && (leggingsBare < 0.5 || raw.r > raw.b + 0.05)) albedo = leggings;
#endif
#endif
#ifdef CITYKIT
  // City kit palette (ADR-0022): alpha 0.5 marks walls and paint tinted per building by the
  // vertex colour, alpha 0 self-lit windows and neon.
  float tinted = step(0.3, texel.a) * (1.0 - step(0.75, texel.a));
  float selfLitMask = 1.0 - step(0.25, texel.a);
#ifdef VERTEXCOLOR
  albedo *= mix(vec3(1.0), vColor.rgb, tinted);
#endif
#ifdef DETAIL
  albedo *= kitDetail(vUV, vWorldPos, n, length(cameraPosition - vWorldPos));
#endif
#else
#ifdef VERTEXCOLOR
  albedo *= vColor.rgb;
#endif
#endif
  float dist = length(cameraPosition - vWorldPos);
${DUSK_KEPT_GLSL}${PANES_KEPT_GLSL}#ifdef FACADE
  albedo = facadePaint(albedo, vUV, vUV2, n, vWorldPos, dist);
${NEON_PAINT_GLSL.before}#ifdef DUSK
  albedo = mix(duskPaint(albedo), albedo, kept * duskNow.x);
#endif
${NEON_PAINT_GLSL.after}${WALL_WORN_GLSL}${WALL_COAT_GLSL}${muralPaint("NEON")}${PANES_PAINT_GLSL}#endif
#ifdef MAP_GROUND
  albedo = groundPaint(albedo, vUV, vUV2, vWorldPos, dist);
#endif
#if defined(CONCRETE_PANELS) || defined(METAL_PANELS)
  albedo = surfacePattern(albedo, vWorldPos, n, dist);
#endif

  float g = gloss;
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
  // Dressing flags in the vertex alpha (ADR-0027): 1 painted, 0.66 glass, 0.5 wet, 0 self-lit. The
  // wet street dries with the weather (ADR-0112), glass and water stay a mirror.
  float wetFlag = step(0.25, vColor.a) * (1.0 - step(0.58, vColor.a));
  float glassFlag = step(0.58, vColor.a) * (1.0 - step(0.75, vColor.a));
  float litFlag = 1.0 - step(0.25, vColor.a);
  float shiny = wetFlag * wetness + glassFlag;
  g = mix(gloss, 1.8, shiny);
#endif
  // Highlights of the street lights: tight on glass and standing water, broad on the wet street.
  float shine = 18.0;
#ifdef WATER_MASK
  // Three zones (ADR-0084): the whole street wet in the rain, darker and with a broad sheen;
  // standing water where the mask says, nearly black and a mirror; its soft rim a step between.
  float code = floor(vUV2.x + 0.5);
  float standing = waterStanding(vWater, vWorldPos.xz) * wetness;
  // The setts' joints hold the rain: darker and glinting all over the wet Old Town.
  float joint = code > 3.5 && code < 4.5 ? step(0.5, settJoint(vWorldPos.xz, dist)) * step(-0.5, vWater.y) * wetness : 0.0;
  float soak = code > 5.5 ? 0.45 : 1.0;
  // Wet is only darker, no colour of its own; the district's tint is in the standing water alone.
  // A drying street (ADR-0112) eases back to the dry paint and its own gloss.
  albedo *= mix(mix(1.0, ${DRY_SHADE.toFixed(2)}, soak), mix(1.0, ${WET_DARKEN.toFixed(2)}, soak), wetness) * (1.0 - 0.45 * joint);
  albedo = mix(albedo, albedo * 0.2 * wetTint, standing);
  g = mix(g, mix(max(max(g * 0.5, 0.75 * soak), 1.4 * joint), 1.8, standing), wetness);
  shine = mix(shine, mix(mix(7.0, 22.0, joint), 22.0, standing), wetness);
#endif

#ifdef SHEET
${SHEET_KEY_GLSL}#else
${WALL_SUN_GLSL}  float moonCast = moonShadow();
  float moon = band(max(dot(n, normalize(sunDir)), 0.0)) * moonCast;
${WALL_WORN_DAY_GLSL}#if defined(PAINTED) && defined(FACADE)
  brushEdge = strokes;
#endif
  vec3 lit = ambientColor * (1.0 + fill) + sunColor * moon;
#ifdef DUSK
  // The city's light makes islands (ADR-0143 P1b); the characters (fill) keep theirs and take a rim below.
  float lamp = 1.0;
  if (fill <= 0.0) {
#ifdef FACADE
#ifdef PAINTED
    float up = duskUp(brushedAt(vUV), n);
#else
    float up = duskUp(vUV, n);
#endif
${PANES_UP_GLSL}#else
    float up = 0.0;
#endif
    vec2 sky = duskLight(up, kept);
    lit = ambientColor * sky.x + sunColor * moon * sky.y;
    lamp = ${duskLamp("up")};${NEON_STREET_LAMP_GLSL}
  }
#endif
${LIGHT_KEY_GLSL}#endif
  vec3 spec = vec3(0.0);

${LIGHT_LAMPS_GLSL}
${MURAL_LAMP_GLSL}${NEON_GLINT_GLSL}#ifdef ENV_REFLECT
  // Wet ground mirrors the probe in a few flat steps (cel paint), strongest in the puddles and
  // at grazing angles; walls and dry dressing stay matte.
  float wetK = min(g, 1.0);
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
  wetK = shiny;
#endif
  // Standing water mirrors fully, the wet street a dim blur of it; without the mask, glass-like
  // surfaces (puddles of the dressing, the harbour) are standing water and the rest wet.
#ifdef WATER_MASK
  wetK = max(wetK, standing);
  float puddle = mix(0.7, 1.0, standing);
#else
  // The game's own asphalt (no field baked): the street's mask, the lamps' glow clear on all of it.
  float puddle = max(step(1.5, g), mix(0.45, 1.0, waterStanding(${STREET_FIELD_GLSL}, vWorldPos.xz)) * wetness);
#endif
  if (wetK > 0.4 && n.y > 0.6 && envStrength > 0.0) {
    vec3 r = reflect(-v, n);
    r.y = abs(r.y);
    // Only what glows, in flat steps of brightness; a dim reflection is grey, not the haze's red (G-1126).
#ifdef DUSK
    vec3 seen = duskMirrored(textureCube(envSampler, r).rgb);
    vec3 env = duskMirror(wetReflection(seen), seen, rimTint.rgb);
#else
    vec3 env = wetReflection(textureCube(envSampler, r).rgb);
#endif
#ifdef WATER_MASK
    // The merely wet street mirrors no probe: its lights without parallax were stray dots of neon.
${WET_PROBE_GLSL}
#endif
    float graze = 0.25 + 0.75 * pow(1.0 - max(dot(n, v), 0.0), 3.0);
    spec += env * envStrength * puddle * graze * wetK;
  }
#endif
${WET_STREAKS_GLSL}

${LIGHT_FLASH_GLSL}${LIGHT_PAINT_GLSL}  vec3 color = paint * lit + spec + emissiveColor;

${FIGURE_NEON_CLOTH_GLSL}${LIGHT_RIM_GLSL}${FIGURE_NEON_MAIN_GLSL}
  if (windows > 0.5 && abs(n.y) < 0.5) {
    float u = abs(n.x) > 0.5 ? vWorldPos.z : vWorldPos.x;
    vec2 g = vec2(u / 2.4, (vWorldPos.y - 3.2) / 3.2);
    vec2 cell = floor(g);
    vec2 f = fract(g);
    float inWin = step(0.22, f.x) * step(f.x, 0.78) * step(0.3, f.y) * step(f.y, 0.75) * step(0.0, cell.y);
    float h = hash(cell + n.xz * 17.0);
    vec3 winColor = h > 0.9 ? vec3(0.4, 0.95, 1.0) : vec3(1.0, 0.7, 0.42);
    color = mix(color, winColor * 0.85, inWin * step(0.62, h));
  }

#ifdef CITYKIT
  // Lit windows and neon keep their colour and carry a little further through the haze.
  // Alpha just above 0 marks storefront glass, which gets frames and shelving.
  vec3 glowColor = texel.rgb;
  if (texel.a > 0.06 && texel.a < 0.25) glowColor = shopGlass(glowColor, vWorldPos, n);
  float glowLevel = 1.0;
#ifdef VERTEXCOLOR
  // How bright it glows (ADR-0134 stage 2): 1 on every vertex of the kit, a car's rear lamps' glass dimmed or out
  // (then lit by the scene as its plain colour).
  glowLevel = vColor.a;
#endif
  color = mix(color, glowColor * selfLit, selfLitMask * glowLevel);
#endif
#ifdef FACADE
  // Windows and shop fronts (ADR-0044): dark glass keeps the street lights' highlights, lit
  // glass is self-lit; the lower floors catch the neon of the street in the district colour.
  float night = clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);
  float facadeGlow;
  vec4 glass = facadeGlass(vUV, vUV2, n, v, dist, night, facadeGlow);
${ROOMS_MAIN_GLSL}${PANES_MAIN_GLSL}${DOOR_PANES_MAIN_GLSL}#ifdef DUSK
  glass.rgb *= duskGlass(facadeGlow);
#endif
  color = mix(color, glass.rgb + spec * 0.6 * (1.0 - facadeGlow), glass.a);
#ifdef DUSK
  vec2 lightAt = vUV;
#ifdef PAINTED
  lightAt = brushedAt(vUV);
#endif
${WALL_WORN_LOW_GLSL}  if (abs(n.y) < 0.5) color += albedo * mix(mix(vec3(1.0, 0.45, 0.75), rimTint.rgb, rimTint.a) * (1.0 - smoothstep(0.0, 9.0, lightAt.y)) * 0.22, shopSpill(lightAt, vUV2), duskNow.x) * night * (1.0 - glass.a);
#else
  if (abs(n.y) < 0.5) color += albedo * mix(vec3(1.0, 0.45, 0.75), rimTint.rgb, rimTint.a) * (1.0 - smoothstep(0.0, 9.0, vUV.y)) * 0.22 * night * (1.0 - glass.a);
#endif
${NEON_MAIN_GLSL}${WALL_SHADE_GLSL}#endif
${NEON_STREET_GLSL}${WET_LITE_MAIN_GLSL}  float fog = 1.0 - exp(-pow(dist * fogDensity, 2.0));
#ifdef FACADE
  fog *= 1.0 - 0.4 * facadeGlow;
#endif
#ifdef CITYKIT
  fog *= 1.0 - 0.35 * selfLitMask;
#endif
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
#ifdef PANES
  color = pane2077 ? paneSeen : mix(color, vColor.rgb * selfLit, litFlag);
#else
  color = mix(color, vColor.rgb * selfLit, litFlag);
#endif
  fog *= 1.0 - 0.35 * litFlag;
#endif
${MURAL_AIR_GLSL}${WALL_HAZE_GLSL}${NEON_MIST_GLSL}${WALL_WORN_AIR_GLSL}#if defined(ALPHABLEND) && defined(TEXTURE)
  gl_FragColor = vec4(color, texel.a);
${INK_MARK_GLSL}#else
  gl_FragColor = vec4(color, 1.0);
#endif
${PAINT_MARKS_GLSL}${WET_MARK_GLSL}}
`;
