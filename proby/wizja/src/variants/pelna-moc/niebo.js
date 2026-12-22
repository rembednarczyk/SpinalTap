// Niebo malowane gwaszem: warstwy chmur kładzione płasko, od spodu podświetlone łuną miasta i wachlarza.
import * as THREE from 'three';
import { WSPOLNE, K } from './gl.js';
export const NIEBO_F = `
vec3 niebo(vec3 d){
  vec3 c = luna(d); if (d.y < -.02) return c; float h = max(d.y, .012);
  vec2 q = d.xz / (h + .16); float t = uCzas * .004;
  float a = texture(tSzum, q * .30 + vec2(t, 0.)).r, b = texture(tSzum, q * .74 + vec2(t * 1.7, .3)).r, e = texture(tSzum, q * 1.7 + vec2(t * 2., .1)).g; vec4 pe = texture(tPedzel, q * .62 + .2);
  float g = a * .60 + b * .30 + e * .16 + (pe.r - .5) * .16; // pędzel łamie krawędź chmury
  float od = max(dot(normalize(d), normalize(vec3(1., .34, .02))), 0.); float bl = pow(od, 11.);
  float k1 = ss(.45, .48, g), k2 = ss(.545, .57, g), k3 = ss(.64, .665, g);
  vec3 ch = mix(${K('#0b0c15')}, ${K('#1a1526')}, bl * .8); vec3 ja = mix(${K('#171722')}, ${K('#231a2a')}, bl); vec3 sw = mix(${K('#2b2937')}, ${K('#453040')}, bl);
  c = mix(c, ch, k1 * .70); c = mix(c, ja, k2 * .62); c = mix(c, sw, k3 * .60 * (.45 + .55 * bl)); c *= .90 + .2 * pe.g;
  float zd = max(dot(normalize(d), normalize(vec3(1., .30, .0))), 0.); c += (${K('#c0407c')} * .008 * pow(zd, 10.) + ${K('#ff7a5c')} * .030 * pow(zd, 30.)) * (.55 + .45 * k1 + .35 * k2) * ss(.02, .12, d.y); float zan = ss(.0, .10, d.y); return mix(luna(d), c, zan);
}`;
export function niebo(U) {
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: true, vertexShader: 'out vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `precision highp float; precision highp sampler3D; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; in vec3 vD; ${WSPOLNE} ${NIEBO_F} void main(){ o0 = vec4(niebo(normalize(vD)), 0.); o1 = vec4(.5, .5, 0., .45); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), m); s.frustumCulled = false; s.renderOrder = 4; s.name = 'niebo'; s.userData.bezCienia = true; return s;
}
