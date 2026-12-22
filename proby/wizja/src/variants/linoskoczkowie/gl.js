// Wspólny GLSL: niebo bazowe, mgła, objętość światła lamp, i fabryka materiałów na bazie MeshStandardMaterial.
import * as THREE from 'three';

export const WSPOLNE = /* glsl */`
uniform float uCzas; uniform sampler2D tSzum; uniform vec3 uKsiezyc;
uniform highp sampler3D tSw; uniform highp sampler3D tSwK; uniform vec3 uSwMin; uniform vec3 uSwRoz; uniform vec3 uBursztyn;
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 h31(float p){ vec3 q = fract(vec3(p) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
const vec3 SREBRO = vec3(.76, .86, .86);
// niebo bez chmur: ten sam kolor przejmuje mgła, więc dal wtapia się w niebo
vec3 niebo0(vec3 d){
  float h = max(d.y, 0.), m = max(dot(d, uKsiezyc), 0.);
  vec3 c = mix(vec3(.058, .080, .078), vec3(.0065, .0115, .0120), pow(h, .5));
  c += SREBRO * (.10 * pow(m, 260.) + .060 * pow(m, 30.) + .026 * pow(m, 5.));
  c += vec3(.085, .046, .017) * exp(-h * 13.) * .55;
  return c;
}
float mglaIle(vec3 a, vec3 b){
  vec3 v = b - a; float d = length(v), dy = v.y, H = 70.;
  float w = abs(dy) < .5 ? exp(-a.y / H) : H * (exp(-a.y / H) - exp(-b.y / H)) / dy;
  float H2 = 13., w2 = abs(dy) < .5 ? exp(-max(a.y, 0.) / H2) : H2 * (exp(-max(a.y, 0.) / H2) - exp(-max(b.y, 0.) / H2)) / dy;
  return 1. - exp(-d * (.00018 + .00054 * max(w, 0.)) - min(d, 1400.) * .0011 * clamp(w2, 0., 1.));
}
vec3 mgla(vec3 c, vec3 wp){ vec3 v = wp - cameraPosition; float f = mglaIle(cameraPosition, wp); return mix(c, niebo0(normalize(v)) * 1.05, f); }
// L1: xyz kierunek ku lampom razy natężenie, w = natężenie
vec4 swiatloL(vec3 p){ vec3 q = (p - uSwMin) / uSwRoz; vec3 e = smoothstep(vec3(0.), vec3(.02), q) * smoothstep(vec3(0.), vec3(.02), 1. - q); return texture(tSw, q) * e.x * e.y * e.z; }
vec3 swiatloK(vec3 p){ vec3 q = (p - uSwMin) / uSwRoz; if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return vec3(0.); return texture(tSwK, q).rgb; }
float kaluza(vec2 xz){ float a = texture2D(tSzum, xz / 23.).r, b = texture2D(tSzum, xz / 5.3 + .37).g; return smoothstep(.47, .61, a * .72 + b * .30); }
`;

/** kod: GLSL działający na: alb, chrop, met, N (świat), emis, przepusc, P (metry na powierzchni), T, B, wp, V (do kamery), vMuv, vM1, vDane */
export function fabryka(U) {
  return (kod, { alfa = '1.', strona = THREE.FrontSide, env = 1, wlasne = {}, pre = '', wierz = '', przezr = false, zapisGl = true, lampy = 1, po = '', nazwa = '' } = {}) => {
    const m = new THREE.MeshStandardMaterial({ side: strona, transparent: przezr, depthWrite: zapisGl });
    m.envMapIntensity = env; m.shadowSide = strona === THREE.DoubleSide ? THREE.DoubleSide : THREE.BackSide;
    m.customProgramCacheKey = () => `${nazwa}|${kod.length}|${kod}|${alfa}|${lampy}|${wierz}|${po}`;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, wlasne);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 dane; attribute vec2 uv1; attribute vec2 wym; attribute float aLos; varying vec3 vWP; varying vec2 vMuv; varying vec2 vM1; varying vec4 vDane; varying vec2 vWym; varying float vLos; uniform float uCzas; ${pre.includes('//V') ? pre : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${wierz}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp4 = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
        wp4 = instanceMatrix * wp4;
        #endif
        vWP = (modelMatrix * wp4).xyz; vMuv = uv; vM1 = uv1; vDane = dane; vWym = wym; vLos = aLos;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP; varying vec2 vMuv; varying vec2 vM1; varying vec4 vDane; varying vec2 vWym; varying float vLos;
        ${WSPOLNE}
        uniform sampler2D tTynk; uniform sampler2D tCegla; uniform sampler2D tDach; uniform sampler2D tGranit; uniform sampler2D tSiec; uniform sampler2D tLitery;
        ${pre.includes('//V') ? '' : pre}
        vec3 nmap(vec4 t, vec3 T, vec3 B, vec3 N, float s){ vec2 n = (t.xy * 2. - 1.) * s; return normalize(T * n.x + B * n.y + N); }`)
        .replace('#include <normal_fragment_maps>', `
        vec3 wp = vWP, V = normalize(cameraPosition - wp), N = normalize(inverseTransformDirection(normal, viewMatrix));
        vec3 T = abs(N.y) > .97 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), N)), B = cross(N, T); vec2 P = vec2(dot(wp, T), dot(wp, B));
        vec3 alb = vec3(.5), emis = vec3(0.); float chrop = .9, met = 0., przepusc = 0., polysk = 1.;
        ${kod}
        diffuseColor.rgb = alb; roughnessFactor = clamp(chrop, .04, 1.); metalnessFactor = met; totalEmissiveRadiance = emis;
        normal = normalize((viewMatrix * vec4(N, 0.)).xyz);`)
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor *= polysk; material.specularF90 *= polysk;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        ${lampy ? `{ vec4 L = swiatloL(wp + N * .35); float I = L.w; vec3 dl = L.xyz / max(I, 1e-4); float r = clamp(length(dl), 0., 1.); vec3 D = r > .01 ? dl / r : N;
          float nl = dot(N, D), dif = mix(.24 + .26 * nl, max(nl, 0.), r * .95); dif += przepusc * max(-nl, 0.);
          vec3 kol = uBursztyn, spl = swiatloK(wp + N * .35);
          reflectedLight.directDiffuse += material.diffuseColor * (kol * I * dif + spl) * float(${lampy});
          vec3 Hv = normalize(D + V); float nh = max(dot(N, Hv), 0.), a = max(roughnessFactor * roughnessFactor, .02), a2 = a * a, dd = nh * nh * (a2 - 1.) + 1.;
          float sp = min(a2 / (3.14159 * dd * dd) * .25, 12.) * max(nl, 0.) * r; float fr = pow(1. - max(dot(V, Hv), 0.), 5.);
          reflectedLight.directSpecular += (material.specularColor + (1. - material.specularColor) * fr * .6) * kol * I * sp * float(${lampy}); }` : ''}`)
        .replace('#include <opaque_fragment>', `{ vec3 c = outgoingLight; ${po} if (!(c.r + c.g + c.b < 1e5)) c = vec3(.01); gl_FragColor = vec4(mgla(c, vWP), ${alfa}); }`)
        .replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '').replace('#include <fog_fragment>', '').replace('#include <premultiplied_alpha_fragment>', '');
    };
    return m;
  };
}

/** Kafelkowe tekstury liczone raz na karcie graficznej. */
export function tekstury(renderer, siecTex, rozm = 1024) {
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const G = `precision highp float; varying vec2 v;
  float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float n(vec2 p, float k){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); vec2 a = mod(i, k), b = mod(i + 1., k); return mix(mix(h2(a), h2(vec2(b.x, a.y)), f.x), mix(h2(vec2(a.x, b.y)), h2(b), f.x), f.y); }
  float fbm(vec2 p, float k){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * n(p * k + float(i) * 17., k); k *= 2.; a *= .52; } return s; }
  float wor(vec2 p, float k){ p *= k; vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), c = mod(i + g, k); vec2 r = g + vec2(h2(c), h2(c + 71.)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }
  `;
  const zrob = (cialo, normal, s = rozm) => {
    const rt = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
    q.material = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: normal ? `${G} vec4 H(vec2 v){ ${cialo} } void main(){ float e = ${(1 / s).toFixed(6)}; vec4 a = H(v); float x = H(fract(v + vec2(e, 0.))).x - H(fract(v - vec2(e, 0.))).x, y = H(fract(v + vec2(0., e))).x - H(fract(v - vec2(0., e))).x; vec3 m = normalize(vec3(-x * ${normal.toFixed(1)}, -y * ${normal.toFixed(1)}, 1.)); gl_FragColor = vec4(m.xy * .5 + .5, a.y, a.z); }` : `${G} void main(){ ${cialo} }` });
    const st = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(st); q.material.dispose(); return rt;
  };
  const szum = zrob('float a = fbm(v, 4.), b = fbm(v + .5, 14.), c = wor(v + (vec2(n(v*8.,8.), n(v*8.+3.,8.))-.5)*.05, 9.), d = n(v * 256., 256.); gl_FragColor = vec4(clamp((a - .22) * 1.75, 0., 1.), clamp((b - .22) * 1.75, 0., 1.), c, d);', 0);
  // tynk 3 m: zaciągnięcia kielni, ziarno, włosowate pęknięcia
  const tynk = zrob('float g = n(v * 300., 300.) * .10 + n(v * 120., 120.) * .22, k = fbm(vec2(v.x, v.y) + .3, 6.), p = wor(v + (vec2(fbm(v, 9.), fbm(v + .4, 9.)) - .5) * .12, 5.), r = 1. - smoothstep(.0, .022, p); float h = k * 1.6 + g * .6 - r * .35; return vec4(h, g * 1.6 + k * .5, r, 0.);', 5);
  // cegła: 1,04 × 0,6 m
  const cegla = zrob('vec2 p = v * vec2(4., 8.); float w = mod(floor(p.y), 2.); p.x += w * .5; vec2 i = vec2(mod(floor(p.x), 4.), floor(p.y)), f = fract(p); vec2 b = min(f, 1. - f) * vec2(.26, .075); float e = min(b.x, b.y) + (fbm(v, 24.) - .5) * .004; float m = smoothstep(.003, .009, e); float l = h2(i + 3.); return vec4(m * (1. + .5 * (l - .5)) + fbm(v, 30.) * .35, l, 1. - m, 0.);', 6);
  // karpiówka w łuskę: 1,6 × 1,6 m
  const dach = zrob('vec2 p = v * vec2(8., 10.); float h = 0., l = 0., kr = 1.; for (int j = 1; j >= 0; j--) { float y = floor(p.y) + float(j); float w = mod(y, 2.) * .5; float x = p.x + w; vec2 i = vec2(mod(floor(x), 8.), mod(y, 10.)); vec2 f = vec2(fract(x) - .5, p.y - y + 1.); /* łuska wisi od y+1 w dół do y-0.6 */ float dl = 1. - f.y; float d = length(vec2(f.x, max(0., (dl + .95) - 1.18) )) ; bool w1 = abs(f.x) < .485 && (dl < .35 || length(vec2(f.x * .92, dl - .35)) < .46); if (w1 && l == 0.) { h = .35 + dl * .8 + (.25 - f.x * f.x) * .35 + (h2(i) - .5) * .25; l = .02 + h2(i + 5.); kr = 0.; } } return vec4(h, l, kr, 0.);', 5);
  // granit płomieniowany 1 m
  const granit = zrob('float a = n(v * 90., 90.), b = n(v * 200., 200.), c = fbm(v, 12.), s = step(.80, n(v * 150. + 9., 150.)) - step(.78, n(v * 170. + 5., 170.)); return vec4(a * .5 + b * .3 + c * .9, .5 + s * .35 + (c - .5) * .6, a, 0.);', 3);
  q.geometry.dispose();
  const U = { tSzum: szum, tTynk: tynk, tCegla: cegla, tDach: dach, tGranit: granit };
  return { U: { ...Object.fromEntries(Object.entries(U).map(([k, r]) => [k, { value: r.texture }])), tSiec: { value: siecTex } }, dispose() { for (const r of Object.values(U)) r.dispose(); siecTex.dispose(); } };
}
