import { CUT_EDGE } from "./cut-outs";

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
#ifdef ALPHATEST
attribute vec2 uv;
varying vec2 vUV;
#endif

void main(void) {
#ifdef ALPHATEST
  vUV = uv;
#endif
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
#ifdef ALPHATEST
varying vec2 vUV;
uniform sampler2D baseSampler;
#endif

void main(void) {
#ifdef ALPHATEST
  // The holes of cut-out cloth let the light through (G-493), at the toon pass's edge.
  if (texture2D(baseSampler, vUV).a < ${CUT_EDGE}) discard;
#endif
  gl_FragColor = vec4(vDepth, 0.0, 0.0, 1.0);
}
`;
