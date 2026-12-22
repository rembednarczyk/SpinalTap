// Druk: składa pięć płyt na papierze. Tu mieszka cała faktura plakatu: niedokładne pasowanie, ziarno kamienia, chybotliwe cięcie,
// cień kartki rzucany na kartkę pod spodem, jasny rdzeń papieru na krawędzi, niebo z pociągnięć szerokiego pędzla.
import * as THREE from 'three';
import { mnozniki, papierRGB } from './farby.js';

const FRAG = /* glsl */`
precision highp float;
in vec2 vU; layout(location = 0) out highp vec4 o;
uniform sampler2D tA, tB, tD, tSzum; uniform vec2 uR; uniform float uKrok, uSk, uNear, uFar, uOdd; uniform vec3 uF[5], uPap; uniform vec2 uSl; uniform mat4 uInv; uniform vec3 uOko, uKoz; uniform mat4 uVP; uniform float uTg; const vec3 uCie = vec3(.60, .725, .80);
float lin(float d) { float z = d * 2. - 1.; return 2. * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }
float gl(vec2 u) { return lin(texture(tD, u).r); }
vec4 sz(vec2 p) { return texture(tSzum, p); }
/** krycie częściowe rozkłada się na ziarno kamienia litograficznego, pełne zostaje pełne z drobnymi ubytkami */
float druk(float c, float g, float g2) { float t = smoothstep(g - .3, g + .3, c * 1.6 - .3); return mix(c, t, .34) * (1. - .13 * smoothstep(.82, 1., g2)); }
void main() {
  vec2 px = gl_FragCoord.xy / uSk, u = vU; float kk = mod(uKrok, 4.);
  // nożyczki: linie lekko łamane, co klatkę ósemkową odrobinę inaczej
  vec2 wo = vec2(sz(px / 190. + kk * .013).g, sz(px / 170. + .37 - kk * .011).g) - .5, wd = vec2(sz(px / 60. + .11).g, sz(px / 60. + .61).g) - .5; vec2 e = uSk / uR; u += (wo * 2.6 + wd * 1.5 + (vec2(sin(kk * 2.4), cos(kk * 1.7)) * .16) * uOdd) * e;
  float d0 = texture(tD, u).r, z = lin(d0); bool niebo = d0 > .999999;
  // pasowanie płyt: cynober w prawo, musztarda w dół, błękit w lewo
  vec4 k = texture(tA, u); float r = texture(tA, u + vec2(-1.7, .6) * e).g, m = texture(tA, u + vec2(.7, 1.5) * e).b, g = texture(tA, u + vec2(1.1, -1.) * e).a; vec4 B = texture(tB, u + vec2(1.9, .5) * e); float c[5]; c[0] = k.r; c[1] = r; c[2] = m; c[3] = g; c[4] = B.r;
  vec4 p4 = uInv * vec4(u * 2. - 1., 1., 1.); vec3 kier = normalize(p4.xyz / p4.w - uOko);
  // kałuża: czysty błękit, a w nim odbite miasto (marsz promienia po głębi, tylko tam, gdzie jest woda)
  if (!niebo && B.g > .4) {
    vec4 q4 = uInv * vec4(u * 2. - 1., d0 * 2. - 1., 1.); vec3 P = q4.xyz / q4.w, D = reflect(normalize(P - uOko), vec3(0., 1., 0.)); D.x += (sz(P.xz * .11).g - .5) * .03; D = normalize(D); P.y += .05; float s0 = 0., s1 = .5; bool traf = false, far = false; vec2 uh = u;
    for (int i = 0; i < ODB; i++) { vec4 h = uVP * vec4(P + D * s1, 1.); if (h.w <= .1) break; vec2 w = h.xy / h.w * .5 + .5; if (w.x < 0. || w.x > 1. || w.y > 1. || w.y < 0.) break; float zz = gl(w); if (zz < h.w && zz > h.w - (s1 - s0) * 1.6 - .6) { traf = true; break; } s0 = s1; s1 *= KROK; }
    if (!traf) { vec4 h = uVP * vec4(P + D * 780., 1.); vec2 w = h.xy / h.w * .5 + .5; if (h.w > 0. && w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1. && gl(w) > 300. && gl(w) < 2400.) { vec4 ka = texture(tA, w), kb = texture(tB, w); for (int i = 0; i < 4; i++) c[i] = mix(c[i], ka[i], .82); c[4] = max(kb.r, .3); B.b *= .35; far = true; } }
    if (far) {} else if (traf) { for (int i = 0; i < 5; i++) { float sm = (s0 + s1) * .5; vec4 h = uVP * vec4(P + D * sm, 1.); if (gl(h.xy / h.w * .5 + .5) < h.w) s1 = sm; else s0 = sm; } vec4 h = uVP * vec4(P + D * s1, 1.); uh = h.xy / h.w * .5 + .5; vec4 ka = texture(tA, uh), kb = texture(tB, uh); float si = .82 * smoothstep(.4, .8, B.g); for (int i = 0; i < 4; i++) c[i] = mix(c[i], ka[i], si); c[4] = mix(c[4], max(kb.r, .3), si); B.b *= .35; }
    else { c[4] = .55; B.b *= .3; }
  }
  if (niebo) { // papier, a na nim kilka ruchów pędzla z błękitem, gęściej ku górze i przy horyzoncie prawie nic
    float az = atan(kier.z, kier.x), el = kier.y; float aa = az / 6.2831853; /* pełny obrót to całkowita liczba powtórzeń szumu, więc niebo nie ma szwu na zachodzie */ float w1 = sz(vec2(aa + el * .08, el * 1.89 - aa)).g, w2 = sz(vec2(aa * 4. + el * .25, el * 14.7 - aa * 10.)).g, szc = sz(vec2(aa * 3. + el * .175, el * 39.9 - aa * 26.) + .2).r; float kk2 = acos(clamp(dot(kier, normalize(uKoz - uOko)), -1., 1.)); float pas = smoothstep(.55, .67, w1 + el * .16 - .14 + .1 * smoothstep(.5, 1.1, kk2)) * smoothstep(.34, .52, kk2); c[4] = pas * (.62 + .5 * w2 - .42 * smoothstep(.55, .95, szc)); for (int i = 0; i < 4; i++) c[i] = 0.; }
  // cień kartki: czy w stronę słońca wisi coś bliżej nas
  vec2 eg = max(e, 1. / uR); float na = min(abs(gl(u + uSl * 3.2 * eg) - z), abs(gl(u - uSl * 3.2 * eg) - z)) / 2.6; // nachylenie płaszczyzny: ściana w skrócie nie rzuca cienia na siebie
  float sc = 0., rdz = 0.; float zas = 0.; const int N = PROBKI; for (int i = 1; i <= N; i++) { float t = float(i) / float(N); vec2 v = u + uSl * t * 11. * e; float zz = gl(v), roz = z - zz; float dlug = roz * uTg / max(zz, .3) / uSk * 720.; if (roz > zz * .0035 + na * (t * 11. + 1.6) * 1.5 && dlug > t * 11. * .55) sc = max(sc, 1. - t * .55); }
  if (niebo) sc *= .35; float pr1 = z * .02 + .02 + na * 3.; if (!niebo) for (int i = 0; i < 4; i++) { vec2 o = (vec2(float(i & 1), float(i >> 1)) - .5) * .9 / uR, uu = u + o; float zz = gl(uu), g1 = gl(uu + uSl * 1.5 * e), g0 = gl(uu - uSl * 1.5 * e); rdz += .25 * smoothstep(pr1, pr1 * 1.6, g1 - zz) * smoothstep(pr1 * .7, pr1 * 1.3, g1 + g0 - 2. * zz); } 
  float dl = clamp(1.15 - z / 900., .35, 1.); 
  vec2 gp = px / 256. * 1.5 + vec2(kk * .37, kk * .61) * uOdd; vec4 zi = sz(gp), z2 = sz(gp * .53 + .21), z3 = sz(px.yx / 256. * .97 + .4);
  float gr[5]; gr[0] = zi.r; gr[1] = z2.r; gr[2] = z3.r; gr[3] = sz(gp * .8 + .7).r; gr[4] = sz(gp.yx * .9 + .13).r;
  float pw = sz(px / 256. * .41 + .13).r * .7 + sz(px / 256. * .5).a * .3, pm = sz(px / 900.).g; vec3 kol = uPap * (1. - .022 * pw - .04 * (pm - .5) + .012 * (zi.b - .5));
  for (int i = 0; i < 5; i++) { float q = druk(clamp(c[i], 0., 1.), gr[i], sz(gp * (.31 + float(i) * .07)).b); q *= 1. - rdz * (.62 * smoothstep(240., 30., z) + .34 * smoothstep(300., 520., z)); kol *= mix(vec3(1.), uF[i], q * (.975 + .025 * pw)); }
  // cień: osobny, przezroczysty nadruk chłodnej farby, brzeg kładziony kredką
  if (!niebo) { float sw = B.b, sk = smoothstep(gr[2] - .34, gr[2] + .34, sw * 1.68 - .34); kol *= mix(vec3(1.), uCie * (.97 + .06 * pm), mix(sw, sk, .32) * (.93 + .07 * pw)); }
  kol *= mix(vec3(1.), uCie * .86, clamp(sc * dl, 0., 1.) * .62);
  o = vec4(kol, 1.);
}`;

export function druk(renderer, tSzum, quality) {
  const probki = quality === 'phone' ? 4 : 8, rt = new THREE.WebGLRenderTarget(4, 4, { count: 2, samples: quality === 'phone' ? 2 : 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const u = { tA: { value: rt.textures[0] }, tB: { value: rt.textures[1] }, tD: { value: rt.depthTexture }, tSzum: { value: tSzum }, uR: { value: new THREE.Vector2() }, uKrok: { value: 0 }, uSk: { value: 1 }, uNear: { value: 0.1 }, uFar: { value: 4000 }, uOdd: { value: 1 }, uF: { value: mnozniki.map((m) => new THREE.Vector3(...m)) }, uPap: { value: new THREE.Vector3(...papierRGB) }, uSl: { value: new THREE.Vector2(0.7, 0.7) }, uInv: { value: new THREE.Matrix4() }, uOko: { value: new THREE.Vector3() }, uKoz: { value: new THREE.Vector3(1060, 320, 160) }, uVP: { value: new THREE.Matrix4() }, uTg: { value: 1 } };
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines: { PROBKI: probki, ODB: quality === 'phone' ? 14 : 26, KROK: quality === 'phone' ? '1.46' : '1.22' }, depthTest: false, depthWrite: false, vertexShader: 'out vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), pl = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); pl.frustumCulled = false; sc.add(pl); const v = new THREE.Vector3(), rozm = new THREE.Vector2(); let W = 0, H = 0;
  const stat = { t: 0, d: 0 };
  return {
    stat, render(scena, kam, S, krok) {
      renderer.getDrawingBufferSize(rozm); if (rozm.x !== W || rozm.y !== H) { W = rozm.x; H = rozm.y; rt.setSize(W, H); } u.uR.value.set(W, H); u.uSk.value = Math.max(0.5, Math.sqrt(W * H) / 960); u.uNear.value = kam.near; u.uFar.value = kam.far; u.uKrok.value = krok; u.uOko.value.setFromMatrixPosition(kam.matrixWorld); u.uInv.value.multiplyMatrices(kam.matrixWorld, kam.projectionMatrixInverse); u.uVP.value.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); u.uTg.value = kam.projectionMatrix.elements[5] * 0.5;
      v.copy(S).transformDirection(kam.matrixWorldInverse); const l = Math.hypot(v.x, v.y) || 1; u.uSl.value.set(v.x / l, v.y / l);
      renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scena, kam); stat.t = renderer.info.render.triangles; stat.d = renderer.info.render.calls; renderer.setRenderTarget(null); renderer.render(sc, cam);
    },
    koz(v) { u.uKoz.value.copy(v); }, ruch(x) { u.uOdd.value = x; }, dispose() { rt.depthTexture.dispose(); rt.dispose(); mat.dispose(); pl.geometry.dispose(); },
  };
}
