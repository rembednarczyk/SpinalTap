// Niebo jak sklepienie kaplicy: lapis, równe rzędy złotych gwiazd na walcu biegnącym nad osią ulicy, malowane obłoki, łuna na zachodzie.
import { WSPOLNE } from './materialy.js';
export function kopula(THREE, U, lamp) {
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, depthTest: true, defines: { LAMP: lamp }, uniforms: { ...U },
    vertexShader: `out vec3 vR; void main() { vR = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: WSPOLNE + /* glsl */`in vec3 vR; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
    float gw(vec2 p, float r) { float a = atan(p.y, p.x), l = length(p); float o = r * (.34 + .66 * pow(abs(cos(a * 2.)), 9.) + .34 * pow(abs(sin(a * 2.)), 12.)); return smoothstep(o, o * .72, l); }
    float obl(vec2 p) { return szum(p) * .60 + szum(p * 2.1 + 3.) * .29 + szum(p * 4.3 + 7.) * .11; }
    void main() { vec3 r = normalize(vR); vec3 c = niebo(r); float h = r.y;
      vec4 f = texture(uFakt, vec2(atan(r.z, r.x) * 1.9, h * 1.4)); vec4 f2 = texture(uFakt, vec2(atan(r.z, r.x) * 5., h * 7.)); c *= .74 + .5 * f.r + .22 * (f2.g - .4); // laserunek lapisu
      // sklepienie: walec promienia 1 wokół osi ulicy, gwiazdy w mijankę
      float t = 1. / max(.02, length(r.yz)); float x = r.x * t, a = atan(r.z, r.y); vec2 q = vec2(x, a) / .092; q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), g = fract(q) - .5; float bl = exp(-abs(x) * .16) * smoothstep(.03, .22, h);
      float s = gw(g, .135); float mi = .75 + .45 * sin(uCzas * (.5 + hs(id)) + hs(id + 4.) * 6.) * hs(id + 9.); vec3 zl = vec3(1.0,.60,.20) * (mi + .4 * f2.r) * .92; c = mix(c, zl, s * bl * .95); c += zl * exp(-dot(g, g) * 90.) * .07 * bl;
      // obłoki po deszczu: długie laserunki kładzione płaskim pędzlem, od spodu podświetlone zachodem
      { float w = max(0., dot(normalize(r.xz), normalize(ZACH.xz)) * .5 + .5), az = atan(r.z, r.x); vec2 p = vec2(az * 5.5 + uCzas * .0015, h * 21.); float n = obl(p * vec2(1., .8) + vec2(1.6 * szum(p * .35), 0.)) + (f2.g - .5) * .16 + (f.r - .5) * .10; float pas = exp(-pow((h - .10) / .085, 2.)); float g1 = smoothstep(.50, .66, n) * pas, g2 = smoothstep(.60, .78, n) * pas; float spod = smoothstep(.0, .12, obl(p * vec2(1., .8) + vec2(1.6 * szum(p * .35), .45)) - n + .06);
        vec3 ci = mix(vec3(.040,.075,.175), vec3(.26,.13,.12), w), ja = mix(vec3(.22,.20,.24), vec3(1.35,.66,.30), w); c = mix(c, ci, g1 * .62); c = mix(c, ja, g2 * (.25 + .6 * spod) * .75); }
      o0 = vec4(c, 1.); o1 = vec4(.5, .5, 0., 0.); }` });
  const s = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); s.frustumCulled = false; s.renderOrder = 5; s.name = 'niebo'; return s;
}

/** Obłoki, które przecinają ikonostas w pasie: najtańsza i najmocniejsza miara jego wysokości. */
export function obloki(THREE, U, lamp) {
  const G = new THREE.Group(); G.name = 'obłoki'; const pasy = [[770, 0, 1500, 120, .95, 1.], [835, 118, 1150, 92, .80, 5.], [860, 268, 1000, 74, .62, 9.], [845, 395, 900, 52, .42, 14.]];
  for (const [x, y, sz, wy, sila, zi] of pasy) { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: { LAMP: lamp }, uniforms: { ...U, uP0: { value: new THREE.Vector4(sz, wy, sila, zi) } },
      vertexShader: `out vec2 vQ; out vec3 vP; void main() { vQ = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: WSPOLNE + `uniform vec4 uP0; in vec2 vQ; in vec3 vP; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; float ob(vec2 p) { return szum(p) * .55 + szum(p * 2.03 + 3.) * .27 + szum(p * 4.1 + 7.) * .18; }
      void main() { vec2 m = vQ * uP0.xy; vec2 p = m / vec2(130., 34.) + uP0.w * 7.3 + vec2(uCzas * .006, 0.); vec4 f = texture(uFakt, m / vec2(260., 120.)); float n = ob(p + .8 * vec2(ob(p * .6), 0.)) + (f.g - .5) * .14; float ks = uP0.w < 2. ? smoothstep(1., .25, vQ.y) : smoothstep(0., .4, vQ.y) * smoothstep(1., .55, vQ.y); float kr = smoothstep(0., .16, vQ.x) * smoothstep(1., .84, vQ.x); float sr = uP0.w < 2. ? 1. : mix(.55, 1., smoothstep(.10, .34, abs(vQ.x - .5))); float a = smoothstep(.34, .60, n * .75 + ks * .42 - .16) * ks * kr * sr * uP0.z;
        float gora = clamp(ob(p + vec2(0., .5)) - n + .5, 0., 1.); vec3 c = mix(vec3(.085,.135,.27), vec3(.55,.36,.27), smoothstep(.35, .75, 1. - gora) * smoothstep(20., 260., vP.y)); c = mix(c, vec3(.10,.165,.31), uP0.w < 2. ? .85 : .25); c *= .85 + .3 * f.r; o0 = vec4(c, a); o1 = vec4(.5, .5, 0., 0.); }` });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(sz, wy).rotateY(-Math.PI / 2).translate(x, y + wy / 2 - (zi < 2 ? 20 : 0), 95), m); s.renderOrder = 6; s.userData.bezCienia = true; G.add(s); }
  return G;
}
