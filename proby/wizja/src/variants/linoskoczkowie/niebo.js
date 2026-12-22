// Niebo po ulewie: przejaśnienie wokół księżyca w pełni, chmury podświetlone od tyłu, gwiazdy w lukach.
import * as THREE from 'three';
import { WSPOLNE } from './gl.js';

export const NIEBO_F = `
vec3 niebo(vec3 d){
  vec3 c = niebo0(d); float m = max(dot(d, uKsiezyc), 0.);
  vec2 p = d.xz / (max(d.y, 0.) + .16); vec2 w = vec2(uCzas * .0016, uCzas * .0009);
  float a = texture2D(tSzum, p * .062 + w + .13).r, b = texture2D(tSzum, p * .19 + w * 2.3 + .4).g, e = texture2D(tSzum, p * .52 + w * 3.).g;
  float g = a * .66 + b * .30 + e * .13; float luka = .16 * pow(m, 7.);  // przejaśnienie trzyma się księżyca
  float ch = smoothstep(.43 + luka, .63 + luka, g) * smoothstep(-.02, .10, d.y);
  float g2 = texture2D(tSzum, (p + (uKsiezyc.xz / (uKsiezyc.y + .16) - p) * .035) * .062 + w + .13).r * .66 + b * .30 + e * .13; float brzeg = clamp((g - g2) * 5. + .35, 0., 1.);
  vec3 chmura = vec3(.013,.019,.019) + SREBRO * ((.050 + .34 * pow(m, 30.) + .12 * pow(m, 6.)) * mix(.12, 1.35, brzeg) * (1. - .55 * ch) + .030 * brzeg);
  chmura += vec3(.05,.027,.010) * exp(-d.y * 7.);
  // tarcza księżyca
  float ks = .0335; vec3 mx = normalize(cross(vec3(0., 1., 0.), uKsiezyc)), my = cross(uKsiezyc, mx); vec2 k = vec2(dot(d, mx), dot(d, my)) / ks; float r = length(k);
  float ta = smoothstep(1., .955, r) * step(0., dot(d, uKsiezyc)); float mo = texture2D(tSzum, k * .13 + .62).r * .65 + texture2D(tSzum, k * .34 + .1).g * .35; vec3 tarcza = vec3(.92,.96,.93) * mix(2.6, .95, smoothstep(.42, .66, mo)) * (1. - .28 * r * r);
  float gw = 0.; vec2 q = vec2(atan(d.x, d.z) * 90., d.y * 120.); vec2 i = floor(q); float s = h21(i); if (s > .955) { vec2 o = fract(q) - .5 - (vec2(h21(i + 3.), h21(i + 9.)) - .5) * .6; gw = smoothstep(.11, .0, length(o)) * (s - .955) * 22. * (.75 + .25 * sin(uCzas * (1. + s * 3.) + s * 90.)); }
  c += SREBRO * gw * .45 * smoothstep(.08, .4, d.y) * (1. - pow(m, 40.));
  c = mix(c, tarcza, ta);
  return mix(c, chmura, ch * mix(1., .55, ta));
}`;

export function niebo(U) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(vD * 1000. + cameraPosition, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; ${WSPOLNE} ${NIEBO_F} void main(){ gl_FragColor = vec4(niebo(normalize(vD)), 1.); }` });
  const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), m); s.frustumCulled = false; s.renderOrder = 10; s.onBeforeRender = () => {}; s.name = 'niebo';
  return s;
}

/** Mapa otoczenia dla odbić: samo niebo i ciepły pas lamp na wysokości ulicy. */
export function otoczenie(renderer, U) {
  const sc = new THREE.Scene(), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; ${WSPOLNE} ${NIEBO_F} void main(){ vec3 d = normalize(vD); vec3 c = d.y > 0. ? niebo(d) : vec3(.010,.012,.011); c = min(c, vec3(1.4)); float az = atan(d.x, d.z); float dom = .16 + .10 * step(.4, fract(az * 2.3)); c = mix(c, vec3(.012,.014,.013), smoothstep(dom + .02, dom, d.y)); vec2 g = vec2(fract(az * 9.) - .5, (d.y - .05 - .05 * sin(az * 7.)) * 16.); c += vec3(1.,.64,.30) * 1.6 * smoothstep(.22, .0, length(g)); gl_FragColor = vec4(c, 1.); }` });
  sc.add(new THREE.Mesh(new THREE.IcosahedronGeometry(10, 5), m)); const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(sc, 0, 0.1, 100, { size: 128 }); p.dispose(); m.dispose(); return rt;
}
