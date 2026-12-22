// Postprocessing: zasłonięcie, mokry granit z odbiciem, mgła z barwnym światłem i parą, gwasz (filtr Kuwahary), tusz o zmiennej grubości, deszcz, poświata, korekcja barw.
import * as THREE from 'three';
import { WSPOLNE, K } from './gl.js';
import { NIEBO_F } from './niebo.js';

const VS = 'out vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const GL = `precision highp float; precision highp sampler3D; in vec2 v; out vec4 wy; uniform sampler2D tGl, tG; uniform mat4 uPI, uKM, uVP; uniform vec2 uPx; uniform float uBl, uDl, uSk;
vec3 swiat(vec2 u, float d){ vec4 c = uPI * vec4(vec3(u, d) * 2. - 1., 1.); return (uKM * vec4(c.xyz / c.w, 1.)).xyz; }
float lin(float d){ return uBl * uDl / (uDl - d * (uDl - uBl)); } float gl(vec2 u){ return lin(texture(tGl, u).x); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 norm(vec4 g){ vec2 a = g.xy * 2. - 1.; float y = sqrt(max(1. - dot(a, a), 0.)); return vec3(a.x, g.a >= .4999 ? y : -y, a.y); }`;

export function post(renderer, U, { hi }) {
  const PU = { ...U, tGl: { value: null }, tG: { value: null }, uPI: { value: new THREE.Matrix4() }, uKM: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uBl: { value: 0.3 }, uDl: { value: 4000 }, uSk: { value: 1 } };
  const sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const mat = (f, u = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: f, uniforms: { ...PU, ...u }, depthTest: false, depthWrite: false });
  const HF = THREE.HalfFloatType, rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o });
  const R = { sc: rt({ count: 2, depthBuffer: true, samples: hi ? 4 : 0 }), ao: rt(), ao2: rt(), vol: rt(), vol2: rt(), a: rt({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), b: rt(), c: rt(), bl: Array.from({ length: 6 }, () => rt()), up: Array.from({ length: 5 }, () => rt()) };
  R.sc.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); R.sc.depthTexture.minFilter = R.sc.depthTexture.magFilter = THREE.NearestFilter; PU.tGl.value = R.sc.depthTexture; PU.tG.value = R.sc.textures[1]; const T0 = R.sc.textures[0]; T0.generateMipmaps = true; T0.minFilter = THREE.LinearMipmapLinearFilter; R.sc.textures[1].generateMipmaps = false; R.sc.textures[1].minFilter = R.sc.textures[1].magFilter = THREE.NearestFilter;

  const ao = mat(`${GL} void main(){ float d = texture(tGl, v).x; if (d >= 1. || lin(d) > 260.) { wy = vec4(1.); return; } vec3 p = swiat(v, d), n = norm(texture(tG, v)); float z = lin(d), s = 0., fi = ign(gl_FragCoord.xy) * 6.2832; vec2 as = vec2(uPx.x / uPx.y, 1.); const int M = ${hi ? 12 : 7};
    for (int i = 0; i < M; i++) { float t = (float(i) + .5) / float(M), r = mix(.06, z > 200. ? 26. : z > 60. ? 5. : 1.3, t * t), an = fi + float(i) * 2.39996; vec2 u = v + vec2(cos(an), sin(an)) * as * min(r / z * uVP[1][1] * .5, .12); vec3 k = swiat(u, texture(tGl, u).x) - p; float l = length(k); s += max(dot(k / max(l, 1e-4), n) - .08, 0.) * ss(r * 3.2 + .1, r * .8, l); }
    wy = vec4(clamp(1. - 1.9 * s / float(M), 0., 1.)); }`.replace('float ign', 'float ss(float a, float b, float x){ return smoothstep(a, b, x); } float ign'));
  const roz = () => mat(`${GL} uniform sampler2D tA; uniform vec2 uA; void main(){ float z = gl(v); vec4 s = vec4(0.); float w = 0.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 u = v + vec2(x, y) * uA; float g = exp(-abs(gl(u) - z) / (z * .03 + .05)) * exp(-float(x*x + y*y) * .18) + 1e-4; s += texture(tA, u) * g; w += g; } wy = s / w; }`, { tA: { value: null }, uA: { value: new THREE.Vector2() } });
  const rozA = roz(), rozV = roz();

  // mgła: marsz przez objętość barwnego światła; para z włazów i kominów ma własną gęstość i łapie kolor szyldów
  const vol = mat(`${GL} ${WSPOLNE} uniform sampler2D tCienMap; uniform mat4 uCienM; uniform vec4 uPara[6];
    float cien(vec3 p){ vec4 c = uCienM * vec4(p, 1.); vec3 q = c.xyz * .5 + .5; if (q.x < .01 || q.x > .99 || q.y < .01 || q.y > .99) return 1.; return step(q.z - .002, texture(tCienMap, q.xy).r); }
    void main(){ float d = texture(tGl, v).x; vec3 p = swiat(v, d), o = uKM[3].xyz, r = p - o; float L = length(r); r /= L; L = min(L, 170.); const int N = ${hi ? 30 : 16}; float j = ign(gl_FragCoord.xy), prev = 0., T = 1.; vec3 s = vec3(0.);
      for (int i = 0; i < N; i++) { float t = pow((float(i) + j) / float(N), 1.6) * L, dt = t - prev; prev = t; vec3 a = o + r * t; float g = texture(tSzum, a.xz / 33. + vec2(uCzas * .012, a.y * .05)).r * .7 + texture(tSzum, a.xz / 10. + vec2(-uCzas * .02, a.y * .12)).g * .5; g = .25 + 1.3 * ss(.40, .72, g); float h = exp(-max(a.y, 0.) / 13.);
        vec4 l = swC(a); vec3 lk = l.rgb / (1. + l.a * .25); s += T * dt * g * (lk * (.0032 - .0014 * uGora) * (.25 + .75 * h) + ${K('#8fa0d8')} * .0009 * cien(a) * h); }
      // para: analitycznie, kilka kolumn
      for (int k = 0; k < 6; k++) { vec4 P = uPara[k]; if (P.w <= 0.) continue; vec2 f = P.xz - o.xz, e = normalize(r.xz + 1e-5); float t = dot(f, e) / max(length(r.xz), 1e-3); if (t < .5 || t > L + .4) continue; vec3 a = o + r * t; float y = (a.y - P.y) / P.w; if (y < 0. || y > 1.) continue; vec2 pr = vec2(-e.y, e.x); float x = dot(a.xz - P.xz, pr) - y * y * .5; float sz = .16 + .75 * y; vec2 uv = vec2(x / sz * .16 + float(k) * .37, y * P.w * .16 - uCzas * .13); float n = texture(tSzum, uv + texture(tSzum, uv * .5 + .3).rg * .12).r; float ge = ss(1., .15, abs(x) / sz) * ss(0., .06, y) * ss(1., .45, y) * ss(.34, .60, n + .10 * (1. - y)); vec4 l = swC(a + vec3(0., .2, 0.)); float ba = .55 + .45 * step(.56, n); s += ge * ba * (l.rgb / (1. + l.a * .35) * .62 + ${K('#6a5c90')} * .22); T *= 1. - ge * .4; }
      wy = vec4(s, 1.); }`, { uPara: { value: [[312, -0.5, 83, 5.2], [350.6, -0.9, 98.6, 3.6], [361, -0.9, 88.8, 4.4], [299, -0.4, 80.4, 4], [387, -0.6, 96.8, 5], [326.4, -0.5, 88.2, 3.4]].map((a) => new THREE.Vector4(...a)) } });

  const zloz = mat(`${GL} ${WSPOLNE} ${NIEBO_F} uniform sampler2D tS, tAO, tV;
    void main(){ vec4 s = texture(tS, v); vec3 c = s.rgb; float ao = texture(tAO, v).x; float lu = dot(c, vec3(.3,.6,.1)); c *= mix(mix(vec3(.30,.24,.48), vec3(1.), ao), vec3(1.), ss(.9, 2.4, lu)); float d = texture(tGl, v).x;
      if (s.a > .04 && d < 1.) { vec3 o0 = uKM[3].xyz, p = swiat(v, d), V = normalize(p - o0); float od = distance(p, o0), pu = kaluza(p.xz), mk = clamp(s.a, 0., 1.);
        vec4 n1 = texture(tSzum, p.xz / 1.4), n2 = texture(tSzum, p.xz / .37 + .5); float fa = mix(.040, .004, pu) / (1. + od * .035); vec3 N = normalize(vec3((n1.r - .5) * 2. * fa + (n2.g - .5) * fa, 1., (n1.g - .5) * 2. * fa + (n2.r - .5) * fa));
        vec3 r = reflect(V, N); r.y = max(r.y, .01); r = normalize(r); float F = pow(1. - max(dot(-V, N), 0.), 3.); F = mix(.05 + .62 * F, .12 + .85 * F, pu) * mk;
        float t = .12, tp = 0., j = ign(gl_FragCoord.xy), hd = 0.; t *= 1. + j * .25; vec2 hu = vec2(-1.); bool tr = false;
        for (int i = 0; i < ${hi ? 42 : 24}; i++) { vec4 k = uVP * vec4(p + r * t, 1.); if (k.w < .05) break; vec2 u = k.xy / k.w * .5 + .5; if (u.x < -.02 || u.x > 1.02 || u.y > 1. || u.y < 0.) break; float g = gl(u), dz = k.w - g; if (dz > 0. && dz < .25 + (t - tp) * 1.6 + g * .01) { float a = tp, b = t; for (int m = 0; m < 5; m++) { float e = (a + b) * .5; vec4 kk = uVP * vec4(p + r * e, 1.); vec2 uu = kk.xy / kk.w * .5 + .5; if (kk.w > gl(uu)) { b = e; u = uu; } else a = e; } hu = u; hd = b; tr = true; break; } tp = t; t *= ${hi ? '1.20' : '1.36'}; }
        vec3 on = min(niebo(r), vec3(1.2)), o = on; vec4 kl = uVP * vec4(p + r * 500., 1.);
        // smugi: odbicie rozciągnięte w pionie i pocięte poziomymi pasmami, jak pociągnięcia płaskim pędzlem
        float ps = texture(tPedzel, vec2(v.x * 5., v.y * 34.)).r, roz = mix(.020 + .07 * clamp(hd / 30., 0., 1.), .004, pu);
        if (tr) { float lod = mix(clamp(1.2 + log2(1. + hd * .5), 0., 4.5), .3, pu); o = vec3(0.); float w = 0.; for (int i = -4; i <= 4; i++) { float g = exp(-float(i*i) * .10); vec2 u = hu + vec2((ps - .5) * roz * .30 + (j - .5) * roz * .05, float(i) * roz * .42 + (j - .5) * roz * .3); o += min(textureLod(tS, clamp(u, .001, .999), lod).rgb, vec3(7.)) * g; w += g; } o /= w; vec2 kr = ss2(hu); o = mix(on * .3, o, kr.x * kr.y); }
        else if (kl.w > 0.) { vec2 u = kl.xy / kl.w * .5 + .5; if (u.y < 1. && u.x > 0. && u.x < 1.) o = min(textureLod(tS, u, 3.).rgb, vec3(3.)) * (gl(u) > 200. ? 1. : .5); else o = on * .5; }
        o *= .74 + .52 * step(.42, ps); c = mix(c, c * .55, F * .7) + o * F * mix(ao, 1., .5) * 1.15 * (1. - mglaIle(o0, p)); }
      c = c + texture(tV, v).rgb; wy = vec4(c, 1.); }`.replace('void main(){ vec4 s', 'vec2 ss2(vec2 h){ return smoothstep(vec2(0.), vec2(.06), h) * smoothstep(vec2(0.), vec2(.06), 1. - h); }\nvoid main(){ vec4 s'), { tS: { value: T0 }, tAO: { value: R.ao2.texture }, tV: { value: R.vol2.texture } });

  // gwasz: Kuwahara z ośmioma wycinkami, plama farby zamiast piksela; celuloid i napisy zostają czyste
  const gwasz = mat(`${GL} uniform sampler2D tS; vec3 tk(vec3 c){ return c / (1. + max(c.r, max(c.g, c.b))); } vec3 itk(vec3 c){ return c / max(1. - max(c.r, max(c.g, c.b)), .02); }
    void main(){ vec4 g = texture(tG, v); float ile = clamp((g.a >= .4999 ? g.a - .5 : g.a) / .45, 0., 1.); vec3 c0 = texture(tS, v).rgb; if (ile < .06) { wy = vec4(c0, 1.); return; }
      float z = gl(v), R = ${hi ? '3.4' : '2.6'} * uSk * mix(1., .62, smoothstep(60., 300., z)) * mix(.6, 1., ile); vec3 m[8]; vec3 s2[8]; float w[8]; for (int k = 0; k < 8; k++) { m[k] = vec3(0.); s2[k] = vec3(0.); w[k] = 0.; } vec3 ct = tk(c0);
      for (int k = 0; k < 8; k++) { m[k] += ct; s2[k] += ct * ct; w[k] += 1.; for (int i = 0; i < ${hi ? 6 : 4}; i++) { float a = (float(k) + (i % 2 == 0 ? .0 : .5) - .25 + .12 * float(i % 3)) * .7854, r = sqrt((float(i) + 1.) / ${hi ? '6.' : '4.'}) * R; vec3 c = tk(texture(tS, v + vec2(cos(a), sin(a)) * r * uPx).rgb); m[k] += c; s2[k] += c * c; w[k] += 1.; } }
      vec3 o = vec3(0.); float ws = 0.; for (int k = 0; k < 8; k++) { m[k] /= w[k]; vec3 q = abs(s2[k] / w[k] - m[k] * m[k]); float e = 1. / (1. + pow(1800. * (q.r + q.g + q.b), 3.)); e = max(e, 1e-6); o += m[k] * e; ws += e; } o /= ws; wy = vec4(mix(c0, itk(o), ile), 1.); }`, { tS: { value: R.a.texture } });

  // tusz: sylwetka z głębi, detal z normalnych i identyfikatora; grubość faluje jak nacisk ręki, w mgle kreska znika i przejmuje barwę powietrza
  const tusz = mat(`${GL} ${WSPOLNE} uniform sampler2D tS; bool zi2(vec2 u){ return abs(texture(tG, u).z - .01) < .004; } const vec2 K8[8] = vec2[8](vec2(1.,0.), vec2(-1.,0.), vec2(0.,1.), vec2(0.,-1.), vec2(.707,.707), vec2(-.707,-.707), vec2(.707,-.707), vec2(-.707,.707));
    void main(){ vec3 c = texture(tS, v).rgb; vec2 as = vec2(uPx.y / uPx.x, 1.); vec4 n0 = textureLod(tSzum, v * as * 1.7, 3.5), n1 = textureLod(tSzum, v * as * 4.1 + .4, 4.); vec2 u = v + ((n0.rg - .5) * 2.2 + (n1.rg - .5) * 1.2) * uSk * uPx; float z0 = gl(u); vec4 g0 = texture(tG, u); vec3 m0 = norm(g0); bool gr = abs(g0.z - .01) < .004;
      float na = .62 + 1.05 * ss(.30, .72, n0.g * .6 + n1.r * .4), da = mix(1.25, .42, ss(6., 80., z0)), cel = 1. - ss(.02, .06, g0.a >= .4999 ? g0.a - .5 : g0.a), rs = 1.65 * uSk * na * da * mix(1., .72, cel), rd = 1.00 * uSk * na * mix(1.1, .5, ss(5., 45., z0)) * mix(1., .7, cel); float es = 0., ed = 0., ei = 0., zmin = z0;
      for (int k = 0; k < 4; k++) { vec2 o = K8[k * 2]; for (int q = 0; q < 2; q++) { float r = q == 0 ? rs : rs * .5; float a = gl(u + o * r * uPx), b = gl(u - o * r * uPx); float wg = gr && zi2(u + o * r * uPx) && zi2(u - o * r * uPx) ? .42 * ss(20., 8., z0) : 1.; zmin = min(zmin, min(a, b)); float e = max(1. / a + 1. / b - 2. / z0, 0.) / max(1. / z0, max(1. / a, 1. / b)) * 1.3; // kreska tylko po dalszej stronie krawędzi: jedna, czysta, nie dwie obok siebie
        es += wg * (q == 0 ? .5 : .6) * ss(.018, .05, e) * .62; } }
      float zg = 0.; for (int k = 0; k < 8; k++) { vec4 g = texture(tG, u + K8[k] * rd * uPx); float zi = step(.004, g0.z) * step(.004, g.z) * (gr && abs(g.z - .01) < .004 ? .45 * ss(18., 7., z0) : 1.); float dn = 1. - dot(m0, norm(g)); float str = step(g0.x + g0.y * 1.7, g.x + g.y * 1.7); float a = ss(.10, .45, dn) * zi; ed += a * str; zg += step(.2, a); ei += step(.006, g.z - g0.z) * zi; }
      ed = min(ed * .42, 1.) * (1. - .55 * ss(4., 7.5, zg)); ei = min(ei * .42, 1.); es = min(es, 1.);
      float zz = min(z0, zmin); vec3 p = swiat(v, texture(tGl, v).x), oo = uKM[3].xyz, dr = normalize(p - oo); float f = mglaIle(oo, oo + dr * zz);
      es *= 1. - .62 * ss(28., 95., zz) * step(zz, 380.);
      float al = max(es * (1. - .75 * f), max(ed * .85, ei * .70) * (1. - ss(16., 75., zz) * .72) * (1. - f)); if (zz > 380.) al = es * .55 + .30 * max(ei, ed * .5) * (1. - f); al *= .94; if (texture(tG, v).z < .004 && gl(v) < 3000.) al = 0.;
      vec3 tu = mix(${K('#0b0d18')} * .8, luna(dr) * .75, clamp(f * 1.1, 0., 1.)); float lu = max(c.r, max(c.g, c.b)); al *= 1. - .55 * ss(1.4, 3.5, lu); c = mix(c, tu, clamp(al, 0., 1.)); wy = vec4(c, 1.); }`, { tS: { value: R.b.texture } });

  const dol = mat(`precision highp float; in vec2 v; out vec4 wy; uniform sampler2D tA; uniform vec2 uA; uniform float uProg; vec3 g(vec2 u){ vec3 c = min(texture(tA, u).rgb, vec3(30.)); if (uProg > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uProg * .5, uProg * 2., l) / (1. + l * .05); } return c; }
    void main(){ vec3 c = g(v) * .125; for (int i = 0; i < 4; i++) { vec2 o = vec2(i % 2 == 0 ? -1. : 1., i < 2 ? -1. : 1.); c += g(v + o * uA) * .125; c += g(v + o * uA * 2.) * .03125; c += g(v + (i == 0 ? vec2(uA.x * 2., 0.) : i == 1 ? vec2(-uA.x * 2., 0.) : i == 2 ? vec2(0., uA.y * 2.) : vec2(0., -uA.y * 2.))) * .0625; } wy = vec4(c, 1.); }`, { tA: { value: null }, uA: { value: new THREE.Vector2() }, uProg: { value: 0 } });
  const gora = mat(`precision highp float; in vec2 v; out vec4 wy; uniform sampler2D tA, tB; uniform vec2 uA; void main(){ vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture(tA, v + vec2(x, y) * uA).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); wy = vec4(c / 16. + texture(tB, v).rgb, 1.); }`, { tA: { value: null }, tB: { value: null }, uA: { value: new THREE.Vector2() } });

  // film: deszcz barwiony poświatą, krzywa, cienie ku śliwce, światła ku różowi, winieta, ziarno
  const film = mat(`${GL} ${WSPOLNE} uniform sampler2D tS, tB, tB2; uniform float uEks, uDeszcz;
    float kropla(vec2 p, float s, float dl, float gr){ p.x += p.y * .10; vec2 q = vec2(p.x * s, p.y * s * .10); float kol = floor(q.x), h = h11(kol + s * 7.); q.y += uCzas * (1.9 + h * .8) * 1.4 + h * 17.; float w = floor(q.y), r = h21(vec2(kol, w)); vec2 f = vec2(fract(q.x) - .5 - (r - .5) * .6, fract(q.y)); return step(.80, r) * ss(gr, gr * .3, abs(f.x)) * ss(0., .1, f.y) * ss(dl, dl * .5, f.y); }
    void main(){ vec2 k = v - .5; vec3 c = texture(tS, v).rgb, b = texture(tB, v).rgb, b2 = texture(tB2, v).rgb; vec2 as = vec2(uPx.y / uPx.x, 1.); float zz = gl(v);
      float de = kropla(v * as, 34., .22, .05) * .8 * step(3., zz) + kropla(v * as + .31, 62., .30, .07) * .55 * step(8., zz) + kropla(v * as + .73, 110., .34, .10) * .35 * step(16., zz); c += de * uDeszcz * (b2 * .16 + b * .22 + ${K('#8f9ad0')} * .16);
      c += b * .060 + b2 * vec3(.020, .016, .028); c *= uEks * (1. - .50 * ss(.30, 1.05, length(k * vec2(1.0, 1.1)) * 1.2));
      float l = dot(c, vec3(.27,.62,.11)); c = max(mix(vec3(l), c, 1.10), 0.); c *= l / (l + .017); vec3 x = c; c = (x * (2.35 * x + .10)) / (x * (2.15 * x + .72) + .13); c = clamp(c, 0., 1.);
      c = mix(c, c * c * (3. - 2. * c), .30); l = dot(c, vec3(.27,.62,.11)); c = mix(c, c * vec3(.96, .94, 1.10) + ${K('#14102c')} * .05, 1. - ss(.0, .30, l)); c = mix(c, c * vec3(1.04, .985, 1.0), ss(.35, .9, l));
      c = pow(max(c, 0.), vec3(1. / 2.2)); float t0 = floor(uCzas * 12.); float zi = h21(gl_FragCoord.xy + fract(t0 * vec2(.713, .377)) * 511.) + h21(gl_FragCoord.xy * 1.31 + fract(t0 * vec2(.137, .911)) * 317.) - 1.; float pa = texture(tSzum, v * as * 3.).a - .5; c += zi * .014 + pa * .010; wy = vec4(c, 1.); }`, { tS: { value: R.c.texture }, tB: { value: null }, tB2: { value: null }, uEks: { value: 1.16 }, uDeszcz: { value: 1 } });

  const krok = (m, cel) => { q.material = m; renderer.setRenderTarget(cel); renderer.render(sc, oc); };
  let W = 0, H = 0; const set = (r, s) => r.setSize(Math.max(1, Math.ceil(W * s)), Math.max(1, Math.ceil(H * s)));
  return {
    R, film,
    resize(w, h, ss = 1) { W = Math.round(w * ss); H = Math.round(h * ss); R.sc.samples = hi ? (ss > 1.3 ? 2 : 4) : 0; for (const r of [R.sc, R.a, R.b, R.c]) set(r, 1); const s = hi ? 0.5 : 0.34; set(R.ao, hi ? 0.66 : 0.5); set(R.ao2, hi ? 0.66 : 0.5); set(R.vol, s); set(R.vol2, s); R.bl.forEach((r, i) => set(r, 0.5 ** (i + 1))); R.up.forEach((r, i) => set(r, 0.5 ** (i + 1))); PU.uPx.value.set(1 / W, 1 / H); PU.uSk.value = Math.max(0.55, Math.min(W, H * 1.4) / 720 * (H > W ? 0.95 : 0.715 * 1.4 / 1)); },
    rysuj(scena, cam, tryb) {
      renderer.setRenderTarget(R.sc); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scena, cam);
      PU.uPI.value.copy(cam.projectionMatrixInverse); PU.uKM.value.copy(cam.matrixWorld); PU.uVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); PU.uBl.value = cam.near; PU.uDl.value = cam.far;
      krok(ao, R.ao); rozA.uniforms.tA.value = R.ao.texture; rozA.uniforms.uA.value.set(1 / R.ao.width, 1 / R.ao.height); krok(rozA, R.ao2); krok(vol, R.vol); rozV.uniforms.tA.value = R.vol.texture; rozV.uniforms.uA.value.set(1 / R.vol.width, 1 / R.vol.height); krok(rozV, R.vol2);
      krok(zloz, R.a); krok(gwasz, R.b); if (tryb === 'bezgwaszu') krok(kopia(R.a.texture), R.b); krok(tusz, R.c); if (tryb === 'beztuszu') krok(kopia(R.b.texture), R.c);
      let a = R.c; R.bl.forEach((r, i) => { dol.uniforms.tA.value = a.texture; dol.uniforms.uA.value.set(1 / a.width, 1 / a.height); dol.uniforms.uProg.value = i ? 0 : 0.85; krok(dol, r); a = r; });
      for (let i = 4; i >= 0; i--) { gora.uniforms.tA.value = a.texture; gora.uniforms.tB.value = R.bl[i].texture; gora.uniforms.uA.value.set(1 / a.width, 1 / a.height); krok(gora, R.up[i]); a = R.up[i]; }
      film.uniforms.tB.value = R.up[0].texture; film.uniforms.tB2.value = R.up[3].texture; krok(film, null);
    },
    dispose() { for (const r of [R.sc, R.ao, R.ao2, R.vol, R.vol2, R.a, R.b, R.c, ...R.bl, ...R.up]) r.dispose(); R.sc.depthTexture.dispose(); for (const m of [ao, rozA, rozV, vol, zloz, gwasz, tusz, dol, gora, film]) m.dispose(); q.geometry.dispose(); },
  };
  function kopia(t) { return mat('precision highp float; in vec2 v; out vec4 wy; uniform sampler2D tK; void main(){ wy = texture(tK, v); }', { tK: { value: t } }); }
}
