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
