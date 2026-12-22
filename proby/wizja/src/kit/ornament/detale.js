// Detal architektoniczny: attyka, kartusz, balkon, konsola, maszkaron, winorośl, sterczyna, opaska okna, portal.
// Każda funkcja zwraca Zestaw (albo dopisuje do podanego `z` z macierzą `m`); .gotowe(materialy) daje grupę z nazwanymi częściami.
import * as THREE from 'three';
import { Zestaw, los, lerp, mac, macOsie, przeciagnij, PROFILE, mapy, rura, plyta, klocek, gzyms, profilGzymsu, zwoj, klamra, wytlocz } from './baza.js';
import { siec, siecPromienista, przytnij, naloz, rozeta, okrag, serce, lukL, ramkaMapy } from './siec.js';
import { smin, smax, kula, elipsoida, kapsula, siatkaSDF } from './sdf.js';
import { rzezbaKozla, OKO } from './koziol.js';

const T = Math.PI * 2, K = new Map(); // pamięć podręczna geometrii bazowych
const pam = (k, f) => { if (!K.has(k)) K.set(k, f()); return K.get(k); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const wst = (z, m, w) => { if (!z) return w; z.wstaw(w, m || mac()); return z; };

/* ---------- drobne ---------- */
/** Bryła obrotowa z profilu [[r,y]...] */
export const toczone = (p, n = 16) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(Math.max(1e-4, q[0]), q[1])), n);
const sterProfil = [[0, 0], [0.5, 0], [0.5, 0.08], [0.42, 0.1], [0.36, 0.16], [0.3, 0.2]];
/** Sterczyna: cokół, wazon, obelisk i kula. h wysokość całkowita. */
export function sterczyna({ h = 1.2, rodzaj = 'obelisk', jakosc = 'high', z = null, m = null } = {}) {
  const w = new Zestaw('sterczyna'), s = h, n = jakosc === 'high' ? 16 : 8;
  w.dodaj('stiuk', klocek(-0.13 * s, 0, -0.13 * s, 0.26 * s, 0.05 * s, 0.26 * s)).dodaj('stiuk', klocek(-0.105 * s, 0.05 * s, -0.105 * s, 0.21 * s, 0.17 * s, 0.21 * s)).dodaj('stiuk', klocek(-0.135 * s, 0.22 * s, -0.135 * s, 0.27 * s, 0.035 * s, 0.27 * s));
  if (rodzaj === 'obelisk') {
    const g = new THREE.CylinderGeometry(0.018 * s, 0.105 * s, 0.5 * s, 4, 1); g.rotateY(T / 8); g.translate(0, 0.56 * s, 0); const gg = g.index ? g.toNonIndexed() : g; gg.computeVertexNormals();
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) w.dodaj('stiuk', pam('kul' + n, () => new THREE.SphereGeometry(1, n, n / 2)), mac(a * 0.075 * s, 0.283 * s, b * 0.075 * s, 0, 0, 0, 0.032 * s));
    w.dodaj('stiuk', gg); w.dodaj('stiuk', klocek(-0.05 * s, 0.62 * s, -0.05 * s, 0.1 * s, 0.018 * s, 0.1 * s));
    w.dodaj('zloto', pam('kul' + n, () => new THREE.SphereGeometry(1, n, n / 2)), mac(0, 0.86 * s, 0, 0, 0, 0, 0.055 * s)); w.dodaj('zloto', pam('igla', () => new THREE.ConeGeometry(1, 1, 6)), mac(0, 0.955 * s, 0, 0, 0, 0, 0.012 * s, 0.1 * s, 0.012 * s));
  } else {
    w.dodaj('stiuk', toczone([[0.05, 0.255], [0.075, 0.27], [0.045, 0.3], [0.05, 0.33], [0.12, 0.42], [0.145, 0.5], [0.13, 0.57], [0.085, 0.6], [0.1, 0.63], [0.075, 0.65], [0.02, 0.66]].map((q) => [q[0] * s, q[1] * s]), n));
    w.dodaj('zloto', toczone([[0.05, 0.655], [0.085, 0.7], [0.075, 0.78], [0.03, 0.88], [0.0, 1]].map((q) => [q[0] * s, q[1] * s]), n));
  }
  return wst(z, m, w);
}
/** Muszla (koncha) płaska: promień r, żeber n, ku +z, zawias na dole. */
export function muszla(r = 0.5, n = 11, gl = 0.22, hi = true) {
  const P = [], I = [], R = hi ? 8 : 4, A = n * (hi ? 6 : 3); for (let j = 0; j <= R; j++) for (let i = 0; i <= A; i++) { const a = Math.PI * (i / A), q = j / R, f = Math.abs(Math.sin(i / A * n * Math.PI)), rr = r * q * (0.9 + 0.1 * Math.pow(f, 0.6) * q); P.push(-Math.cos(a) * rr, Math.sin(a) * rr, r * gl * (0.35 + 0.65 * Math.pow(f, 0.7)) * Math.sin(klamra(q * 0.86 + 0.05) * Math.PI) + (q < 0.15 ? r * 0.12 : 0)); }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i; I.push(a, a + 1, a + A + 1, a + 1, a + A + 2, a + A + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  const nz = g.attributes.normal.array; let s = 0; for (let i = 2; i < nz.length; i += 3) s += nz[i]; if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); } return g;
}
/** Listwa zwinięta (esownica) z oczkiem-guzem; prowadzi od a do b (oczka). */
function esownica(w, a, b, o = {}, { szer = 0.08, wys = 0.06, rola = 'stiuk', oczko = 'zloto', gr = 0, z0 = 0, m = null, jakosc = 'high' } = {}) {
  const hi = jakosc === 'high', s = zwoj(a, b, { krokKat: hi ? 0.3 : 0.55, ...o }); w.dodaj(rola, przeciagnij([s], { szer, wys, z0, profil: hi ? PROFILE.zebro : PROFILE.prosta }), m);
  if (gr) { // podkład pod zwojem, żeby esownica była bryłą, nie nitką
    w.dodaj(rola, przeciagnij([{ p: s.p, sz: s.sz }], { szer: szer * 1.0, wys: gr, z0: z0 - gr, profil: PROFILE.plaska }), m);
  }
  const k = (p, r) => w.dodaj(oczko, rozeta(2, jakosc), (m || mac()).clone().multiply(mac(p[0], p[1], z0 + wys * 0.4, 0, 0, 0, r)));
  if (o.rodzaj !== 'J') k(a, szer * 0.42); k(b, szer * 0.42); return s;
}

/* ---------- konsola ---------- */
/** Konsola wolutowa: górna krawędź y=0, ściana z=0, wysięg gl ku +z, szer wzdłuż x. Z boku dwie spirale, od przodu liść akantu. */
export function konsola({ szer = 0.28, h = 0.62, gl = 0.55, lisc = true, jakosc = 'high', z = null, m = null } = {}) {
  const w = new Zestaw('konsola'), hi = jakosc === 'high', yt = -0.075 * h, H = h + yt, R = Math.min(H * 0.27, gl * 0.36), r = R * 0.6, c1 = [gl - R, yt - R], c2 = [r * 1.25, -h + r], pr = [];
  // obrys w płaszczyźnie (wysięg, y): góra, oko duże, wklęsły grzbiet, oko małe
  const n = hi ? 14 : 7; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - i / n * Math.PI * 0.86; pr.push([c1[0] + Math.cos(a) * R, c1[1] + Math.sin(a) * R]); }
  const A = pr.at(-1), an = Math.PI / 2 - Math.PI * 0.86, d1 = [Math.sin(an), -Math.cos(an)], ab = 0.75, B = [c2[0] + Math.cos(ab) * r, c2[1] + Math.sin(ab) * r], d2 = [Math.sin(ab), -Math.cos(ab)], D = Math.hypot(A[0] - B[0], A[1] - B[1]) * 0.45;
  for (let i = 1; i < 10; i++) { const t = i / 10, u = 1 - t; pr.push([0, 1].map((k) => u ** 3 * A[k] + 3 * u * u * t * (A[k] + d1[k] * D) + 3 * u * t * t * (B[k] - d2[k] * D) + t ** 3 * B[k])); }
  for (let i = 0; i <= n; i++) { const a = ab - i / n * Math.PI * 1.15; pr.push([c2[0] + Math.cos(a) * r, c2[1] + Math.sin(a) * r]); }
  const ks = [[0, yt], ...pr, [0, -h + r * 1.2]].reverse(), obr = macOsie(V(0, 0, 0), V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)); w.dodaj('kamien', wytlocz(ks, szer * 0.82), obr);
  for (const s of [1, -1]) { // boki: listwa po obrysie zwinięta w obu oczach
    const M = macOsie(V(s * szer * 0.41, 0, 0), V(0, 0, 1), V(0, 1, 0), V(1, 0, 0)).multiply(mac(0, 0, 0, 0, 0, 0, 1, 1, s)), l = [], spi = (c, q, a0, kier) => Array.from({ length: hi ? 22 : 10 }, (_, i, N = hi ? 21 : 9) => { const t = i / N, a = a0 + kier * t * T * 1.25, rr = q * (0.86 - 0.66 * t); return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr]; });
    l.push(...spi(c1, R, an + 0.1, 1).reverse()); for (let i = n + 2; i < n + 9; i++) { const p = pr[i], q = pr[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], g = Math.hypot(dx, dy); l.push([p[0] + dy / g * R * 0.14, p[1] - dx / g * R * 0.14]); } l.push(...spi(c2, r, ab - 0.1, -1));
    w.dodaj('kamien', przeciagnij([{ p: l }], { szer: R * 0.27, wys: szer * 0.1, profil: hi ? PROFILE.zebro : PROFILE.prosta }), M); w.dodaj('zloto', rozeta(2, jakosc), M.clone().multiply(mac(c1[0], c1[1], 0, 0, 0, 0, R * 0.2))); w.dodaj('kamien', rozeta(2, jakosc), M.clone().multiply(mac(c2[0], c2[1], 0, 0, 0, 0, r * 0.24)));
  }
  w.dodaj('kamien', klocek(-szer / 2, yt, 0, szer, 0.045 * h, gl * 1.03)); w.dodaj('kamien', klocek(-szer * 0.54, yt + 0.045 * h, 0, szer * 1.08, 0.03 * h, gl * 1.08));
  if (lisc) w.dodaj('stiuk', lisPoKrzywej(pr.slice(Math.round(n * 0.3), n + 10), szer * 0.78, szer * 0.1, hi ? 26 : 10, hi ? 13 : 7), obr.clone().multiply(mac(0, 0, 0)));
  return wst(z, m, w);
}
/** Liść akantu położony na krzywej [[z,y]...]: klapki, żyła, wywinięty czubek. */
function lisPoKrzywej(k, szer, gr, N, A, zn = 1) {
  const P = [], I = [], cum = [0]; for (let i = 1; i < k.length; i++) cum.push(cum[i - 1] + Math.hypot(k[i][0] - k[i - 1][0], k[i][1] - k[i - 1][1])); const L = cum.at(-1);
  for (let j = 0; j <= N; j++) { const v = j / N, s = v * L; let i = 1; while (i < k.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), a = k[i - 1], b = k[i], x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; const f = v * 4.2, kl = 0.68 + 0.32 * Math.pow(Math.abs(Math.sin(f * Math.PI)), 0.55), ob = (v < 0.12 ? 0.72 + v * 2.3 : 1) * Math.pow(Math.max(0, 1 - Math.pow(v, 3.2)), 0.6);
    for (let q = 0; q < A; q++) { const u = q / (A - 1) * 2 - 1, au = Math.abs(u), h = gr * (0.35 + 0.5 * (1 - au) + 0.32 * Math.cos(u * Math.PI * 3) + 0.28 * Math.sin((v * 4.2 - au * 0.9) * Math.PI * 2) * au) + gr * 3.4 * Math.pow(v, 9) - gr * 0.5 * (au > 0.95); P.push(x + zn * nx * h, y + zn * ny * h, -u * szer / 2 * kl * ob); } }
  for (let j = 0; j < N; j++) for (let i = 0; i < A - 1; i++) { const a = j * A + i; I.push(a, a + 1, a + A, a + 1, a + A + 1, a + A); }
  return dwustronna(P, I);
}
/** Cienka blaszka widoczna z obu stron (bez materiału DoubleSide). */
function dwustronna(P, I) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const n = P.length / 3, N = Array.from(g.attributes.normal.array); g.setAttribute('position', new THREE.Float32BufferAttribute([...P, ...P], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...N, ...N.map((x) => -x)], 3)); const J = [...I]; for (let i = 0; i < I.length; i += 3) J.push(I[i] + n, I[i + 2] + n, I[i + 1] + n); g.setIndex(J); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 2)); return g; }
/** Liść akantu wolny: nasada (0,0), rośnie ku +y, czubek wywija się ku +z. */
export const akant = (szer = 0.3, dl = 0.6, wyg = 0.35, N = 16, A = 9) => { const g = lisPoKrzywej(Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [dl * wyg * Math.pow(t, 2.2), dl * t]; }), szer, szer * 0.09, N, A, -1); g.applyMatrix4(macOsie(V(0, 0, 0), V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0))); return g; };

const hi2 = (j) => j === 'high';
/* ---------- maszkaron ---------- */
/** Maszkaron z liści i wąsów; jedno oko jest obiektywem (soczewka w roli `szklo`). r: pół szerokości głowy. */
export function maszkaron({ r = 0.3, jakosc = 'high', obiektyw = true, z = null, m = null } = {}) {
  const w = new Zestaw('maszkaron'), hh = jakosc === 'high' ? 0.036 : 0.075;
  const g = pam('maszk' + hh, () => siatkaSDF((X, y, zz) => {
    const x = Math.abs(X); let d = elipsoida(x, y, zz, 0, 0.05, 0, 0.62, 0.82, 0.5);
    d = smin(d, elipsoida(x, y, zz, 0.3, -0.13, 0.36, 0.2, 0.17, 0.17), 0.14); // policzki
    d = smin(d, kapsula(x, y, zz, 0.06, 0.3, 0.52, 0.44, 0.44, 0.33, 0.085, 0.05), 0.08); // brwi
    d = smax(d, -elipsoida(x, y, zz, 0.25, 0.18, 0.54, 0.15, 0.105, 0.16), 0.07); // oczodoły
    d = smin(d, kula(x, y, zz, 0.25, 0.175, 0.37, 0.105), 0.02);
    d = smin(d, kapsula(x, y, zz, 0, 0.27, 0.47, 0, -0.04, 0.66, 0.05, 0.085), 0.06); d = smin(d, kula(x, y, zz, 0.09, -0.06, 0.55, 0.062), 0.04); // nos
    // wąsy zwinięte
    d = smin(d, kapsula(x, y, zz, 0.03, -0.17, 0.56, 0.24, -0.25, 0.52, 0.06, 0.055), 0.03); d = smin(d, kapsula(x, y, zz, 0.24, -0.25, 0.52, 0.44, -0.17, 0.4, 0.055, 0.035), 0.03); d = smin(d, kula(x, y, zz, 0.47, -0.1, 0.38, 0.055), 0.03);
    d = smax(d, -elipsoida(x, y, zz, 0, -0.36, 0.5, 0.17, 0.095, 0.24), 0.04); // usta
    d = smin(d, elipsoida(x, y, zz, 0, -0.47, 0.42, 0.18, 0.055, 0.1), 0.04);
    return Math.max(d, -zz + 0.0);
  }, [-1.1, -1.12, -0.05], [1.1, 1.2, 0.85], hh));
  w.dodaj('stiuk', g, mac(0, 0, 0, 0, 0, 0, r));
  const li = pam('akM' + jakosc, () => akant(0.46, 0.62, 0.42, hi2(jakosc) ? 16 : 7, hi2(jakosc) ? 9 : 5)); // dwa wieńce liści: włosy i broda
  for (let i = 0; i < 26; i++) { const wn = i >= 13, k = wn ? 13 : 13, a = ((i % 13) + (wn ? 0.5 : 0)) / k * T + Math.PI / 2, q = wn ? 0.5 : 0.44, dol = Math.max(0, -Math.sin(a)), sk = (wn ? 0.98 : 0.82) * (1 + 0.28 * dol * dol); w.dodaj('stiuk', li, mac(Math.cos(a) * q * 0.95 * r, (0.04 + Math.sin(a) * q * 1.18) * r, (wn ? 0.02 : 0.15) * r, 0, 0, a - Math.PI / 2, sk * r)); }
  if (obiektyw) { w.dodaj('zloto', new THREE.TorusGeometry(0.115 * r, 0.028 * r, 6, 20), mac(0.25 * r, 0.175 * r, 0.46 * r)); w.dodaj('szklo', new THREE.SphereGeometry(0.085 * r, 14, 8), mac(0.25 * r, 0.175 * r, 0.44 * r)); }
  return wst(z, m, w);
}

/* ---------- winorośl ---------- */
export function lisWinny(jakosc = 'high') {
  return pam('lisc' + jakosc, () => {
    const hi = jakosc === 'high', n = hi ? 45 : 15, R = hi ? 4 : 2, P = [], I = [];
    const kont = (a) => { // a: 0 = czubek (+y); pięć klap, zatoki, ząbki
      let r = 0; for (const [c, w, s] of [[0, 0.62, 1], [1.05, 0.55, 0.88], [-1.05, 0.55, 0.88], [2.05, 0.5, 0.66], [-2.05, 0.5, 0.66]]) { let d = Math.abs(a - c); r = Math.max(r, s * (1 - Math.pow(Math.min(1, d / w), 1.6) * 0.52)); } if (Math.abs(a) > 2.65) r = lerp(r, 0.12, klamra((Math.abs(a) - 2.65) / 0.42)); return r * (1 - 0.06 * (Math.round(a / T * n) % 2 ? 1 : 0)); };
    for (let j = 0; j <= R; j++) for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * T, q = j / R, r = kont(a) * q, zyl = Math.min(...[0, 1.05, -1.05, 2.05, -2.05].map((c) => Math.abs(a - c))); P.push(Math.sin(a) * r, Math.cos(a) * r, 0.13 * Math.min(1, zyl * 2.6) * q - 0.2 * q * q * r + 0.03); }
    for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; if (j) I.push(a, a + n + 1, a + 1); I.push(a + 1, a + n + 1, a + n + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const uv = []; for (let i = 0; i < P.length; i += 3) uv.push(P[i] * 0.5 + 0.5, P[i + 1] * 0.5 + 0.5); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const N = g.attributes.normal.array; let s = 0; for (let i = 2; i < N.length; i += 3) s += N[i]; if (s < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); } return g;
  });
}
/** Układ kiści: pozycje jagód [x,y,z,r] w bryle o wysokości 1 (wisi w dół od 0). */
export const kisc = (ziarno = 1, rz = 7) => { const r = los(ziarno), o = []; for (let j = 0; j < rz; j++) { const t = j / (rz - 1), R = 0.3 * Math.pow(1 - t, 0.75) * (j === 0 ? 0.75 : 1), n = Math.max(1, Math.round(R * 24)); for (let i = 0; i < n; i++) { const a = i / n * T + j * 1.3 + r() * 0.2; o.push([Math.cos(a) * R, -0.1 - t * 0.82, Math.sin(a) * R, 0.088 * (0.9 + r() * 0.2)]); } } return o; };
/**
 * Winorośl po linii: p [[x,y]...] w metrach (na powierzchni `mapa`), skala = szerokość liścia.
 * Pęd faluje, liście naprzemiennie, kiście i wąsy.
 */
export function winorosl({ p = [[-1, 0], [1, 0]], skala = 0.28, fala = 0.35, gestosc = 1, grona = 0.35, ziarno = 1, mapa = mapy.plaska(), jakosc = 'high', role = {}, z = null, m = null } = {}) {
  const w = new Zestaw('winorosl'), rnd = los(ziarno), ro = { pedy: 'stiuk', liscie: 'stiuk', grona: 'zloto', ...role }, hi = jakosc === 'high'; let L = 0; const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const wez = (s) => { let i = 1; while (i < p.length - 1 && cum[i] < s) i++; const a = p[i - 1], b = p[i], l = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / l, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return [a[0] + dx * t * l, a[1] + dy * t * l, dx, dy]; };
  const okres = skala * 2.6, pkt = [], N = Math.max(8, Math.round(L / skala * 9)); const sr = (s) => { const [x, y, dx, dy] = wez(s), f = Math.sin(s / okres * T) * skala * fala; return [x - dy * f, y + dx * f, dx, dy, f]; };
  for (let i = 0; i <= N; i++) { const [x, y] = sr(i / N * L); const o = V(); mapa(x, y, skala * (0.13 + 0.05 * Math.cos(i / N * L / okres * T * 2)), o); pkt.push(o); }
  w.dodaj(ro.pedy, rura(pkt, (t) => skala * 0.075 * (1 - 0.35 * t), hi ? 7 : 4)); const kul = pam('jag' + jakosc, () => new THREE.IcosahedronGeometry(1, hi ? 1 : 0)), lis = lisWinny(jakosc);
  const kr = okres / 2 / gestosc; let nr = 0; for (let s = kr * 0.5; s < L; s += kr, nr++) {
    const [x, y, dx, dy] = sr(s), str = nr % 2 ? 1 : -1, a = Math.atan2(dy, dx) + str * (1.15 + rnd() * 0.35), od = skala * (0.62 + rnd() * 0.12), lx = x + Math.cos(a) * od, ly = y + Math.sin(a) * od;
    if (rnd() < grona) {
      const o = V(), q = V(), gora = V(); mapa(lx, ly, skala * 0.2, o); const fr = ramkaMapy(mapa, lx, ly, skala * 0.24, 1), sk = skala * 1.05, dol = m ? 0 : 0; for (const j of kisc(ziarno * 7 + nr, hi ? 7 : 5)) w.dodaj(ro.grona, kul, fr.clone().multiply(mac(j[0] * sk, j[1] * sk + 0.3 * sk + dol, Math.max(-0.05 * skala, j[2] * sk * 0.75), 0, 0, 0, j[3] * sk)));
    } else w.dodaj(ro.liscie, lis, ramkaMapy(mapa, lx, ly, skala * 0.13, 1).multiply(mac(0, 0, 0, rnd.od(-0.25, 0.25), rnd.od(-0.3, 0.3), a - Math.PI / 2 + rnd.od(-0.3, 0.3), skala * rnd.od(0.52, 0.66))));
    { const o1 = V(), o2 = V(), o3 = V(); mapa(x, y, skala * 0.12, o1); mapa((x + lx) / 2, (y + ly) / 2, skala * 0.2, o2); mapa(lx, ly, skala * 0.16, o3); w.dodaj(ro.pedy, rura([o1, o2, o3], skala * 0.026, 4)); }
    if (hi) { const b = Math.atan2(dy, dx) - str * 0.9, tx = x + Math.cos(b) * skala * 0.75, ty = y + Math.sin(b) * skala * 0.75, sp = zwoj([x, y], [tx, ty], { rodzaj: 'J', obrB: 1.8, lustro: str > 0 }); w.dodaj(ro.pedy, rura(sp.p.map((r) => mapa(r[0], r[1], skala * 0.1, V())), (t) => skala * 0.024 * (1 - 0.5 * t), 4)); }
  }
  return wst(z, m, w);
}

/* ---------- kartusz i godło ---------- */
/** Kartusz: owalna tarcza w zwijanym okuciu, muszla u góry, festony po bokach. h wysokość całości; tresc: 'koziol' | 'gladki' | 'rozeta' | 'maszkaron'. */
export function kartusz({ h = 1.4, tresc = 'koziol', jakosc = 'high', winoroslPoBokach = true, ziarno = 1, z = null, m = null } = {}) {
  const w = new Zestaw('kartusz'), s = h / 2, a = 0.4 * s, b = 0.52 * s, o = { jakosc, szer: 0.13 * s, wys: 0.085 * s };
  // podkład o falistej krawędzi (zwijana skóra) sięgający pod woluty
  const pod = []; for (let i = 0; i < 120; i++) { const t = i / 120 * T, c = Math.cos(t), q = Math.sin(t), f = 1 + 0.07 * Math.cos(t * 4) - 0.04 * Math.cos(t * 8); pod.push([Math.sign(c) * Math.pow(Math.abs(c), 0.8) * 0.64 * s * f, Math.sign(q) * Math.pow(Math.abs(q), 0.85) * 0.78 * s * f]); }
  w.dodaj('stiuk', plyta(pod, 0.07 * s, { faza: 0.025 * s, dzielFaze: 2 }));
  // tarcza wypukła
  const P = [], I = [], n = 48, R = 8; for (let j = 0; j <= R; j++) for (let i = 0; i <= n; i++) { const t = i / n * T, q = j / R; P.push(Math.cos(t) * a * q * 0.98, Math.sin(t) * b * q * 0.98, 0.07 * s + 0.1 * s * Math.sqrt(1 - q * q * 0.96)); } for (let j = 0; j < R; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; if (j) I.push(k, k + n + 1, k + 1); I.push(k + 1, k + n + 1, k + n + 2); }
  const tar = new THREE.BufferGeometry(); tar.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tar.setIndex(I); tar.computeVertexNormals(); const tu = []; for (let i = 0; i < P.length; i += 3) tu.push(P[i] / a / 2 + 0.5, P[i + 1] / b / 2 + 0.5); tar.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); w.dodaj('tarcza', tar);
  w.dodaj('zloto', przeciagnij([okrag(0, 0, a, 64, b)], { szer: 0.075 * s, wys: 0.075 * s, z0: 0.07 * s, profil: PROFILE.zebro }));
  // okucie: C po bokach, S u góry i dołu
  for (const l of [1, -1]) {
    const f = (x, y) => [x * l * s, y * s], lu = l < 0;
    esownica(w, f(0.52, 0.52), f(0.52, -0.46), { rodzaj: 'C', obrA: 1.35, obrB: 1.45, lustro: !lu, brzuch: 0.1, ostr: 0.35 }, { ...o, z0: 0.07 * s, gr: 0.07 * s });
    esownica(w, f(0.17, 0.83), f(0.5, 0.74), { rodzaj: 'S', obrA: 1.3, obrB: 1.2, lustro: lu, ostr: 0.4 }, { ...o, szer: 0.095 * s, z0: 0.09 * s, gr: 0.09 * s });
    esownica(w, f(0.12, -0.82), f(0.5, -0.7), { rodzaj: 'S', obrA: 1.3, obrB: 1.3, lustro: !lu, ostr: 0.4 }, { ...o, szer: 0.1 * s, z0: 0.08 * s, gr: 0.08 * s });
    w.dodaj('stiuk', akant(0.2 * s, 0.3 * s, 0.3), mac(l * 0.06 * s, -0.78 * s, 0.05 * s, 0, 0, Math.PI + l * 0.35));
    if (winoroslPoBokach) winorosl({ p: [f(0.72, 0.62), f(0.98, 0.3), f(0.95, -0.2), f(0.72, -0.72)], skala: 0.23 * s, grona: 0.4, gestosc: 1.3, ziarno: ziarno + (l > 0 ? 0 : 0), jakosc, mapa: mapy.plaska(), z: w, m: mac() });
  }
  w.dodaj('stiuk', muszla(0.24 * s, 9, 0.35), mac(0, 0.7 * s, 0.05 * s)); w.dodaj('zloto', rozeta(2, jakosc), mac(0, 0.71 * s, 0.13 * s, 0, 0, 0, 0.045 * s));
  if (tresc === 'koziol') godlo({ h: b * 1.72, jakosc, z: w, m: mac(0.0, -b * 0.86, 0.155 * s) });
  else if (tresc === 'rozeta') { w.dodaj('zloto', rozeta(0, jakosc), mac(0, 0, 0.16 * s, 0, 0, 0, 0.28 * s)); }
  else if (tresc === 'maszkaron') maszkaron({ r: 0.32 * s, jakosc, z: w, m: mac(0, 0, 0.12 * s) });
  return wst(z, m, w);
}
/** Godło: koziołek wspięty na krzew winny, h wysokość kozła, podstawa w y=0. Role: kozioł, zloto, zielen, grona. */
export function godlo({ h = 1, relief = 0.55, jakosc = 'high', winna = true, z = null, m = null } = {}) {
  const w = new Zestaw('godlo'), k = rzezbaKozla({ h: jakosc === 'high' ? 0.0085 : 0.017, splaszcz: relief }), M = mac(0.1 * h, 0, 0.03 * h, 0, 0, 0, h);
  w.dodaj('koziol', k.cialo, M).dodaj('zloto', k.rogi, M).dodaj('zloto', k.kopyta, M);
  w.dodaj('oko', pam('oczko', () => new THREE.SphereGeometry(1, 10, 6)), M.clone().multiply(mac(OKO[0], OKO[1], OKO[2] * relief, 0, 0, 0, OKO[3])));
  // karby na rogach
  if (jakosc === 'high') { const c = [[-0.055, 0.905, 0.0205], [-0.036, 0.943, 0.02], [-0.01, 0.97, 0.0185], [0.025, 0.985, 0.0175], [0.06, 0.989, 0.016], [0.095, 0.98, 0.014]], kat = [1.35, 1.0, 0.65, 0.25, -0.05, -0.4]; c.forEach((q, i) => w.dodaj('zloto', pam('karb', () => new THREE.TorusGeometry(1, 0.16, 5, 12)), M.clone().multiply(mac(q[0], q[1], (0.03 + i * 0.008) * relief)).multiply(mac(0, 0, 0, 0, Math.PI / 2, 0)).multiply(mac(0, 0, 0, -kat[i], 0, 0, q[2], q[2], q[2] * 1)))); }
  if (winna) { const r = { pedy: 'zielen', liscie: 'zielen', grona: 'grona' }; const x = -0.29 * h; winorosl({ p: [[x + 0.05 * h, 0], [x - 0.05 * h, 0.2 * h], [x + 0.03 * h, 0.42 * h], [x - 0.04 * h, 0.66 * h], [x + 0.02 * h, 0.93 * h]], skala: 0.135 * h, fala: 0.2, gestosc: 1.25, grona: 0.3, ziarno: 5, jakosc, role: r, z: w, m: mac() }); }
  return wst(z, m, w);
}

/* ---------- balkon ---------- */
/** Kuty balkon: płyta na konsolach, balustrada wybrzuszona, panele z sercem i esownicami. Ściana w z=0, posadzka y=0. */
export function balkon({ szer = 2.6, gl = 0.95, h = 1.05, konsole = 2, brzuch = 0.16, przesel = 0, wzor = 'serce', jakosc = 'high', z = null, m = null } = {}) {
  const w = new Zestaw('balkon'), hw = szer / 2, n = przesel || Math.max(2, Math.round(szer / 0.85)), hi = jakosc === 'high';
  w.dodaj('kamien', klocek(-hw, -0.12, 0, szer, 0.12, gl)); w.dodaj('kamien', gzyms([[0, -0.15], [0.03, -0.15], [0.03, -0.11], [0.06, -0.09], [0.07, -0.06], [0.1, -0.05], [0.1, 0], [0, 0]], [[-hw, 0], [-hw, gl], [hw, gl], [hw, 0]].map(([x, y]) => [x, y]).reverse().map((q) => q).reverse()));
  for (let i = 0; i < konsole; i++) konsola({ szer: 0.24, h: 0.62, gl: gl * 0.86, jakosc, z: w, m: mac(lerp(-hw + 0.3, hw - 0.3, konsole > 1 ? i / (konsole - 1) : 0.5), -0.14, 0) });
  // mapa: u wzdłuż obrysu (bok, przód, bok), v wysokość, wybrzuszenie w dolnej części
  const g0 = gl - 0.07, W = szer - 0.14, bu = (v) => brzuch * Math.pow(Math.sin(klamra(v / h) ** 0.72 * Math.PI), 1.3), tor = (dl, fx) => fx;
  const front = (u, v, q, o) => o.set(u, v, g0 + bu(v) + q), bokP = (u, v, q, o) => o.set(W / 2 + bu(v) + q, v, g0 - u), bokL = (u, v, q, o) => o.set(-W / 2 - bu(v) - q, v, g0 - u);
  const pr = 0.016, sciany = [[front, -W / 2, W / 2, n], [bokP, 0, g0, 1], [bokL, 0, g0, 1]];
  for (const [mp, u0, u1, k] of sciany) {
    const pret = (p, r = pr, rola = 'zelazo') => w.dodaj(rola, rura(p.map((q) => mp(q[0], q[1], 0, V())), r, hi ? 6 : 4));
    for (const [v, r] of [[0.06, 0.018], [h * 0.17, 0.012], [h * 0.86, 0.012]]) pret([[u0, v], [(u0 + u1) / 2, v], [u1, v]], r); w.dodaj('zelazo', przeciagnij([{ p: [[u0 - (mp === front ? 0.03 : 0), h], [u1, h]] }], { szer: 0.065, wys: 0.035, profil: PROFILE.zebro, mapa: (u, v, q, o) => { mp(u, h, (v - h), o); o.y += q; return o; } }));
    const kw = (u1 - u0) / k; for (let i = 0; i <= k; i++) { const u = u0 + i * kw; pret(Array.from({ length: 9 }, (_, j) => [u, j / 8 * h]), 0.021); if (mp === front) { const o = mp(u, h, 0, V()); w.dodaj('zloto', rozeta(2, jakosc), mac(o.x, o.y + 0.03, o.z, -Math.PI / 2, 0, 0, 0.042)); } }
    for (let i = 0; i < k; i++) {
      const uc = u0 + (i + 0.5) * kw, a = kw / 2 - 0.03, v0 = h * 0.17, v1 = h * 0.86, vm = (v0 + v1) / 2, H = v1 - v0;
      const spl = (s, r = 0.0105) => w.dodaj('zelazo', rura(s.p.map((q) => mp(q[0], q[1], 0, V())), (t) => r, hi ? 5 : 3)); const krok = hi ? 44 : 24;
      if (wzor === 'serce') {
        const sh = serce(uc, v0 + H * 0.16, H * 0.6, Math.min(kw * 0.52, H * 0.62), Math.PI / 2, hi ? 40 : 20); w.dodaj('zelazo', rura(sh.p.map((q) => mp(q[0], q[1], 0, V())), 0.0125, hi ? 6 : 4, true));
        for (const l of [1, -1]) { const q = a * 0.72; spl(zwoj([uc + l * q, v1 - H * 0.13], [uc + l * q, v0 + H * 0.14], { rodzaj: 'C', obrA: 1.25, obrB: 1.25, lustro: l < 0, brzuch: 0.1 })); spl(zwoj([uc + l * H * 0.1, v0 + H * 0.62], [uc + l * H * 0.1, v0 + H * 0.36], { rodzaj: 'C', obrA: 1.1, obrB: 0.8, lustro: l < 0, brzuch: 0.1 }), 0.008); }
      } else { for (const l of [1, -1]) { spl(zwoj([uc + l * a * 0.62, v1 - H * 0.16], [uc + l * a * 0.3, v0 + H * 0.2], { rodzaj: 'S', obrA: 1.4, obrB: 1.4, lustro: l > 0 })); } }
      const o = mp(uc, vm, 0.012, V()), e = mp(uc + 0.01, vm, 0.012, V()).sub(o).normalize(), nn = V().crossVectors(e, V(0, 1, 0)); if (mp === bokL) nn.negate(); w.dodaj('zloto', rozeta(0, hi ? 'high' : 'phone'), macOsie(o, e.clone(), V(0, 1, 0), mp === front ? V(0, 0, 1) : mp === bokP ? V(1, 0, 0) : V(-1, 0, 0), 0.062));
      if (hi) for (const u of [uc]) { pret([[u, 0.06], [u, v0]], 0.009); pret([[u, v1], [u, h]], 0.009); for (const l of [-1, 1]) { const c = l * kw / 4; w.dodaj('zelazo', rura(Array.from({ length: 17 }, (_, t) => mp(u + c + Math.cos(t / 16 * T) * h * 0.05, h * 0.93 + Math.sin(t / 16 * T) * h * 0.05, 0, V())), 0.008, 5, false)); w.dodaj('zelazo', rura(Array.from({ length: 17 }, (_, t) => mp(u + c + Math.cos(t / 16 * T) * h * 0.04, h * 0.115 + Math.sin(t / 16 * T) * h * 0.04, 0, V())), 0.008, 5, false)); } }
    }
  }
  return wst(z, m, w);
}

/* ---------- attyka ---------- */
/**
 * Attyka renesansowa. Początek w środku dolnej krawędzi, licem ku +z. szer, wys całość, gl grubość muru.
 * grzebien: 'woluty' | 'serca' | 'muszle'; tresc kartusza środkowego: 'koziol' | 'rozeta' | 'maszkaron' | null
 */
export function attyka({ szer = 12, wys = 4.2, gl = 0.45, przesel = 0, grzebien = 'woluty', tresc = 'koziol', wzor = ['gwiazda', 'serca', 'kolo'], ziarno = 1, jakosc = 'high', plecy = true, z = null, m = null } = {}) {
  const w = new Zestaw('attyka'), hi = jakosc === 'high', n = przesel || Math.max(3, Math.round(szer / (wys * 0.52)) | 1), nn = n % 2 ? n : n + 1, kw = szer / nn, hF = wys * 0.4, hG = wys * 0.085, y1 = hG, y2 = y1 + hF, y3 = y2 + hG * 1.15, hC = wys - y3, hw = szer / 2, s = kw;
  const g1 = profilGzymsu(gl * 0.55, hG).map(([a, b]) => [a, b]), g2 = profilGzymsu(gl * 0.7, hG * 1.15).map(([a, b]) => [a, b + y2]), rz = [[-hw, -gl / 2], [-hw, gl / 2], [hw, gl / 2], [hw, -gl / 2]];
  w.dodaj('stiuk', gzyms(g1, rz)); w.dodaj('stiuk', gzyms(g2, rz)); w.dodaj('mur', klocek(-hw, 0, -gl / 2, szer, y3, gl * 0.8)); // lico muru cofnięte za pilastry
  const lico = gl * 0.3;
  for (let i = 0; i <= nn; i++) { // pilastry z hermą-konsolą
    const x = klamra(-hw + i * kw, -hw + kw * 0.09, hw - kw * 0.09), pw = kw * 0.17; w.dodaj('stiuk', klocek(x - pw / 2, y1, lico - 0.02, pw, hF, gl * 0.2)); w.dodaj('stiuk', klocek(x - pw * 0.62, y1, lico - 0.02, pw * 1.24, hF * 0.08, gl * 0.27)); w.dodaj('stiuk', klocek(x - pw * 0.62, y2 - hF * 0.1, lico - 0.02, pw * 1.24, hF * 0.1, gl * 0.28));
    w.dodaj('stiuk', przeciagnij([{ p: [[x - pw * 0.28, y1 + hF * 0.16], [x + pw * 0.28, y1 + hF * 0.16], [x + pw * 0.28, y2 - hF * 0.18], [x - pw * 0.28, y2 - hF * 0.18]], zamk: true }], { szer: pw * 0.13, wys: pw * 0.08, z0: lico - 0.02 + gl * 0.2 })); w.dodaj('zloto', rozeta(0, jakosc), mac(x, (y1 + y2) / 2, lico - 0.02 + gl * 0.2, 0, 0, 0, pw * 0.24));
  }
  for (let i = 0; i < nn; i++) { // wnęki arkadowe z siecią
    const x = -hw + (i + 0.5) * kw, a = kw * 0.33, sr = i === (nn - 1) / 2; const yb = y1 + hF * 0.1, ys = Math.min(y2 - hF * 0.12 - a, y1 + hF * 0.62), arch = [[x - a, yb], ...lukL(x, ys, a, Math.PI, 0, hi ? 20 : 10).p, [x + a, yb]];
    w.dodaj('stiuk', przeciagnij([{ p: arch }], { szer: kw * 0.075, wys: gl * 0.16, z0: lico }));
    if (sr && tresc) { if (tresc === 'koziol') godlo({ h: (ys + a - yb) * 0.9, jakosc, z: w, m: mac(x, yb + hF * 0.02, lico) }); else if (tresc === 'maszkaron') maszkaron({ r: a * 0.7, jakosc, z: w, m: mac(x, (yb + ys + a) / 2, lico) }); else w.dodaj('zloto', rozeta(0, jakosc), mac(x, (yb + ys + a) / 2, lico, 0, 0, 0, a * 0.6)); } else {
      const mo = a * 1.02, sc = przytnij((() => { const q = siec({ kol: 2, rzad: Math.max(2, Math.ceil((ys + a - yb) / mo)), modul: mo, wzor: [wzor[i % wzor.length], wzor[(i + 1) % wzor.length]], ramka: false, ziarno: ziarno + i }); q.linie.forEach((l) => { l.p = l.p.map(([u, v]) => [x + u, yb + q.h / 2 + v]); }); q.wezly = q.wezly.map((r) => ({ ...r, x: r.x + x, y: r.y + yb + q.h / 2 })); return q; })(), (u, v) => Math.abs(u - x) < a * 0.97 && v > yb && (v < ys || Math.hypot(u - x, v - ys) < a * 0.97)); naloz(w, sc, { szer: mo * 0.085, wys: gl * 0.1, z0: lico, jakosc, rolaRozet: 'zloto' });
    }
  }
  // grzebień: nad każdym przęsłem para esownic i zwieńczenie, na osiach pilastrów sterczyny
  const hc = hC * 0.72;
  for (let i = 0; i <= nn; i++) { const x = klamra(-hw + i * kw, -hw + kw * 0.12, hw - kw * 0.12); sterczyna({ h: hC * (i % 2 ? 0.78 : 0.92), rodzaj: i % 2 ? 'wazon' : 'obelisk', jakosc, z: w, m: mac(x, y3, 0) }); }
  for (let i = 0; i < nn; i++) {
    const x = -hw + (i + 0.5) * kw, sr = i === (nn - 1) / 2, H = hc * (sr ? 1.28 : 1), M = mac(x, y3, 0), gr = gl * 0.34, a = kw * 0.36;
    // tło grzebienia: falisty wykrój
    const p = [[-a, 0], [a, 0]]; const N = hi ? 22 : 10; for (let k = 0; k <= N; k++) { const t = k / N * Math.PI, c = Math.cos(t), q = Math.sin(t); const f = 0.62 + 0.2 * Math.pow(q, 6) - 0.1 * Math.pow(Math.abs(Math.sin(2 * t)), 2); p.push([c * a * (0.98 - 0.52 * Math.pow(q, 1.3)), H * f * Math.pow(q, 0.62) * 1.0]); }
    w.dodaj('mur', plyta(p, gr, { faza: gr * 0.12, z: -gr / 2 }), M);
    for (const st of plecy ? [1, -1] : [1]) for (const l of [1, -1]) {
      const MM = M.clone().multiply(st > 0 ? mac() : mac(0, 0, 0, 0, Math.PI, 0)), o = { jakosc, szer: kw * 0.075, wys: gr * 0.35, z0: gr / 2, gr: gr * 0.96, m: MM };
      esownica(w, [l * a * 0.36, H * 0.6], [l * a * 0.84, H * 0.17], { rodzaj: 'S', obrA: 1.35, obrB: 1.6, lustro: l < 0, ostr: 0.3 }, o);
      if (st > 0 && grzebien !== 'muszle') esownica(w, [l * a * 0.16, H * 0.2], [l * a * 0.16, H * 0.46], { rodzaj: 'C', obrA: 0.9, obrB: 0.9, lustro: l > 0, brzuch: 0.1 }, { ...o, szer: kw * 0.045, gr: 0 });
    }
    const serc = grzebien === 'serca' || (grzebien === 'woluty' && i % 2 !== ((nn - 1) / 2) % 2 && !sr); if (serc) w.dodaj('stiuk', przeciagnij([serce(0, H * 0.62, H * 0.42, H * 0.4)], { szer: kw * 0.06, wys: gr, z0: -gr / 2, profil: PROFILE.zebro }), M).dodaj('zloto', rozeta(0, jakosc), M.clone().multiply(mac(0, H * 0.86, 0, 0, 0, 0, H * 0.085)));
    else w.dodaj('stiuk', muszla(H * 0.24, 9, 0.5, hi), M.clone().multiply(mac(0, H * 0.66, gr * 0.1))).dodaj('stiuk', muszla(H * 0.24, 9, 0.5, hi), M.clone().multiply(mac(0, H * 0.66, -gr * 0.1, 0, Math.PI, 0)));
    w.dodaj('zloto', pam('kulka', () => new THREE.SphereGeometry(1, 12, 8)), M.clone().multiply(mac(0, H * (serc ? 1.06 : 0.93), 0, 0, 0, 0, H * 0.055)));
  }
  return wst(z, m, w);
}

/* ---------- okno i portal ---------- */
/** Opaska okna w świetle szer × wys (początek: środek parapetu), uszaki, listwa sieciowa, naczółek: 'zwoje' | 'trojkat' | 'luk' | 'muszla'. */
export function opaska({ szer = 1.15, wys = 2.1, ram = 0.2, gl = 0.1, naczolek = 'zwoje', siecBok = true, jakosc = 'high', z = null, m = null } = {}) {
  const w = new Zestaw('opaska'), a = szer / 2, r = ram, H = wys, u = r * 0.45;
  const zew = [[-a - r, 0], [-a - r, H - r * 1.1], [-a - r - u, H - r * 1.1], [-a - r - u, H + r], [a + r + u, H + r], [a + r + u, H - r * 1.1], [a + r, H - r * 1.1], [a + r, 0], [a, 0], [a, H], [-a, H], [-a, 0]].reverse(); w.dodaj('kamien', plyta(zew, gl, { faza: gl * 0.12 }));
  w.dodaj('stiuk', przeciagnij([{ p: [[-a - 0.02, 0], [-a - 0.02, H + 0.02], [a + 0.02, H + 0.02], [a + 0.02, 0]] }], { szer: r * 0.34, wys: gl * 0.5, z0: gl }));
  if (siecBok) { const mo = r * 0.62, rz = Math.floor((H - r) / mo); for (const l of [-1, 1]) { const s = siec({ kol: 1, rzad: rz, modul: mo, wzor: ['serca', 'gwiazda', 'kolo'], ramka: false }); naloz(w, s, { szer: mo * 0.1, wys: gl * 0.22, z0: gl, jakosc: jakosc === 'high' ? 'phone' : 'dal', macierz: mac(l * (a + r * 0.62), (H - r) / 2 + 0.03, 0), rolaRozet: 'zloto' }); } }
  w.dodaj('kamien', gzyms([[0, -0.16], [gl * 0.8, -0.16], [gl * 1.1, -0.1], [gl * 1.3, -0.09], [gl * 1.9, -0.05], [gl * 1.9, 0], [0, 0]], [[-a - r * 1.5, 0], [a + r * 1.5, 0]]));
  for (const l of [-1, 1]) konsola({ szer: r * 0.7, h: r * 1.6, gl: gl * 1.5, lisc: false, jakosc: 'phone', z: w, m: mac(l * (a + r * 0.6), -0.15, 0) });
  const yg = H + r, hw = a + r * 1.7; w.dodaj('kamien', gzyms(profilGzymsu(gl * 2.4, r * 0.95).map(([p, q]) => [p, q + yg]), [[-hw, 0], [hw, 0]])); const y = yg + r * 0.95, sz = szer;
  if (naczolek === 'zwoje') { for (const l of [-1, 1]) esownica(w, [l * hw * 0.24, y + sz * 0.3], [l * hw * 0.82, y + sz * 0.1], { rodzaj: 'S', obrA: 1.2, obrB: 1.3, lustro: l < 0 }, { szer: r * 0.62, wys: gl * 0.5, z0: gl * 1.3, gr: gl * 1.3, rola: 'kamien', jakosc }); w.dodaj('stiuk', muszla(sz * 0.2, 9, 0.5), mac(0, y + sz * 0.04, gl * 0.4)); w.dodaj('zloto', rozeta(2, jakosc), mac(0, y + sz * 0.07, gl * 1.2, 0, 0, 0, sz * 0.04)); w.dodaj('kamien', plyta([[-hw * 0.7, y], [hw * 0.7, y], [hw * 0.26, y + sz * 0.26], [0, y + sz * 0.3], [-hw * 0.26, y + sz * 0.26]], gl * 0.5)); }
  else if (naczolek === 'muszla') { w.dodaj('stiuk', muszla(hw * 0.66, 13, 0.34), mac(0, y, gl * 0.2)); w.dodaj('kamien', przeciagnij([lukL(0, y, hw * 0.74, 0, Math.PI, 28)], { szer: r * 0.5, wys: gl * 1.8 })); w.dodaj('zloto', rozeta(0, jakosc), mac(0, y + hw * 0.05, gl * 1.2, 0, 0, 0, hw * 0.13)); }
  else { const t = naczolek === 'trojkat' ? [[-hw, y], [0, y + sz * 0.42], [hw, y]] : lukL(0, y - hw * 0.75, hw * 1.25, Math.PI - Math.asin(0.6), Math.asin(0.6), 24).p; w.dodaj('kamien', plyta([...t].reverse().concat(naczolek === 'trojkat' ? [] : []), gl * 0.6)); w.dodaj('kamien', przeciagnij([{ p: t }], { szer: r * 0.6, wys: gl * 2.1, profil: PROFILE.zebro })); w.dodaj('zloto', rozeta(0, jakosc), mac(0, y + sz * 0.15, gl * 0.6, 0, 0, 0, sz * 0.09)); }
  return wst(z, m, w);
}
/** Portal: światło szer × wys z łukiem, boniowane węgary, sieć w pachwinach, kartusz w zwieńczeniu. */
export function portal({ szer = 1.7, wys = 3.1, tresc = 'koziol', jakosc = 'high', z = null, m = null } = {}) {
  const w = new Zestaw('portal'), a = szer / 2, r = szer * 0.24, ys = wys - a, gl = 0.22, W = a + r * 1.25, top = wys + r * 1.05;
  const ob = [[-W, 0], [W, 0], [W, top], [-W, top]], otw = [[-a, 0.001], ...lukL(0, ys, a, Math.PI, 0, 32).p, [a, 0.001]]; const ks = [[-W, 0], [-a, 0], ...lukL(0, ys, a, Math.PI, 0, 32).p, [a, 0], [W, 0], [W, top], [-W, top]].reverse(); w.dodaj('kamien', plyta(ks, gl, { faza: 0.02 }));
  w.dodaj('stiuk', przeciagnij([{ p: otw }], { szer: r * 0.42, wys: 0.09, z0: gl }), mac(0, 0, 0)); w.dodaj('zloto', przeciagnij([{ p: [[-a - r * 0.42, 0.45], ...lukL(0, ys, a + r * 0.42, Math.PI, 0, 32).p, [a + r * 0.42, 0.45]] }], { szer: r * 0.09, wys: 0.035, z0: gl }));
  for (const l of [-1, 1]) { // węgary: bonie diamentowe na przemian z rozetą
    const x = l * (a + r * 0.82), n = 7, hh = (ys - 0.45) / n; for (let i = 0; i < n; i++) { const y = 0.45 + (i + 0.5) * hh; if (i % 2) w.dodaj('stiuk', rozeta(0, jakosc), mac(x, y, gl, 0, 0, 0, Math.min(r * 0.3, hh * 0.42))); else { const g = new THREE.ConeGeometry(1, 1, 4).toNonIndexed(); g.rotateX(Math.PI / 2); g.rotateZ(T / 8); g.computeVertexNormals(); w.dodaj('stiuk', g, mac(x, y, gl + 0.045, 0, 0, 0, r * 0.42, hh * 0.56, 0.09)); } }
    w.dodaj('kamien', klocek(x - r * 0.52, 0, gl - 0.01, r * 1.04, 0.4, 0.09)); w.dodaj('kamien', gzyms([[0, 0.38], [0.12, 0.38], [0.09, 0.42], [0.03, 0.45], [0, 0.45]], [[x - r * 0.5, gl], [x + r * 0.5, gl]])); w.dodaj('kamien', gzyms([[0, ys - 0.02], [0.05, ys], [0.12, ys + 0.05], [0.12, ys + 0.09], [0, ys + 0.09]], [[x - r * 0.5, gl], [x + r * 0.5, gl]]));
    // pachwina z siecią
    const mo = a * 0.62, q = siec({ kol: 4, rzad: 4, modul: mo, wzor: ['gwiazda', 'kolo'], ramka: false }), cx = l * W * 0.6, cy = top - a * 0.6; q.linie.forEach((k) => { k.p = k.p.map(([u, v]) => [u + cx, v + cy]); }); q.wezly = q.wezly.map((k) => ({ ...k, x: k.x + cx, y: k.y + cy })); naloz(w, przytnij(q, (u, v) => Math.abs(u) < W - 0.05 && v < top - 0.05 && v > ys + 0.12 && Math.hypot(u, v - ys) > a + r * 0.55 && u * l > 0.12), { szer: mo * 0.09, wys: 0.045, z0: gl, jakosc, rolaRozet: 'zloto' });
  }
  konsola({ szer: r * 0.95, h: r * 1.55, gl: 0.3, jakosc, z: w, m: mac(0, top, gl * 0.7) }); // zwornik
  w.dodaj('kamien', gzyms(profilGzymsu(0.4, r * 0.75).map(([p, q]) => [p, q + top]), [[-W - 0.04, 0], [-W - 0.04, gl], [W + 0.04, gl], [W + 0.04, 0]])); const y = top + r * 0.75;
  kartusz({ h: szer * 0.95, tresc, jakosc, z: w, m: mac(0, y + szer * 0.45, 0.12) }); for (const l of [-1, 1]) { sterczyna({ h: szer * 0.62, jakosc, z: w, m: mac(l * (W - 0.12), y, gl * 0.7) }); esownica(w, [l * szer * 0.42, y + szer * 0.3], [l * W * 0.76, y + 0.12], { rodzaj: 'S', obrA: 1, obrB: 1.2, lustro: l < 0 }, { szer: r * 0.4, wys: 0.06, z0: 0.16, gr: 0.14, rola: 'kamien', jakosc }); }
  return wst(z, m, w);
}
