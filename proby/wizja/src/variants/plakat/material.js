// Jeden materiał z trybami. Wynik: dwie tekstury krycia farb (MRT), bez kolorów. Światło jest dwutonowe, cień to nadruk błękitu i tuszu kredką.
import * as THREE from 'three';

const VERT = /* glsl */`
in vec4 dane;
#ifdef Z_LOS
in float los;
flat out float vLos;
#endif
out vec3 vW; out vec3 vN; out vec2 vUv; flat out vec4 vD; out vec3 vL;
uniform float uT;
#ifdef RUCH
${'uniform vec4 uRuch;'}
#endif
void main() {
  vec4 p = vec4(position, 1.); vec3 n = normal; vL = position;
  #ifdef FALA
    // płótno na sznurze: u góry trzyma, dołem powiewa
    float fa = clamp(-position.y * 1.1, 0., 1.); vec3 o0 = vec3(0.);
    #ifdef USE_INSTANCING
      o0 = instanceMatrix[3].xyz;
    #endif

    p.z += sin(position.x * 3.1 + uT * 2.6 + o0.x + dane.y) * .09 * fa * FALA; p.x += sin(uT * 1.7 + dane.y * 3. + position.y) * .03 * fa * FALA;
  #endif
  #ifdef USE_INSTANCING
    p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vec4 w = modelMatrix * p; vW = w.xyz; vN = mat3(modelMatrix) * n; vUv = uv; vD = dane;
  #ifdef Z_LOS
    vLos = los;
  #endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */`
precision highp float; precision highp sampler2DShadow;
in vec3 vW; in vec3 vN; in vec2 vUv; flat in vec4 vD; in vec3 vL;
#ifdef Z_LOS
flat in float vLos;
#endif
layout(location = 0) out highp vec4 oA; layout(location = 1) out highp vec4 oB;
uniform sampler2D tSzum, tBud, tA, tB; uniform sampler2DShadow tC0, tC1, tC2, tO0, tO1; uniform mat4 uC0, uC1, uC2, uO0, uO1; uniform vec3 uS, uO; uniform float uT, uMgla, uBiasG;
uniform vec4 uK0; uniform float uK1; uniform vec4 uBok0; uniform float uBok1; uniform int uSlot; uniform float uMal, uFaktura, uCien;
uniform vec4 uSztA[SZT], uSztB[SZT], uSztU[SZT]; uniform vec4 uSzyld[24]; uniform vec4 uOkna; uniform vec4 uZiemA[ZIEM], uZiemB[ZIEM], uZiemU[ZIEM];
vec4 sz(vec2 p) { return texture(tSzum, p); }
float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pr(sampler2DShadow t, mat4 m, vec3 w, float b, out float jest) { vec4 q = m * vec4(w, 1.); vec3 c = q.xyz * .5 + .5; jest = step(abs(q.x), .985) * step(abs(q.y), .985) * step(q.z, 1.); if (jest < .5) return 1.; float s = 0., r = 1. / float(textureSize(t, 0).x); c.z -= b; for (int i = 0; i < 4; i++) s += texture(t, vec3(c.xy + (vec2(i & 1, i >> 1) - .5) * r * 1.2, c.z)); return s * .25; }
float cien(vec3 w, vec3 n, float nl) { float j, z = 1. + 2.5 * (1. - nl); float s = pr(tC0, uC0, w + n * .03 * z, .00012 * z, j); if (j > .5) return s; s = pr(tC1, uC1, w + n * .12 * z, .0002 * z, j); if (j > .5) return s; return pr(tC2, uC2, w + n * 1.2 * z, .0006 * z, j); }
/** Światło odbite od jasnej pierzei naprzeciwko: w cieniu słońca niesie relief ścian patrzących na północ. */
float odbite(vec3 w, vec3 n, float nl) { float j, z = 1. + 2.5 * (1. - nl); float s = pr(tO0, uO0, w + n * .03 * z, .00012 * z, j); if (j > .5) return s; return pr(tO1, uO1, w + n * .12 * z, .0002 * z, j); }
/** Rysunek z arkusza: ostre krawędzie także w dużym powiększeniu. */
void rys(vec2 uv, vec2 dx, vec2 dy, inout vec4 a, inout float b, float wsz) { vec4 p = textureGrad(tA, uv, dx, dy); vec2 q = textureGrad(tB, uv, dx, dy).rg; vec2 ts = vec2(textureSize(tA, 0)); float px = max(length(dx * ts), length(dy * ts)); float k = clamp(1. / max(px, .06), 1., 9.); p = clamp((p - .5) * k + .5, 0., 1.); q = clamp((q - .5) * k + .5, 0., 1.); a = mix(a, p, q.g * wsz); b = mix(b, q.r, q.g * wsz); }
void main() {
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec4 a = uK0; float b = uK1; vec3 an = abs(n);
  vec2 pl = an.y > .7 ? vW.xz : an.x > an.z ? vW.zy : vW.xy; float od = distance(vW, cameraPosition), fak = uFaktura, moc = 1., nakl = 0.;
  #if TRYB == 1
    int nr = int(vD.x + .5), r0 = uSlot * 2; a = texelFetch(tBud, ivec2(nr, r0), 0); vec4 q = texelFetch(tBud, ivec2(nr, r0 + 1), 0); b = q.r; int sztN = int(texelFetch(tBud, ivec2(nr, 1), 0).g * 255. + .5);
    if (sztN > 0 && uMal > 0.) { vec4 A = uSztA[sztN - 1], B = uSztB[sztN - 1], U = uSztU[sztN - 1]; vec2 d = vW.xz - A.xy; vec2 f = vec2(dot(d, A.zw) / B.y, (vW.y - B.x) / B.z); float w = dot(d, vec2(-A.w, A.z)); vec2 dx = dFdx(f) * U.zw, dy = dFdy(f) * U.zw; if (f.x > 0. && f.x < 1. && f.y > 0. && f.y < 1. && abs(w) < 1.6) rys(U.xy + f * U.zw, dx, dy, a, b, uMal); }
  #elif TRYB == 2
    if (vD.x > .5) { a = uBok0; b = uBok1; } else rys(vUv, dFdx(vUv), dFdy(vUv), a, b, 1.);
  #elif TRYB == 3
    // okno: czarna kartka, krzywy odblask i ktoś w środku
    { float h = hs(vec2(vD.x * 3.1 + vD.w * 7.3, vD.z * 11.7 + vD.y * .013)), kom = floor(hs(vec2(h * 91., vD.w + vD.z)) * 24.); vec2 g = vec2(mod(kom, 6.), floor(kom / 6.)); if (vD.z < .5) g.y = 4. + step(.5, hs(vec2(h, 5.))); vec2 siat = vec2(6., 6.), U = uOkna.xy + (g + clamp(vUv, .01, .99)) / siat * uOkna.zw; a = vec4(1., 0., 0., .5); b = 0.; rys(U, dFdx(vUv) / siat * uOkna.zw, dFdy(vUv) / siat * uOkna.zw, a, b, 1.); fak = 0.; }
  #elif TRYB == 4
    { int nr = int(vD.w + .5); vec4 U = uSzyld[min(nr, 23)]; vec2 u = U.xy + vUv * U.zw; rys(u, dFdx(vUv) * U.zw, dFdy(vUv) * U.zw, a, b, 1.); }
  #elif TRYB == 5
    { // bruk po deszczu: papier, kałuże z błękitu, rysunki kredą, zacieki
      vec2 p = vW.xz; float k = sz(p * .021).g * .62 + sz(p * .083 + .3).g * .38 + .3 * exp(-dot(p - vec2(316.5, 83.6), p - vec2(316.5, 83.6)) / 14.) + .26 * exp(-dot(p - vec2(327., 86.), p - vec2(327., 86.)) / 22.), wil = smoothstep(.60, .635, k), brz = smoothstep(.585, .605, k) - wil; b = max(b, wil * .95); a.r = max(a.r, brz * .5 * step(.35, sz(p * .4).r)); nakl = wil;
      a.r += .07 * smoothstep(.55, .9, sz(p * vec2(.31, .05)).r) * (1. - wil);
      for (int i = 0; i < ZIEM; i++) { vec4 A = uZiemA[i], B = uZiemB[i], U = uZiemU[i]; if (B.x <= 0.) continue; vec2 d = p - A.xy, f = vec2(dot(d, A.zw) / B.x, dot(d, vec2(A.w, -A.z)) / B.y) + .5; if (f.x > 0. && f.x < 1. && f.y > 0. && f.y < 1.) { vec4 a2 = a; float b2 = b; rys(U.xy + f * U.zw, dFdx(f) * U.zw, dFdy(f) * U.zw, a2, b2, 1.); float kre = step(.22, sz(p * .9).r) * (1. - wil * .7); a = mix(a, a2, kre); b = mix(b, b2, kre); } } }
  #endif
  #ifdef Z_LOS
    a = mix(a, vLos < .33 ? vec4(0., 1., 0., 0.) : vLos < .62 ? vec4(0., 0., 1., 0.) : vLos < .8 ? vec4(1., 0., 0., 0.) : vec4(0.), 1.);
  #endif
  // wałek: farba kryje nierówno, wzdłuż pociągnięć
  if (fak > 0.) { float g = 1. / (1. + od * .02), wal = sz(pl * vec2(.045, .9) * .5).g * .6 + sz(pl * vec2(.11, .02)).g * .4; float dz = smoothstep(.62, .95, wal) * .5 * fak; a *= 1. - dz * vec4(.35, .6, .6, .5); b *= 1. - dz * .7; }
  float nl = dot(n, uS), lit = smoothstep(.0, .1, nl); if (lit > 0.) lit *= cien(vW, n, max(nl, 0.)); float s = (1. - lit) * uCien; float no = dot(n, uO); if (lit < .99 && no > .05 && an.y < .8) s *= 1. - .62 * smoothstep(.05, .3, no) * odbite(vW, n, no) * smoothstep(.8, .6, an.y);
  float kr = sz(pl * .035).g, hem = .5 + .5 * n.y; 
  s *= 1. - .22 * smoothstep(.35, .95, hem) * step(an.y, .98); a.r += (1. - s) * (1. - max(nl, 0.)) * .07;
  a.r += .22 * smoothstep(3.2, -.5, vW.y) * kr * (1. - hem) * step(an.y, .5) * moc;
  // dal: farba rzednie, papier wychodzi spod spodu
  float mg = uMgla * (1. - exp(-max(od - 60., 0.) / 1500.)); a *= vec4(1. - mg * .55, 1. - mg * .5, 1. - mg * .45, 1. - mg * .75); b = mix(b, b * .7 + .1, mg); s *= 1. - mg * .45;
  oA = clamp(a, 0., 1.); oB = vec4(clamp(b, 0., 1.), nakl, s, 1.);
}`;

export function fabryka({ wspolne, szt, ziem }) {
  const v4 = (k) => new THREE.Vector4(k[0], k[1], k[2], k[3]);
  /** tryb: stala | bud | arkusz | szyba | szyld | ziemia */
  return ({ tryb = 'stala', k = [0, 0, 0, 0, 0], bok = [0.1, 0, 0, 0, 0.2], slot = 0, mal = 0, faktura = 1, cien = 1, mgla = 1, arkusz = null, dwie = false, fala = 0, los = false } = {}) => {
    const u = { uK0: { value: v4(k) }, uK1: { value: k[4] }, uBok0: { value: v4(bok) }, uBok1: { value: bok[4] }, uSlot: { value: slot }, uMal: { value: mal }, uFaktura: { value: faktura }, uCien: { value: cien }, uMgla: { value: mgla }, tA: { value: arkusz?.a ?? null }, tB: { value: arkusz?.b ?? null } };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, side: dwie ? THREE.DoubleSide : THREE.FrontSide, defines: { TRYB: { stala: 0, bud: 1, arkusz: 2, szyba: 3, szyld: 4, ziemia: 5 }[tryb], SZT: szt, ZIEM: ziem, ...(fala ? { FALA: fala.toFixed(2) } : {}), ...(los ? { Z_LOS: 1 } : {}) } });
    m.uniforms = { ...u, ...wspolne }; return m; // wspólne uniformy są dzielone przez referencję
  };
}

/** Mapy cienia liczone raz: trzy kaskady słońca. */
export class Slonce {
  constructor(renderer, kier, rozm) { this.r = renderer; this.S = kier.clone().normalize(); this.rozm = rozm; this.cele = []; this.mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); }
  mapa(scena, srodek, r, gl, nr, S = this.S) {
    const n = this.rozm[nr], rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, generateMipmaps: false, format: THREE.RedFormat }); const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; rt.depthTexture = d;
    const cam = new THREE.OrthographicCamera(-r, r, r, -r, 1, gl * 2); cam.position.copy(srodek).addScaledVector(S, gl); cam.lookAt(srodek); cam.updateMatrixWorld(); cam.layers.set(1);
    const st = this.r.getRenderTarget(), ov = scena.overrideMaterial; scena.overrideMaterial = this.mat; this.r.setRenderTarget(rt); this.r.clear(); this.r.render(scena, cam); scena.overrideMaterial = ov; this.r.setRenderTarget(st); this.cele.push(rt);
    return { tex: d, m: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) };
  }
  dispose() { this.cele.forEach((c) => { c.depthTexture.dispose(); c.dispose(); }); this.mat.dispose(); }
}
