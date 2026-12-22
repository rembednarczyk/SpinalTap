// Postprocessing: zasłonięcie otoczenia, mokry granit z odbiciem (SSR), objętość mgły wokół lamp i smugi księżyca, głębia ostrości, poświata, film.
import * as THREE from 'three';
import { WSPOLNE } from './gl.js';
import { NIEBO_F } from './niebo.js';

const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const GL = `varying vec2 v; uniform sampler2D tGl; uniform mat4 uPI, uKM; uniform mat4 uVP; uniform vec2 uPx; uniform float uBl, uDl;
vec3 swiat(vec2 u, float d){ vec4 c = uPI * vec4(vec3(u, d) * 2. - 1., 1.); return (uKM * vec4(c.xyz / c.w, 1.)).xyz; }
float lin(float d){ return uBl * uDl / (uDl - d * (uDl - uBl)); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

export function post(renderer, U, { quality, ksiezycSwiatlo }) {
  const hi = quality === 'high', PU = { ...U, tGl: { value: null }, uPI: { value: new THREE.Matrix4() }, uKM: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uBl: { value: 0.3 }, uDl: { value: 4000 } };
  const sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const mat = (f, u = {}, x = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: { ...PU, ...u }, depthTest: false, depthWrite: false, ...x });
  const HF = THREE.HalfFloatType, rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o });
  const R = { sc: rt({ depthBuffer: true, samples: hi ? 4 : 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), ao: rt(), ao2: rt(), vol: rt(), vol2: rt(), a: rt(), b: rt(), bl: Array.from({ length: 6 }, () => rt()), up: Array.from({ length: 5 }, () => rt()) };
  R.sc.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); R.sc.depthTexture.minFilter = R.sc.depthTexture.magFilter = THREE.NearestFilter; PU.tGl.value = R.sc.depthTexture;

  const ao = mat(`${GL} void main(){
    float d = texture2D(tGl, v).x; if (d >= 1.) { gl_FragColor = vec4(1.); return; } vec3 p = swiat(v, d); float z = lin(d);
    vec2 e = uPx; vec3 a = swiat(v + vec2(e.x, 0.), texture2D(tGl, v + vec2(e.x, 0.)).x), b = swiat(v - vec2(e.x, 0.), texture2D(tGl, v - vec2(e.x, 0.)).x), c = swiat(v + vec2(0., e.y), texture2D(tGl, v + vec2(0., e.y)).x), f = swiat(v - vec2(0., e.y), texture2D(tGl, v - vec2(0., e.y)).x);
    vec3 dx = abs(dot(a - p, a - p)) < abs(dot(b - p, b - p)) ? a - p : p - b, dy = abs(dot(c - p, c - p)) < abs(dot(f - p, f - p)) ? c - p : p - f; vec3 n = normalize(cross(dx, dy));
    float s = 0., wW = 0., fi = ign(gl_FragCoord.xy) * 6.2832, sk = uVP[1][1]; vec2 as = vec2(uPx.y / uPx.x, 1.); as = vec2(uPx.x / uPx.y, 1.);
    for (int i = 0; i < ${hi ? 14 : 8}; i++) { float t = (float(i) + .5) / ${hi ? '14.' : '8.'}, r = mix(.05, z > 60. ? 6. : 1.25, t * t); float an = fi + float(i) * 2.39996; vec2 o = vec2(cos(an), sin(an)) * as * min(r * uPI[1][1] * 0. + r / z * uSk, .12); vec2 u = v + o; vec3 k = swiat(u, texture2D(tGl, u).x) - p; float l = length(k); float w = 1.; s += w * max(dot(k / max(l, 1e-4), n) - .06, 0.) * smoothstep(r * 3.2 + .1, r * .8, l); wW += w; }
    gl_FragColor = vec4(clamp(1. - 1.75 * s / wW, 0., 1.)); }`.replace('uniform float uBl', 'uniform float uSk; uniform float uBl'), { uSk: { value: 1 } });
  const roz = (kol) => mat(`${GL} uniform sampler2D tA; uniform vec2 uA; void main(){ float z = lin(texture2D(tGl, v).x); vec4 s = vec4(0.); float w = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 u = v + vec2(x, y) * uA; float q = lin(texture2D(tGl, u).x), g = exp(-abs(q - z) / (z * .03 + .05)) * exp(-float(x*x + y*y) * .18) + 1e-4; s += texture2D(tA, u) * g; w += g; } gl_FragColor = s / w; }`, { tA: { value: null }, uA: { value: new THREE.Vector2() } });
  const rozAO = roz(), rozV = roz();

  // mgła: marsz przez objętość światła lamp i mapę cienia księżyca
  const vol = mat(`#include <packing>\n${GL} ${WSPOLNE} uniform sampler2D tCien; uniform mat4 uCienM; uniform float uKsMoc;
    float cien(vec3 p){ vec4 c = uCienM * vec4(p, 1.); vec3 q = c.xyz / c.w; if (q.x < .01 || q.x > .99 || q.y < .01 || q.y > .99) return 1.; return step(q.z - .002, unpackRGBAToDepth(texture2D(tCien, q.xy))); }
    void main(){ float d = texture2D(tGl, v).x; vec3 p = swiat(v, d), o = uKM[3].xyz, r = p - o; float L = length(r); r /= L; L = min(L, 190.);
      const int N = ${hi ? 34 : 18}; float j = ign(gl_FragCoord.xy); vec3 s = vec3(0.); float mk = max(dot(r, uKsiezyc), 0.), faz = .05 + .34 * pow(mk, 8.) + .18 * pow(mk, 3.), prev = 0.;
      for (int i = 0; i < N; i++) { float t = pow((float(i) + j) / float(N), 1.7) * L, dt = t - prev; prev = t; vec3 a = o + r * t; float g = texture2D(tSzum, a.xz / 31. + vec2(uCzas * .012, a.y * .045)).r * .75 + texture2D(tSzum, a.xz / 9. + vec2(-uCzas * .02, a.y * .12)).g * .45; g = .30 + 1.25 * smoothstep(.35, .85, g); float h = exp(-max(a.y, 0.) / 16.);
        vec4 l = swiatloL(a); s += dt * exp(-t * .006) * ((uBursztyn * l.w * .0042 + swiatloK(a) * .005) * g * (.35 + .65 * h) + SREBRO * uKsMoc * cien(a) * faz * .0026 * g * h); }
      gl_FragColor = vec4(s, 1.); }`, { tCien: { value: null }, uCienM: { value: new THREE.Matrix4() }, uKsMoc: { value: 1 } });

  // złożenie z odbiciem w mokrym granicie
  const zloz = mat(`${GL} ${WSPOLNE} ${NIEBO_F} uniform sampler2D tS, tAO, tV; uniform vec3 uGl;
    float gleb(vec2 u){ return lin(texture2D(tGl, u).x); }
    void main(){ vec4 s = texture2D(tS, v); vec3 c = s.rgb; float ao = texture2D(tAO, v).x; float lu = dot(c, vec3(.3,.6,.1)); c *= mix(ao, 1., smoothstep(.5, 2.2, lu)); float d = texture2D(tGl, v).x;
      if (s.a < .5 && d < 1.) { vec3 p = swiat(v, d), V = normalize(p - uKM[3].xyz); float od = distance(p, uKM[3].xyz), pu = kaluza(p.xz);
        vec4 n1 = texture2D(tSzum, p.xz / 1.4), n2 = texture2D(tSzum, p.xz / .37 + .5); float fal = mix(.030, .0025, pu) / (1. + od * .03); vec3 N = normalize(vec3((n1.r - .5) * 2. * fal + (n2.g - .5) * fal, 1., (n1.g - .5) * 2. * fal + (n2.r - .5) * fal));
        // płyty leżą odrobinę krzywo: odbicie łamie się na fugach
        vec3 r = reflect(V, N); r.y = max(r.y, .01); r = normalize(r); float F = .035 + .965 * pow(1. - max(dot(-V, N), 0.), 5.); F = mix(F * .62 + .03, F * .92 + .03, pu); F *= 1. - .35 * smoothstep(.5, .7, texture2D(tSzum, p.xz / 9.).r) * (1. - pu);
        float t = .12, tp = 0.; vec2 hu = vec2(-1.); float j = ign(gl_FragCoord.xy); t *= 1. + j * .25; float hd = 0.; bool traf = false;
        for (int i = 0; i < ${hi ? 44 : 26}; i++) { vec4 k = uVP * vec4(p + r * t, 1.); if (k.w < .05) break; vec2 u = k.xy / k.w * .5 + .5; if (u.x < -.02 || u.x > 1.02 || u.y > 1. || u.y < 0.) break; float g = gleb(u), dz = k.w - g; if (dz > 0. && dz < .25 + (t - tp) * 1.6 + g * .01) { float a = tp, b = t; for (int m = 0; m < 5; m++) { float e = (a + b) * .5; vec4 kk = uVP * vec4(p + r * e, 1.); vec2 uu = kk.xy / kk.w * .5 + .5; if (kk.w > gleb(uu)) { b = e; u = uu; } else a = e; } hu = u; hd = b; traf = true; break; } tp = t; t *= ${hi ? '1.19' : '1.34'}; }
        vec3 od0 = min(niebo(r), vec3(1.6)) * mix(.85, 1., pu); vec4 kl = uVP * vec4(p + r * 400., 1.); 
        vec3 o = od0; if (traf) { float lod = mix(clamp(1.6 + log2(1. + hd * .55), 0., 5.), .4, pu); float roz = mix(.012 + .05 * clamp(hd / 30., 0., 1.), .0015, pu); o = vec3(0.); float w = 0.; for (int i = -3; i <= 3; i++) { float g = exp(-float(i*i) * .16); vec2 u = hu + vec2((j - .5) * roz * .12, float(i) * roz * .36 + (j - .5) * roz * .3); vec3 e = textureLod(tS, clamp(u, .001, .999), lod).rgb; o += min(e, vec3(9.)) * g; w += g; } o /= w; vec2 kr = smoothstep(vec2(0.), vec2(.06), hu) * smoothstep(vec2(0.), vec2(.06), 1. - hu); o = mix(od0 * .25, o, kr.x * kr.y); }
        else if (kl.w > 0.) { vec2 u = kl.xy / kl.w * .5 + .5; if (u.y < 1. && u.x > 0. && u.x < 1.) o = gleb(u) > 400. ? min(textureLod(tS, u, 2.5).rgb, vec3(6.)) : min(textureLod(tS, u, 4.).rgb, vec3(1.)) * .5; else o = od0 * .35; }
        c += o * F * mix(ao, 1., .5) * (1. - mglaIle(uKM[3].xyz, p)); }
      c += texture2D(tV, v).rgb; gl_FragColor = vec4(c, 1.); }`, { tS: { value: R.sc.texture }, tAO: { value: R.ao2.texture }, tV: { value: R.vol2.texture }, uGl: { value: new THREE.Vector3() } });

  // głębia ostrości: krąg rozmycia z odległości, zbieranie spiralą
  const ostr = mat(`${GL} uniform sampler2D tS; uniform float uOstr, uPrz, uMaks; float koc(float z){ return clamp((1. / uOstr - 1. / z) * uPrz, -uMaks, uMaks * .35); }
    void main(){ float z = lin(texture2D(tGl, v).x), c0 = koc(z); vec4 s = vec4(texture2D(tS, v).rgb, 1.); float j = ign(gl_FragCoord.xy) * 6.2832; vec2 as = vec2(uPx.x / uPx.y, 1.);
      for (int i = 0; i < ${hi ? 28 : 12}; i++) { float r = sqrt((float(i) + .5) / ${hi ? '28.' : '12.'}), a = float(i) * 2.39996 + j; vec2 o = vec2(cos(a), sin(a)) * r * uMaks; vec2 u = v + o * as; float zk = lin(texture2D(tGl, u).x), ck = koc(zk); float cc = zk < z - .05 ? abs(ck) : min(abs(ck), abs(c0)); float w = smoothstep(r * uMaks - .0012, r * uMaks + .0002, cc); s += vec4(min(texture2D(tS, u).rgb, vec3(24.)), 1.) * w; }
      gl_FragColor = vec4(s.rgb / s.a, 1.); }`, { tS: { value: R.a.texture }, uOstr: { value: 20 }, uPrz: { value: 0.02 }, uMaks: { value: 0.006 } });

  const dol = mat(`varying vec2 v; uniform sampler2D tA; uniform vec2 uA; uniform float uProg; vec3 g(vec2 u){ vec3 c = min(texture2D(tA, u).rgb, vec3(40.)); if (uProg > 0.) { float l = max(c.r, max(c.g, c.b)); c *= 1. / (1. + l * .06) * smoothstep(uProg * .3, uProg * 2.2, l); } return c; }
    void main(){ vec3 c = g(v) * .125; for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.); c += g(v + o * uA) * .125; c += g(v + o * uA * 2.) * .03125; c += (i == 0 ? g(v + vec2(uA.x * 2., 0.)) : i == 1 ? g(v - vec2(uA.x * 2., 0.)) : i == 2 ? g(v + vec2(0., uA.y * 2.)) : g(v - vec2(0., uA.y * 2.))) * .0625; } gl_FragColor = vec4(c, 1.); }`, { tA: { value: null }, uA: { value: new THREE.Vector2() }, uProg: { value: 0 } });
  const gora = mat(`varying vec2 v; uniform sampler2D tA, tB; uniform vec2 uA; uniform float uM; void main(){ vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture2D(tA, v + vec2(x, y) * uA).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. * uM + texture2D(tB, v).rgb, 1.); }`, { tA: { value: null }, tB: { value: null }, uA: { value: new THREE.Vector2() }, uM: { value: 1 } });

  // film: ekspozycja, krzywa, halacja, winieta, ziarno
  const film = mat(`varying vec2 v; uniform sampler2D tS, tB, tB2; uniform vec2 uPx; uniform float uCzas, uEks; float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 krzywa(vec3 x){ x = max(x - .0095, 0.); return clamp((x * (2.45 * x + .045)) / (x * (2.20 * x + .66) + .125), 0., 1.); }
    void main(){ vec2 k = v - .5; vec3 c = texture2D(tS, v).rgb; vec3 b = texture2D(tB, v).rgb; c = c + b * .050; c += texture2D(tB2, v).rgb * vec3(.030, .012, .005);
      c *= uEks * (1. - .55 * smoothstep(.25, 1.05, length(k * vec2(1.05, 1.15)) * 1.15)); c = krzywa(c); float l = dot(c, vec3(.27,.62,.11));
      { float cl = 1. - smoothstep(.02, .34, l); c = mix(c, vec3(l) * vec3(.72, 1.03, 1.10), cl * .50) + vec3(.0, .003, .0035) * cl; } // cienie idą w srebro nocy, ciepło zostaje w światłach c = mix(vec3(l), c, 1.06);
      float zi = (h(gl_FragCoord.xy + fract(floor(uCzas * 24.) * vec2(.713, .377)) * 511.) + h(gl_FragCoord.xy * 1.31 + fract(floor(uCzas * 24.) * vec2(.137, .911)) * 317.) - 1.); c = pow(max(c, 0.), vec3(1. / 2.2)); c += zi * .022 * (1. - .6 * l); gl_FragColor = vec4(c, 1.); }`, { tS: { value: null }, tB: { value: null }, tB2: { value: null }, uEks: { value: 1.66 } });

  const krok = (m, cel) => { q.material = m; renderer.setRenderTarget(cel); renderer.render(sc, oc); };
  let W = 0, H = 0; const set = (r, s) => r.setSize(Math.max(1, Math.ceil(W * s)), Math.max(1, Math.ceil(H * s)));
  return {
    R, film, ostr, vol,
    resize(w, h) { W = w; H = h; set(R.sc, 1); set(R.a, 1); set(R.b, 1); const s = hi ? 0.5 : 0.34; set(R.ao, hi ? 0.75 : 0.5); set(R.ao2, hi ? 0.75 : 0.5); set(R.vol, s); set(R.vol2, s); R.bl.forEach((r, i) => set(r, 0.5 ** (i + 1))); R.up.forEach((r, i) => set(r, 0.5 ** (i + 1))); PU.uPx.value.set(1 / W, 1 / H); },
    rysuj(scena, cam, dof) {
      const auto = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(R.sc); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scena, cam);
      PU.uPI.value.copy(cam.projectionMatrixInverse); PU.uKM.value.copy(cam.matrixWorld); PU.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); PU.uBl.value = cam.near; PU.uDl.value = cam.far;
      ao.uniforms.uSk.value = 0.5 * cam.projectionMatrix.elements[5]; krok(ao, R.ao); rozAO.uniforms.tA.value = R.ao.texture; rozAO.uniforms.uA.value.set(1 / R.ao.width, 1 / R.ao.height); krok(rozAO, R.ao2);
      const s = ksiezycSwiatlo.shadow; vol.uniforms.tCien.value = s.map?.texture ?? null; vol.uniforms.uCienM.value.copy(s.matrix); krok(vol, R.vol); rozV.uniforms.tA.value = R.vol.texture; rozV.uniforms.uA.value.set(1 / R.vol.width, 1 / R.vol.height); krok(rozV, R.vol2);
      krok(zloz, R.a); let src = R.a; if (dof) { ostr.uniforms.uOstr.value = dof.ostrosc; ostr.uniforms.uPrz.value = dof.przyslona; ostr.uniforms.uMaks.value = dof.maks ?? 0.006; krok(ostr, R.b); src = R.b; }
      let a = src; R.bl.forEach((r, i) => { dol.uniforms.tA.value = a.texture; dol.uniforms.uA.value.set(1 / a.width, 1 / a.height); dol.uniforms.uProg.value = i ? 0 : 1; krok(dol, r); a = r; });
      for (let i = 4; i >= 0; i--) { gora.uniforms.tA.value = a.texture; gora.uniforms.tB.value = R.bl[i].texture; gora.uniforms.uA.value.set(1 / a.width, 1 / a.height); gora.uniforms.uM.value = 1.15; krok(gora, R.up[i]); a = R.up[i]; }
      film.uniforms.tS.value = src.texture; film.uniforms.tB.value = R.up[0].texture; film.uniforms.tB2.value = R.up[3].texture; krok(film, null); renderer.autoClear = auto;
    },
    dispose() { for (const r of [R.sc, R.ao, R.ao2, R.vol, R.vol2, R.a, R.b, ...R.bl, ...R.up]) r.dispose(); R.sc.depthTexture.dispose(); for (const m of [ao, rozAO, rozV, vol, zloz, ostr, dol, gora, film]) m.dispose(); q.geometry.dispose(); },
  };
}
