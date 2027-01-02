import { FIGURE_NEON_VERTEX } from "./figure-neon";
import { LEAF_WIND_GLSL } from "./leaf-wind";
import { STEPS_VERTEX_GLSL } from "./toon-city";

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
#ifdef LEGGINGS
varying float vRestHeight;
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
#ifdef DRESS_FLAGS
${LEAF_WIND_GLSL}#endif
${STEPS_VERTEX_GLSL}${FIGURE_NEON_VERTEX.declare}

void main(void) {
  // Face expressions of imported models (blink, mouth) move positions only.
  vec3 positionUpdated = position;
  vec3 normalUpdated = normal;
#ifdef LEGGINGS
  vRestHeight = position.y;
#endif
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
#ifdef DRESS_FLAGS
  wp.xyz += leafWind(wp.xyz, normal);
#endif
#ifdef MAP_GROUND
  vec3 onRamp = wp.xyz;
  stepsMorph(onRamp, nw, uv2);
  wp = vec4(onRamp, wp.w);
#endif
  vWorldPos = wp.xyz;
${FIGURE_NEON_VERTEX.main}#ifdef SHEET_VERTEX_TONE
  // The crowd's run evenly over a body (crowd-puppet.ts): made one length at each corner, they bent the edge of the light along the triangles.
  vNormal = nw;
#else
  vNormal = normalize(nw);
#endif
#ifdef SHEET
  // A normal kept short says a gleam, which has no outline (head-form.ts); the ink is told of it below.
  if (dot(normal, normal) < 0.25) vNormal *= 0.5;
#endif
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
