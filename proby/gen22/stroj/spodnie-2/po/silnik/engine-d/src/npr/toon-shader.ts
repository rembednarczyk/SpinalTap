import { KIT_DETAIL_GLSL } from "./detail-kit";
import { DETAIL_GLSL } from "./detail-layers";
import { FACADE_GLSL, GROUND_GLSL, STEPS_VERTEX_GLSL } from "./toon-city";
import { LAMP_STREAK_GLSL } from "./lamp-streaks";
import { DRY_SHADE, SETT_JOINT_GLSL, STREET_FIELD_GLSL, WATER_GLSL, WET_DARKEN } from "./water-mask";
import { WET_REFLECTION_GLSL } from "./wet-reflection";

/** Number of point lights the toon shader evaluates per fragment. */
export const MAX_POINT_LIGHTS = 8;

/**
 * Shared vertex stage. Supports Babylon instancing and GPU skinning through the standard
 * includes (ShaderMaterial injects INSTANCES / NUM_BONE_INFLUENCERS defines per mesh), so
 * imported glTF characters use the same material as procedural ones.
 */
export const TOON_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
#ifdef UV1
attribute vec2 uv;
varying vec2 vUV;
#endif
#ifdef VERTEXCOLOR
attribute vec4 color;
varying vec4 vColor;
#endif
/** How wet the streets are (ADR-0112): the dressing's puddles sink under the ground as they dry (G-1047). */
uniform float wetness;
#ifdef UV2
attribute vec2 uv2;
varying vec2 vUV2;
#endif
#ifdef WATER_MASK
attribute vec2 uv3;
varying vec2 vWater;
#endif
#include<instancesDeclaration>
#include<bonesDeclaration>
#include<morphTargetsVertexGlobalDeclaration>
#include<morphTargetsVertexDeclaration>[0..maxSimultaneousMorphTargets]
uniform mat4 viewProjection;
uniform mat4 shadowMatrix;
varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec4 vShadowPos;
${STEPS_VERTEX_GLSL}

void main(void) {
  // Face expressions of imported models (blink, mouth) move positions only.
  vec3 positionUpdated = position;
  vec3 normalUpdated = normal;
#include<morphTargetsVertexGlobal>
#include<morphTargetsVertex>[0..maxSimultaneousMorphTargets]
#include<instancesVertex>
#include<bonesVertex>
  vec4 wp = finalWorld * vec4(positionUpdated, 1.0);
  vec3 nw = mat3(finalWorld) * normalUpdated;
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
  // A puddle of the dressing (G-1047): flagged 0.4 in the middle, 0.3 on the rim, 8 mm over the ground.
  // Drying, the rim sinks faster than the middle: the puddle shrinks from 80% wet and is gone under 33%.
  float puddleRim = step(0.27, color.a) * (1.0 - step(0.33, color.a));
  float puddleCore = step(0.37, color.a) * (1.0 - step(0.43, color.a));
  wp.y -= (1.0 - wetness) * (0.04 * puddleRim + 0.012 * puddleCore);
#endif
#ifdef MAP_GROUND
  vec3 onRamp = wp.xyz;
  stepsMorph(onRamp, nw, uv2);
  wp = vec4(onRamp, wp.w);
#endif
  vWorldPos = wp.xyz;
  vNormal = normalize(nw);
  vShadowPos = shadowMatrix * wp;
#ifdef UV1
  vUV = uv;
#endif
#ifdef VERTEXCOLOR
  vColor = color;
#endif
#ifdef UV2
  vUV2 = uv2;
#endif
#ifdef WATER_MASK
  vWater = uv3;
#endif
  gl_Position = viewProjection * wp;
}
`;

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
#ifdef SHEET
/** Painted shade of a character: colour of the shade and of the deepest shade by what the material paints. */
uniform vec3 sheetShade;
uniform vec3 sheetDeep;
/** x: exposure, y: share of the character fill, z: light behind, w: lamps' share. */
uniform vec4 sheetParams;
#ifdef SHEET_MAP
/** Shade painted into the face (occlusion map of the file): 128 neutral, darker falls into shade sooner. */
uniform sampler2D shadeSampler;
#endif
#endif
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

float band(float x) {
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
${DETAIL_GLSL}${KIT_DETAIL_GLSL}${FACADE_GLSL}${GROUND_GLSL}
${WATER_GLSL}${WET_REFLECTION_GLSL}
#ifdef WATER_MASK
${SETT_JOINT_GLSL}
${LAMP_STREAK_GLSL}
#endif
#if defined(CONCRETE_PANELS) || defined(METAL_PANELS)
/**
 * Procedural surface of bare structures (ADR-0027): poured concrete with formwork seams, tie
 * holes and grime streaks, or ribbed sheet metal with panel seams, rivets and rust runs.
 * Stepped values, no gradients, so it reads as painted cels; fades out with distance.
 */
vec3 surfacePattern(vec3 albedo, vec3 p, vec3 n, float dist) {
  vec2 q = facePlane(p, n);
  float near = 1.0 - smoothstep(22.0, 55.0, dist);
  bool wall = abs(n.y) < 0.5;
  float k = 1.0;
#ifdef CONCRETE_PANELS
  float blotch = step(0.58, vnoise(q * 0.45 + 3.7));
  k -= 0.07 * blotch;
  float seam = max(gridLine(q.x, 1.8, 0.018), wall ? gridLine(q.y, 0.9, 0.014) : gridLine(q.y, 1.8, 0.018));
  vec2 c = fract(q / vec2(0.9, 0.45));
  float tie = wall ? (1.0 - step(0.035, length((c - 0.5) * vec2(0.9, 0.45)))) : 0.0;
  // Grime runs down from ledges and seams.
  float streak = wall ? step(0.66, vnoise(vec2(q.x * 2.2, q.y * 0.12 + 11.0))) * step(0.45, fract(q.y / 0.9)) : 0.0;
  k -= 0.1 * streak;
  k -= 0.32 * max(seam, tie) * near;
  // Damp foot of walls standing on the street.
  if (wall) k -= 0.12 * (1.0 - step(0.55, p.y));
  return albedo * max(k, 0.4);
#else
  if (wall) {
    float rib = step(0.5, fract(q.x / 0.22));
    k += (rib - 0.5) * 0.16 * near;
    float panel = max(gridLine(q.x, 2.4, 0.02), gridLine(q.y, 1.2, 0.02));
    float rivet = gridLine(q.y, 1.2, 0.06) * gridLine(q.x, 0.22, 0.03);
    k -= 0.35 * panel * near;
    k += 0.12 * rivet * near;
    float rust = step(0.62, vnoise(vec2(q.x * 1.3, q.y * 0.18 + 5.0)));
    vec3 col = mix(albedo, albedo * vec3(1.25, 0.82, 0.62), 0.55 * rust);
    return col * k;
  }
  // Floors: tread plate in a diamond lattice.
  float tread = gridLine(q.x + q.y, 0.18, 0.012) * gridLine(q.x - q.y, 0.18, 0.04);
  k += 0.14 * tread * near;
  k -= 0.3 * max(gridLine(q.x, 1.2, 0.015), gridLine(q.y, 1.2, 0.015)) * near;
  return albedo * k;
#endif
}
#endif

#ifdef CITYKIT
/**
 * Storefront glass of the city kit (ADR-0027): mullions, a transom and a kick plate, shelving
 * inside, a roller shutter half down on some bays and light falling off towards the top.
 */
vec3 shopGlass(vec3 glow, vec3 p, vec3 n) {
  vec2 q = facePlane(p, n);
  float bay = floor(q.x / 1.3);
  float h = hash(vec2(bay, 7.0));
  float y = q.y;
  float k = mix(1.15, 0.55, smoothstep(0.2, 3.2, y));
  // Shelves and goods behind the glass.
  k *= 1.0 - 0.35 * step(0.5, fract(y / 0.55)) * step(y, 2.0) * step(0.3, hash(vec2(bay, floor(y / 0.55))));
  // Roller shutter pulled half down on a few bays.
  float shutter = step(0.62, h) * step(2.6 - h * 1.4, y);
  k = mix(k, 0.16 + 0.1 * step(0.5, fract(y / 0.12)), shutter);
  vec3 col = glow * k;
  float frame = max(gridLine(q.x, 1.3, 0.045), max(gridLine(y - 2.35, 100.0, 0.05), gridLine(y - 0.32, 100.0, 0.04)));
  col = mix(col, vec3(0.03, 0.035, 0.045), frame);
  if (y < 0.28) col = vec3(0.05, 0.055, 0.065);
  return col;
}
#endif

/** The nearer caster of the two maps: what one map drawn with every caster holds. */
#ifdef SHEET
#define LIT vec2
/** Characters read the two maps apart: x the city's shadow, y the characters' own. */
vec2 shadowTap(vec2 uv, float d) {
  return vec2(step(d, texture2D(shadowSampler, uv).r), step(d, texture2D(shadowMovingSampler, uv).r));
}
bool shadowEdge(vec2 x) { return (x.x > 0.0 && x.x < 4.0) || (x.y > 0.0 && x.y < 4.0); }
#else
#define LIT float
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
LIT moonShadow() {
  if (shadowParams.z <= 0.0) return LIT(1.0);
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
  LIT inner = shadowTap(base, d) + shadowTap(base + vec2(t, 0.0), d) + shadowTap(base + vec2(0.0, t), d) + shadowTap(base + vec2(t, t), d);
  LIT lit = inner * 0.25;
  if (shadowEdge(inner)) {
    LIT rim = g.y * (g.x * shadowTap(base + vec2(-t, -t), d) + shadowTap(base + vec2(0.0, -t), d) + shadowTap(base + vec2(t, -t), d) + f.x * shadowTap(base + vec2(2.0 * t, -t), d));
    rim += f.y * (g.x * shadowTap(base + vec2(-t, 2.0 * t), d) + shadowTap(base + vec2(0.0, 2.0 * t), d) + shadowTap(base + vec2(t, 2.0 * t), d) + f.x * shadowTap(base + vec2(2.0 * t, 2.0 * t), d));
    rim += g.x * (shadowTap(base + vec2(-t, 0.0), d) + shadowTap(base + vec2(-t, t), d)) + f.x * (shadowTap(base + vec2(2.0 * t, 0.0), d) + shadowTap(base + vec2(2.0 * t, t), d));
    lit = (inner + rim) / 9.0;
  }
  LIT w = clamp(fwidth(lit) * 0.6, 0.01, 0.15);
  return mix(LIT(1.0), smoothstep(0.5 - w, 0.5 + w, lit), shadowParams.z);
}

void main(void) {
  // Dots of a 4 px grid grow with the fade and are left out (G-275): screen-door, no blending.
  if (dither > 0.0 && length(fract(gl_FragCoord.xy * 0.25) - 0.5) < dither * 0.71) discard;
  vec3 n = normalize(vNormal);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(cameraPosition - vWorldPos);

  vec3 albedo = baseColor;
#ifdef TEXTURE
  vec4 texel = texture2D(baseSampler, vUV);
#ifdef SHEET
  // The file's textures come from sRGB buffers, linear here; the paint is mixed and shown as it was painted.
  texel.rgb = pow(texel.rgb, vec3(0.4545));
#ifdef ALPHATEST
  if (texel.a < 0.5) discard;
#endif
#endif
#ifdef TINT
  // Garment colour (ADR-0015 E7): the cloth's shading kept as brightness, the hue from baseColor.
  // A cut-out texel takes the tint too: its brightness floor would light up the key below, a
  // magenta fringe round tinted hair and cloth (ADR-0076).
  albedo *= 0.3 + 0.85 * dot(texel.rgb, vec3(0.299, 0.587, 0.114));
#else
#ifdef ALPHATEST
  // Cut-out hair strands, lashes and brows; the toon pass stays opaque.
  if (texel.a < 0.5) albedo = vec3(1.0, 0.0, 1.0);
#endif
  albedo *= texel.rgb;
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
#ifdef FACADE
  albedo = facadePaint(albedo, vUV, vUV2, n, vWorldPos, dist);
#endif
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
  // The key stands on the sun's side of the view, two thirds towards the camera, so the shade falls in
  // large shapes and on the side the city's does; the city's shadow only dims it.
  vec3 sun = normalize(sunDir);
  vec3 eye = normalize(vec3(v.x, 0.0, v.z) + 1e-4);
  vec3 side = vec3(eye.z, 0.0, -eye.x);
  float s = dot(sun, side);
  side *= s / (abs(s) + 0.08);
  float turn = dot(n, normalize(eye * 0.64 + side * 0.6 + vec3(0.0, 0.5, 0.0)));
#ifdef SHEET_MAP
  turn += (texture2D(shadeSampler, vUV).r * 255.0 - 128.0) / 80.0;
#endif
  float soft = max(0.012, fwidth(turn) * 0.7);
  vec2 thrown = moonShadow();
  float moon = smoothstep(0.12 - soft, 0.12 + soft, turn) * mix(1.0, thrown.y, smoothstep(0.0, 0.2, dot(n, sun)));
  float deep = smoothstep(0.62 - soft, 0.62 + soft, -turn) * (1.0 - moon);
  vec3 lit = ambientColor + sunColor * mix(0.3, 1.0, thrown.x) + fillColor * fill * sheetParams.y;
#else
  float moon = band(max(dot(n, normalize(sunDir)), 0.0)) * moonShadow();
  float sunlit = moon;
  vec3 lit = ambientColor * (1.0 + fill) + sunColor * moon;
  if (fill > 0.0) {
    vec3 key = normalize(v + vec3(0.0, 0.35, 0.0));
    // Wrapped: anything roughly facing the camera lands in the lit band (flat anime faces).
    float k = band(max(dot(n, key), 0.0) * 0.6 + 0.4 * step(0.0, dot(n, v)));
    lit += fillColor * k * fill;
    moon = max(moon, k * fill * 0.8);
  }
#endif
  vec3 spec = vec3(0.0);

  for (int i = 0; i < ${MAX_POINT_LIGHTS}; i++) {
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
#ifdef SHEET
    lit += pointColor[i].rgb * pointColor[i].a * att * (0.45 + 0.55 * smoothstep(0.2, 0.24, ndl)) * sheetParams.w;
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

#ifdef ENV_REFLECT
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
    vec3 env = wetReflection(textureCube(envSampler, r).rgb);
#ifdef WATER_MASK
    // The merely wet street mirrors no probe: its lights without parallax were stray dots of neon.
    env *= step(0.25, standing);
#endif
    float graze = 0.25 + 0.75 * pow(1.0 - max(dot(n, v), 0.0), 3.0);
    spec += env * envStrength * puddle * graze * wetK;
  }
#endif
#ifdef WATER_MASK
  spec += lampStreaks(vWorldPos, standing, vWater.y) * wetness;
#endif

  if (flashLight.w > 0.0) {
    vec3 toF = flashLight.xyz - vWorldPos;
    float fd = length(toF);
    float fatt = clamp(1.0 - fd / 9.0, 0.0, 1.0);
    lit += vec3(1.0, 0.78, 0.45) * flashLight.w * band(max(dot(n, toF / max(fd, 0.001)), 0.0) * fatt * fatt * 2.0) * 1.6;
  }

  // Shadow side takes a cool tint instead of just getting darker (cel paint convention).
#ifdef SHEET
  // The sum of the lights is brought under white with two thirds of its hue; the shade is a share of it.
  float peak = max(max(lit.r, max(lit.g, lit.b)), 1e-3);
  lit = mix(lit / peak, vec3(1.0), 0.35) * (1.0 - exp(-sheetParams.x * peak));
  // The city's shadow is taken after the exposure, or the exposure would paint it out; by day 0.4 of the light, indoors none.
  lit *= 1.0 - 0.5 * (1.0 - thrown.x) * max(sunColor.r, sunColor.b);
  vec3 paint = albedo * mix(mix(sheetShade, sheetDeep, deep), vec3(1.06, 1.0, 0.93), moon);
#else
  vec3 paint = mix(albedo * shadeColor, albedo, clamp(moon, 0.0, 1.0));
#endif
  vec3 color = paint * lit + spec + emissiveColor;

  // The rim is light behind the silhouette. Smoothed normals turn it on in hollows too (a crotch, under a
  // buttock, an armpit), as pale patches inside the figure, so the surface itself must turn away from the eye
  // and must curve like a bulge: going deeper along it the normal turns away, in a hollow it turns back.
  // It is a line, not a side: a limb seen almost end-on would light up whole, so only the last two centimetres count.
  // It falls from above and behind: undersides get none, and in the shade (the body's own too) it is dim.
  float facing = dot(n, v);
  float fres = 1.0 - max(facing, 0.0);
  float turned = abs(dot(normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)) + 1e-12), v));
  vec2 deeper = vec2(dFdx(dist), dFdy(dist));
  float bend = dot(vec2(dFdx(facing), dFdy(facing)), deeper) / max(dot(deeper, deeper), 1e-12);
  vec3 pixel = dFdx(vWorldPos) - v * dot(dFdx(vWorldPos), v);
  float edge = max(facing, 0.0) * length(pixel) / max(length(vec2(dFdx(facing), dFdy(facing))), 1e-5); // metres to the outline
  float silhouette = (1.0 - smoothstep(0.5, 0.65, turned)) * (1.0 - smoothstep(0.0, 2.0, bend)) * smoothstep(-0.35, -0.05, n.y) * (1.0 - smoothstep(0.012, 0.026, edge));
  silhouette = mix(1.0, silhouette, step(0.01, fill)); // characters only: the city's surfaces keep the plain rim
#ifdef SHEET
  // A light behind the figure, across from the key: a hard sliver on one side only.
  float back = smoothstep(0.6, 0.63, fres) * silhouette * smoothstep(0.42, 0.46, dot(n, normalize(vec3(0.0, 0.25, 0.0) - eye * 0.62 - side * 0.7)));
  color = mix(color, (albedo * 0.3 + mix(rimColor, rimTint.rgb, rimTint.a) * 0.7) * max(lit.r, lit.b), back * sheetParams.z * step(0.01, rimStrength));
#else
  color += mix(rimColor, rimTint.rgb, rimTint.a) * smoothstep(0.66, 0.7, fres) * silhouette * rimStrength * (0.35 + 0.65 * sunlit);
#endif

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
  color = mix(color, glass.rgb + spec * 0.6 * (1.0 - facadeGlow), glass.a);
  if (abs(n.y) < 0.5) color += albedo * mix(vec3(1.0, 0.45, 0.75), rimTint.rgb, rimTint.a) * (1.0 - smoothstep(0.0, 9.0, vUV.y)) * 0.22 * night * (1.0 - glass.a);
#endif
  float fog = 1.0 - exp(-pow(dist * fogDensity, 2.0));
#ifdef FACADE
  fog *= 1.0 - 0.4 * facadeGlow;
#endif
#ifdef CITYKIT
  fog *= 1.0 - 0.35 * selfLitMask;
#endif
#if defined(DRESS_FLAGS) && defined(VERTEXCOLOR)
  color = mix(color, vColor.rgb * selfLit, litFlag);
  fog *= 1.0 - 0.35 * litFlag;
#endif
  color = mix(color, fogColor, clamp(fog, 0.0, 1.0));
#if defined(ALPHABLEND) && defined(TEXTURE)
  gl_FragColor = vec4(color, texel.a);
#else
  gl_FragColor = vec4(color, 1.0);
#endif
}
`;

/** Depth-only pass from the moon's orthographic camera. Same skinning path as the toon shader. */
export const SHADOW_DEPTH_VERTEX = /* glsl */ `
precision highp float;
attribute vec3 position;
#include<instancesDeclaration>
#include<bonesDeclaration>
#include<morphTargetsVertexGlobalDeclaration>
#include<morphTargetsVertexDeclaration>[0..maxSimultaneousMorphTargets]
uniform mat4 viewProjection;
varying float vDepth;

void main(void) {
  vec3 positionUpdated = position;
#include<morphTargetsVertexGlobal>
#include<morphTargetsVertex>[0..maxSimultaneousMorphTargets]
#include<instancesVertex>
#include<bonesVertex>
  gl_Position = viewProjection * finalWorld * vec4(positionUpdated, 1.0);
  vDepth = gl_Position.z / gl_Position.w * 0.5 + 0.5;
}
`;

export const SHADOW_DEPTH_FRAGMENT = /* glsl */ `
precision highp float;
varying float vDepth;

void main(void) {
  gl_FragColor = vec4(vDepth, 0.0, 0.0, 1.0);
}
`;
