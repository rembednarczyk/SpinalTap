// Wspólny GLSL i fabryka materiałów: gwasz pod spodem, dwa twarde progi światła, objętość barwnego światła lamp i neonów.
// Każdy materiał zapisuje dwa cele: kolor (a = mokry bruk) oraz normalną, identyfikator części i udział gwaszu.
import * as THREE from 'three';

const l1 = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const lin = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => l1(v / 255)); };
/** Kolor z zapisu szesnastkowego jako liniowy vec3 w GLSL. */
export const K = (h, m = 1) => `vec3(${lin(h).map((v) => (v * m).toFixed(5)).join(',')})`;

export const WSPOLNE = /* glsl */`
uniform float uCzas, uGora; uniform sampler2D tSzum, tPedzel; uniform vec3 uKs;
uniform highp sampler3D tLC, tLD; uniform vec3 uLMin, uLRoz;
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ss(float a, float b, float x){ return smoothstep(a, b, x); }
// łuna i mgła: ta sama barwa dla nieba przy horyzoncie i dla oddali
vec3 luna(vec3 d){
  float h = max(d.y, 0.), e = max(dot(normalize(vec3(d.x, 0., d.z) + 1e-5), normalize(vec3(1., 0., .0))), 0.);
  vec3 c = mix(${K('#1d1a2e')}, ${K('#04050b')}, pow(clamp(h * 1.6, 0., 1.), .5));
  c += ${K('#ff5fa0')} * .013 * exp(-h * 7.) * (.20 + .80 * pow(e, 8.)) + ${K('#ff9a55')} * .030 * exp(-h * 13.) * (.25 + .75 * pow(e, 8.));
  c += ${K('#8c5c58')} * (.014 + .040 * uGora) * exp(-h * 15.) * (.45 + .55 * pow(e, 3.));
  c += ${K('#6a5cff')} * .004 * exp(-h * 3.2);
  return c;
}
float mglaIle(vec3 a, vec3 b){
  vec3 v = b - a; float d = length(v), dy = v.y; float H1 = 150., H2 = 16.;
  float w1 = abs(dy) < .5 ? exp(-max(a.y, 0.) / H1) : H1 * (exp(-max(a.y, 0.) / H1) - exp(-max(b.y, 0.) / H1)) / dy;
  float w2 = abs(dy) < .5 ? exp(-max(a.y, 0.) / H2) : H2 * (exp(-max(a.y, 0.) / H2) - exp(-max(b.y, 0.) / H2)) / dy;
  return 1. - exp(-d * (.00016 + .00125 * clamp(w1, 0., 1.)) - min(max(d - 130. * uGora, 0.), 900.) * (.0016 - .0006 * uGora) * clamp(w2, 0., 1.));
}
vec4 swC(vec3 p){ vec3 q = (p - uLMin) / uLRoz; vec3 e = smoothstep(vec3(0.), vec3(.02), q) * smoothstep(vec3(0.), vec3(.02), 1. - q); return texture(tLC, q) * e.x * e.y * e.z; }
vec4 swD(vec3 p){ return texture(tLD, (p - uLMin) / uLRoz); }
float kaluza(vec2 xz){ float a = texture(tSzum, xz / 23.).r, b = texture(tSzum, xz / 5.3 + .37).g; return ss(.47, .60, a * .72 + b * .30); }
`;

export const TUSZ = K('#0b1016');

/**
 * kod ustawia: alb, N, emis, id (0 = bez kreski wewnątrz), gw (0..1 gwasz), blask (0..1 twardy odblask), mok (odbicie), lam (0..1 siła lamp), cie (0..1 cień własny), przep.
 * Do dyspozycji: wp, V, T, B, P (metry na powierzchni), vU, vD (dane), vK (kolor), vO (okno), vW (wymiary okna).
 */
export function fabryka(U) {
  return (nazwa, kod, { strona = THREE.FrontSide, add = false, pre = '', wierz = '', wlasne = {}, swiatlo = true, zapisGl = !add, mgla = 1, off = 0 } = {}) => {
    const m = new THREE.ShaderMaterial({ name: `pm-${nazwa}`, glslVersion: THREE.GLSL3, side: strona, uniforms: { ...U, ...wlasne }, depthWrite: zapisGl,
      vertexShader: `in vec4 dane; in vec3 kol; in vec4 okno; in vec2 wym; out vec3 vWP, vN, vK; out vec2 vU, vW; out vec4 vD, vO; uniform float uCzas;
      void main(){ vec3 p = position, n = normal; ${wierz} vec4 w = modelMatrix * vec4(p, 1.); vWP = w.xyz; vN = mat3(modelMatrix) * n; vU = uv; vD = dane; vK = kol; vO = okno; vW = wym; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `precision highp float; precision highp sampler3D; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
      in vec3 vWP, vN, vK; in vec2 vU, vW; in vec4 vD, vO;
      ${WSPOLNE}
      uniform sampler2D tTynk, tCegla, tDach, tSiec, tLitery, tCienMap; uniform mat4 uCienM; uniform vec2 uSiecM; uniform float uFmgly;
      ${pre}
      vec3 nmap(vec4 t, vec3 T, vec3 B, vec3 N, float s){ vec2 n = (t.xy * 2. - 1.) * s; return normalize(T * n.x + B * n.y + N); }
      float cienK(vec3 p){ vec4 c = uCienM * vec4(p, 1.); vec3 q = c.xyz * .5 + .5; if (q.x < .002 || q.x > .998 || q.y < .002 || q.y > .998) return 1.; float s = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i & 1), float(i >> 1)) - .5; s += step(q.z - .0011, texture(tCienMap, q.xy + o * .00022).r); } return ss(.25, .75, s * .25); }
      void main(){
        vec3 wp = vWP, V = normalize(cameraPosition - wp), N = normalize(vN); ${strona === THREE.DoubleSide ? 'if (dot(N, V) < 0.) N = -N;' : ''} vec3 N0 = N;
        vec3 T = abs(N.y) > .97 ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), N)), B = cross(N, T); vec2 P = vec2(dot(wp, T), dot(wp, B));
        vec3 alb = vec3(.4), emis = vec3(0.); float id = 1., gw = 1., blask = 0., mok = 0., lam = 1., cie = 1., przep = 0., rim = 0., odl = distance(cameraPosition, wp);
        ${kod}
        vec3 c = emis;
        ${swiatlo ? `{
          vec4 pe = texture(tPedzel, P / 3.1), pd = texture(tPedzel, P / .83 + .3);
          float dr = (pe.r - .5) * .42 + (pd.r - .5) * .16; // pociągnięcie pędzla przesuwa granicę światła
          alb *= 1. + ((pe.r - .5) * .34 + (pd.r - .5) * .16 + (pd.b - .5) * .10) * gw;
          // cień: plamy śliwki, granatu i zgaszonego turkusu
          float pl = texture(tSzum, P / 9. + .13).r; vec3 cn = mix(${K('#443c66')}, ${K('#344668')}, ss(.35, .65, pl)); cn = mix(cn, ${K('#5a3c56')}, ss(.55, .8, texture(tSzum, P / 5. + .6).g) * .8);
          c += alb * cn * (.25 + .15 * N.y) * (.74 + .52 * pe.g);
          // księżyc: dwa twarde progi, twardy cień
          float nl = dot(N, uKs) + dr * .10; float k = .55 * ss(.03, .07, nl) + .45 * ss(.42, .47, nl); vec3 kj = vec3(pe.g - .5, pd.r - .5, pe.b - .5) * .10;
          float ck = cienK(wp + N0 * .06 + kj * .5); c += alb * ${K('#8fa0d8')} * (.62 + .75 * uGora) * k * ck * cie;
          // lampy i neony z objętości: twarde koła światła o malowanej krawędzi
          vec3 ps = wp + N0 * .42 + (T * (pe.r - .5) + B * (pe.b - .5)) * .5; vec4 lc = swC(ps), ld = swD(ps); float I0 = max(lc.a, 1e-4); vec3 D = ld.xyz / max(ld.w, 1e-4); float dl = length(D);
          float nd = dot(N, D); float wr = mix(.55, max(nd * 1.15 + .12, 0.), clamp(dl * 1.1, 0., 1.)); wr = max(wr, przep * .8); float I = I0 * wr * lam;
          float Iq = I * (1. + dr * .8); float ba = .06 * ss(.17, .19, Iq) + .24 * ss(.44, .48, Iq) + .46 * ss(1.15, 1.22, Iq) + .80 * ss(3.3, 3.5, Iq); float ci = I / (1. + .30 * I);
          vec3 kc = lc.rgb / I0; float mx = max(kc.r, max(kc.g, kc.b)); kc = mix(pow(kc / max(mx, 1e-3), vec3(1.1)), vec3(.80, .74, .78), .20);
          vec3 ak = mix(alb * kc, alb * dot(kc, vec3(.3, .5, .2)) * 1.15, .30); // część światła zostawia ścianie jej własną farbę
          c += ak * mix(ci * .55, ba, .84) * 1.35;
          // twardy odblask lampy i księżyca
          vec3 Hl = normalize(D / max(dl, 1e-3) + V), Hk = normalize(uKs + V); float hl = max(dot(N, Hl), 0.), hk = max(dot(N, Hk), 0.);
          c += blask * (kc * min(I0, 3.) * .55 * ss(.90, .925, hl + dr * .05) + ${K('#c8d4ff')} * .30 * ss(.955, .965, hk + dr * .03) * ck);
          float fr = 1. - max(dot(N, V), 0.); c += rim * ss(.62, .70, fr) * (kc * min(I0, 2.) * .30 + ${K('#ff8ad6')} * .10 + ${K('#8fa0ff')} * .16);
        }` : ''}
        float fMg = ${add ? '0.' : `mglaIle(cameraPosition, wp) * ${mgla.toFixed(3)}`}; c = mix(c, luna(-V), clamp(fMg, 0., 1.));
        if (!(c.r + c.g + c.b < 1e5)) c = vec3(.01);
        ${add ? `float fa = 1. - mglaIle(cameraPosition, wp) * ${mgla.toFixed(3)}; o0 = vec4(c * fa, 0.); o1 = vec4(0.);` : 'o0 = vec4(c, mok); o1 = vec4(N.xz * .5 + .5, id, gw * .45 + step(0., N.y) * .5);'}
      }` });
    if (add) { m.transparent = true; m.blending = THREE.CustomBlending; m.blendSrc = m.blendDst = THREE.OneFactor; m.blendEquation = THREE.AddEquation; }
    if (off) { m.polygonOffset = true; m.polygonOffsetFactor = off; m.polygonOffsetUnits = off; }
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
  // pociągnięcia płaskiego pędzla: w każdej komórce kilka obróconych prostokątów, wygrywa ostatni
  vec3 pedz(vec2 p, float k, float kat0){ vec2 u = p * k, i = floor(u); vec3 o = vec3(.5, .5, .5); float naj = -1.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 c = i + vec2(x, y), m = mod(c, k); float r = h2(m + 3.1), kol = h2(m + 19.7); if (r < naj) continue; vec2 s = c + vec2(h2(m + 7.), h2(m + 11.)); float a = kat0 + (h2(m + 23.) - .5) * 1.1; vec2 d = u - s; d = vec2(cos(a) * d.x + sin(a) * d.y, -sin(a) * d.x + cos(a) * d.y); float wl = n(vec2(d.y * 9. + r * 40., r * 9.), 1000.); float e = max(abs(d.x) - 1.25 - wl * .55, (abs(d.y) - .52) * 2.2); if (e < 0.) { naj = r; o = vec3(kol, clamp(-e * 2., 0., 1.), .35 + .65 * n(vec2(d.x * .8, d.y * 22. + r * 30.), 1000.)); } } return o; }
  `;
  const zrob = (cialo, normal, s = rozm) => {
    const rt = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
    q.material = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: normal ? `${G} vec4 H(vec2 v){ ${cialo} } void main(){ float e = ${(1 / s).toFixed(6)}; vec4 a = H(v); float x = H(fract(v + vec2(e, 0.))).x - H(fract(v - vec2(e, 0.))).x, y = H(fract(v + vec2(0., e))).x - H(fract(v - vec2(0., e))).x; vec3 m = normalize(vec3(-x * ${normal.toFixed(1)}, -y * ${normal.toFixed(1)}, 1.)); gl_FragColor = vec4(m.xy * .5 + .5, a.y, a.z); }` : `${G} void main(){ ${cialo} }` });
    const st = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(st); q.material.dispose(); return rt;
  };
  const szum = zrob('float a = fbm(v, 4.), b = fbm(v + .5, 14.), c = wor(v + (vec2(n(v*8.,8.), n(v*8.+3.,8.))-.5)*.05, 9.), d = n(v * 256., 256.); gl_FragColor = vec4(clamp((a - .22) * 1.75, 0., 1.), clamp((b - .22) * 1.75, 0., 1.), c, d);', 0);
  const pedzel = zrob('vec3 a = pedz(v, 9., .35), b = pedz(v + .37, 21., -.5); gl_FragColor = vec4(mix(a.r, b.r, .35), mix(fbm(v, 6.), a.g, .5), mix(a.b, b.b, .5), 1.);', 0);
  const tynk = zrob('float g = n(v * 120., 120.) * .22, k = fbm(vec2(v.x, v.y) + .3, 6.), p = wor(v + (vec2(fbm(v, 9.), fbm(v + .4, 9.)) - .5) * .12, 5.), r = 1. - smoothstep(.0, .022, p); float h = k * 1.6 + g * .6 - r * .35; return vec4(h, g * 1.6 + k * .5, r, 0.);', 5);
  const cegla = zrob('vec2 p = v * vec2(4., 8.); float w = mod(floor(p.y), 2.); p.x += w * .5; vec2 i = vec2(mod(floor(p.x), 4.), floor(p.y)), f = fract(p); vec2 b = min(f, 1. - f) * vec2(.26, .075); float e = min(b.x, b.y) + (fbm(v, 24.) - .5) * .004; float m = smoothstep(.003, .009, e); float l = h2(i + 3.); return vec4(m * (1. + .5 * (l - .5)) + fbm(v, 30.) * .35, l, 1. - m, 0.);', 6);
  const dach = zrob('vec2 p = v * vec2(8., 10.); float h = 0., l = 0., kr = 1.; for (int j = 1; j >= 0; j--) { float y = floor(p.y) + float(j); float w = mod(y, 2.) * .5; float x = p.x + w; vec2 i = vec2(mod(floor(x), 8.), mod(y, 10.)); vec2 f = vec2(fract(x) - .5, p.y - y + 1.); float dl = 1. - f.y; bool w1 = abs(f.x) < .485 && (dl < .35 || length(vec2(f.x * .92, dl - .35)) < .46); if (w1 && l == 0.) { h = .35 + dl * .8 + (.25 - f.x * f.x) * .35 + (h2(i) - .5) * .25; l = .02 + h2(i + 5.); kr = 0.; } } return vec4(h, l, kr, 0.);', 5);
  q.geometry.dispose();
  const X = { tSzum: szum, tPedzel: pedzel, tTynk: tynk, tCegla: cegla, tDach: dach };
  return { U: { ...Object.fromEntries(Object.entries(X).map(([k, r]) => [k, { value: r.texture }])), tSiec: { value: siecTex } }, dispose() { for (const r of Object.values(X)) r.dispose(); siecTex.dispose(); } };
}
