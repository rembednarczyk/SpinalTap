// Lubelska sieć stiukowa: rysunek 2D (linie i węzły) składany z kafli o wspólnych gniazdach na środkach boków i kółkach w narożach.
import * as THREE from 'three';
import { uprosc } from './sdf.js';
import { los, lerp, przeciagnij, PROFILE, mapy, macOsie } from './baza.js';

const T = Math.PI * 2;
export const okrag = (x, y, r, n = 40, ry = r) => ({ p: Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * T) * r, y + Math.sin(i / n * T) * ry]), zamk: true });
export const lukL = (x, y, r, a0, a1, n = 12) => ({ p: Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [x + Math.cos(a) * r, y + Math.sin(a) * r]; }) });
export const wielokat = (x, y, r, n, obr = 0) => ({ p: Array.from({ length: n }, (_, i) => [x + Math.cos(obr + i / n * T) * r, y + Math.sin(obr + i / n * T) * r]), zamk: true });
export const gwiazdaL = (x, y, R, r, n = 8, obr = 0) => ({ p: Array.from({ length: n * 2 }, (_, i) => { const q = i % 2 ? r : R, a = obr + i / (n * 2) * T; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), zamk: true });
/** Serce: czubek w (x,y), rośnie w kierunku kąta obr, wysokość h, szerokość w. */
export function serce(x, y, h, w = h * 0.95, obr = Math.PI / 2, n = 44) {
  const p = []; for (let i = 0; i < n; i++) { const t = Math.PI + i / n * T; const sx = Math.pow(Math.sin(t), 3) * 0.5, sy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 17) / 28.9; const u = sy * h, v = sx * w; p.push([x + Math.cos(obr) * u - Math.sin(obr) * v, y + Math.sin(obr) * u + Math.cos(obr) * v]); }
  return { p, zamk: true };
}
export const SERCE_WCIECIE = 22 / 28.9; // wysokość wcięcia serca jako ułamek h
export const czterolisc = (x, y, r, obr = 0, n = 48) => ({ p: Array.from({ length: n }, (_, i) => { const a = i / n * T, q = r * (0.62 + 0.38 * Math.abs(Math.cos(2 * a))); return [x + Math.cos(a + obr) * q, y + Math.sin(a + obr) * q]; }), zamk: true });
const odc = (x0, y0, x1, y1, w = 1) => ({ p: [[x0, y0], [x1, y1]], w });
const KG = 0.27; // promień kółka narożnego w module [-1,1]
const cztery = (f) => [0, 1, 2, 3].flatMap((i) => f(i * T / 4));
const os4 = (a, b) => cztery((k) => [odc(Math.cos(k) * a, Math.sin(k) * a, Math.cos(k) * b, Math.sin(k) * b)]);
const prz4 = (a) => cztery((k) => { const q = k + T / 8; return [odc(Math.cos(q) * a, Math.sin(q) * a, Math.cos(q) * (Math.SQRT2 - KG - 0.05), Math.sin(q) * (Math.SQRT2 - KG - 0.05), 0.8)]; });
const lek = (o, w = 0.72, h = 0.8) => ({ ...o, w, h });

/** Kafle na [-1,1]²; linie i węzły [x, y, promień, rodzaj]. */
export const KAFLE = {
  gwiazda: () => ({ l: [gwiazdaL(0, 0, 0.88, 0.53, 8), lek(okrag(0, 0, 0.34, 32)), ...os4(0.88, 1), ...prz4(0.88)], w: [[0, 0, 0.21, 0]] }),
  serca: () => ({ l: [...cztery((k) => [serce(Math.cos(k) * 0.2, Math.sin(k) * 0.2, 0.7, 0.74, k)]), lek(okrag(0, 0, 0.2, 24)), ...os4(0.2 + 0.7 * SERCE_WCIECIE, 1), ...cztery((k) => { const q = k + T / 8; return [odc(Math.cos(q) * 0.2, Math.sin(q) * 0.2, Math.cos(q) * (Math.SQRT2 - KG - 0.05), Math.sin(q) * (Math.SQRT2 - KG - 0.05), 0.72)]; })], w: [[0, 0, 0.15, 1], ...cztery((k) => { const q = k + T / 8; return [[Math.cos(q) * 0.8, Math.sin(q) * 0.8, 0.09, 2]]; })] }),
  kolo: () => ({ l: [okrag(0, 0, 0.84, 56), lek(wielokat(0, 0, 0.84, 4)), lek(okrag(0, 0, 0.3, 28)), ...cztery((k) => [lek(odc(Math.cos(k) * 0.3, Math.sin(k) * 0.3, Math.cos(k) * 0.84, Math.sin(k) * 0.84), 0.6)]), ...os4(0.84, 1), ...prz4(0.84)], w: [[0, 0, 0.19, 0], ...cztery((k) => [[Math.cos(k) * 0.84, Math.sin(k) * 0.84, 0.085, 2]])] }),
  kwadrat: () => ({ l: [{ p: [[-0.68, -0.68], [0.68, -0.68], [0.68, 0.68], [-0.68, 0.68]], zamk: true }, lek(czterolisc(0, 0, 0.6)), ...os4(0.6, 1), ...prz4(0.68 * Math.SQRT2)], w: [[0, 0, 0.24, 1]] }),
  owal: () => ({ l: [okrag(0, 0, 0.42, 48, 0.88), okrag(0, 0, 0.88, 48, 0.42), ...os4(0.88, 1), ...cztery((k) => { const q = k + T / 8; return [odc(Math.cos(q) * 0.56, Math.sin(q) * 0.56, Math.cos(q) * (Math.SQRT2 - KG - 0.05), Math.sin(q) * (Math.SQRT2 - KG - 0.05), 0.8)]; })], w: [[0, 0, 0.2, 0], ...cztery((k) => { const q = k + T / 8; return [[Math.cos(q) * 0.55, Math.sin(q) * 0.55, 0.1, 2]]; })] }),
  romb: () => ({ l: [wielokat(0, 0, 0.9, 4), lek({ p: [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45]], zamk: true }), lek(okrag(0, 0, 0.32, 28)), ...os4(0.9, 1), ...prz4(0.45 * Math.SQRT2)], w: [[0, 0, 0.2, 1], ...cztery((k) => { const q = k + T / 8; return [[Math.cos(q) * 0.64, Math.sin(q) * 0.64, 0.09, 2]]; })] }),
};
export const WZORY = Object.keys(KAFLE);

/**
 * Sieć prostokątna o środku w (0,0).
 * opcje: kol, rzad, modul (bok kafla, m), wzor: nazwa | tablica (kolejno po przekątnej) | 'losowy', symetria, ramka, ziarno, prop (proporcja y).
 * Zwraca { linie, wezly:[{x,y,r,typ}], w, h, modul }.
 */
export function siec({ kol = 4, rzad = 2, modul = 1, wzor = 'losowy', symetria = true, ramka = true, ziarno = 1, prop = 1 } = {}) {
  const L = [], R = [], rnd = los(ziarno), m = modul / 2, my = m * prop, w = kol * modul, h = rzad * modul * prop, pl = [];
  const skal = (l, cx, cy) => ({ ...l, p: l.p.map(([x, y]) => [cx + x * m, cy + y * my]) });
  for (let j = 0; j < rzad; j++) { pl[j] = []; for (let i = 0; i < kol; i++) { const lus = symetria && i >= Math.ceil(kol / 2); pl[j][i] = lus ? pl[j][kol - 1 - i] : wzor === 'losowy' ? (() => { let k, t = 0; do { k = rnd.z(WZORY); } while (t++ < 8 && (k === pl[j][i - 1] || k === pl[j - 1]?.[i])); return k; })() : Array.isArray(wzor) ? wzor[(i + j) % wzor.length] : wzor; } }
  for (let j = 0; j < rzad; j++) for (let i = 0; i < kol; i++) {
    const cx = -w / 2 + (i + 0.5) * modul, cy = -h / 2 + (j + 0.5) * modul * prop, k = KAFLE[pl[j][i]]();
    for (const l of k.l) L.push(skal(l, cx, cy)); for (const [x, y, r, t] of k.w) R.push({ x: cx + x * m, y: cy + y * my, r: r * m, typ: t });
    // gniazda: guzki na środkach boków
    if (i) R.push({ x: cx - m, y: cy, r: 0.085 * m, typ: 2 }); if (j) R.push({ x: cx, y: cy - my, r: 0.085 * m, typ: 2 });
  }
  for (let j = 0; j <= rzad; j++) for (let i = 0; i <= kol; i++) {
    const cx = -w / 2 + i * modul, cy = -h / 2 + j * modul * prop, x0 = i === 0, x1 = i === kol, y0 = j === 0, y1 = j === rzad, r = KG;
    if (!(x0 || x1 || y0 || y1)) { L.push(skal(okrag(0, 0, r, 28), cx, cy)); R.push({ x: cx, y: cy, r: 0.17 * m, typ: (i + j) % 2 }); }
    else { let a = 0, b = T; if (x0) { a = -T / 4; b = T / 4; } if (x1) { a = T / 4; b = T * 0.75; } if (y0) { a = x0 ? 0 : x1 ? T / 4 : 0; b = x0 ? T / 4 : x1 ? T / 2 : T / 2; } if (y1) { a = x0 ? -T / 4 : x1 ? T / 2 : T / 2; b = x0 ? 0 : x1 ? T * 0.75 : T; } L.push(skal(lukL(0, 0, r, a, b, 14), cx, cy)); }
  }
  if (ramka) L.push({ p: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], zamk: true, w: 1.25, h: 1.1 });
  return { linie: L, wezly: R, w, h, modul, plan: pl };
}

/** Kafel powtarzalny bez ramki (do tekstur): 2 x 2 moduły, brzegi pasują do siebie. */
export function siecKafel({ wzor = ['gwiazda', 'serca', 'kolo', 'owal'], modul = 0.5, kol = 2, rzad = 2, ziarno = 1 } = {}) {
  const s = siec({ kol, rzad, modul, wzor, symetria: false, ramka: false, ziarno });
  const dodaj = []; for (const r of s.wezly) dodaj.push(r);
  // kółka na brzegach pełne, żeby zawinięcie tekstury było ciągłe
  s.linie = s.linie.filter((l) => !(l.p.length === 15)); const m = modul / 2;
  for (let j = 0; j < rzad; j++) for (let i = 0; i < kol; i++) { const x = -s.w / 2 + i * modul, y = -s.h / 2 + j * modul; if (i === 0 || j === 0) { s.linie.push(okrag(x, y, KG * m, 28)); dodaj.push({ x, y, r: 0.17 * m, typ: (i + j) % 2 }); } if (i === 0) dodaj.push({ x: -s.w / 2, y: y + m, r: 0.085 * m, typ: 2 }); if (j === 0) dodaj.push({ x: x + m, y: -s.h / 2, r: 0.085 * m, typ: 2 }); }
  s.wezly = dodaj; s.kafel = true; return s;
}

/** Sieć promienista (rozeta, plafon, obręcz widziana z dołu): r zewnętrzne, ramion parzyste. */
export function siecPromienista({ r = 1, ramion = 12, r0 = 0.18, serca = true, gwiazda = r0 < 0.3 } = {}) {
  const L = [okrag(0, 0, r, ramion * 8), lek(okrag(0, 0, r * 0.93, ramion * 8), 0.6), okrag(0, 0, r * r0, 36), ...(gwiazda ? [gwiazdaL(0, 0, r * 0.56, r * 0.33, ramion / 2)] : [])], R = [{ x: 0, y: 0, r: r * r0 * 0.75, typ: 0 }];
  for (let i = 0; i < ramion; i++) {
    const a = i / ramion * T, c = Math.cos(a), s = Math.sin(a), hb = 0.36 * r, wp = 2 * Math.sin(Math.PI / ramion) * r * 0.86;
    if (serca) L.push(serce(c * r * 0.56, s * r * 0.56, hb * 0.98, Math.min(wp * 0.96, hb * 1.1), a, 40)); else L.push(okrag(c * r * 0.75, s * r * 0.75, Math.min(wp * 0.45, r * 0.17), 28));
    if (r0 < 0.56) L.push(lek(odc(c * r * r0, s * r * r0, c * r * (gwiazda && i % 2 ? 0.33 : 0.56), s * r * (gwiazda && i % 2 ? 0.33 : 0.56)), 0.7));
    if (gwiazda && i % 2) L.push(lek(odc(c * r * 0.33, s * r * 0.33, c * r * 0.56, s * r * 0.56), 0.7));
    const b = a + T / ramion / 2; L.push(lek(odc(Math.cos(b) * r * 0.62, Math.sin(b) * r * 0.62, Math.cos(b) * r * 0.93, Math.sin(b) * r * 0.93), 0.6));
    R.push({ x: c * r * 0.56, y: s * r * 0.56, r: r * 0.035, typ: 1 }, { x: c * r * 0.78, y: s * r * 0.78, r: Math.min(r * 0.06, wp * 0.17), typ: 0 }, { x: Math.cos(b) * r * 0.62, y: Math.sin(b) * r * 0.62, r: r * 0.022, typ: 2 });
  }
  return { linie: L, wezly: R, w: 2 * r, h: 2 * r, modul: r };
}

/** Przycina sieć do obszaru w(x,y) => bool (podłucza, tympanony, pachwiny); promień węzła musi mieścić się w obszarze. */
export function przytnij(s, wewnatrz, margines = 0) {
  const L = [];
  for (const l of s.linie) {
    const p = l.zamk ? [...l.p, l.p[0]] : l.p; let c = []; const g = []; let ciete = false;
    for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (s.modul * 0.04))); for (let k = 0; k < n; k++) g.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), k === 0]); } g.push([...p.at(-1), true]);
    let pw = null;
    for (const q of g) { const w = wewnatrz(q[0], q[1]); if (w) { if (!pw && c.length === 0 && pw !== null) { /* wejście */ } if (q[2] || !c.length) c.push([q[0], q[1]]); c.ost = q; } else { ciete = true; if (c.length) { if (c.ost && (c.ost[0] !== c.at(-1)[0] || c.ost[1] !== c.at(-1)[1])) c.push([c.ost[0], c.ost[1]]); if (c.length > 1) L.push({ ...l, p: c, zamk: false }); c = []; } } pw = w; }
    if (!ciete) { L.push(l); continue; }
    if (c.length) { if (c.ost && (c.ost[0] !== c.at(-1)[0] || c.ost[1] !== c.at(-1)[1])) c.push([c.ost[0], c.ost[1]]); if (c.length > 1) L.push({ ...l, p: c, zamk: false }); }
  }
  const W = s.wezly.filter((r) => [0, 1, 2, 3].every((k) => wewnatrz(r.x + Math.cos(k * T / 4) * r.r * 0.8, r.y + Math.sin(k * T / 4) * r.r * 0.8)));
  const dl = (p) => p.reduce((q, r, i) => (i ? q + Math.hypot(r[0] - p[i - 1][0], r[1] - p[i - 1][1]) : 0), 0); return { ...s, linie: L.filter((l) => l.zamk || dl(l.p) > s.modul * 0.11), wezly: W };
}

/** Rzadsze łamane (tol w metrach): do megabudowli i na daleko. */
export function uproscSiec(s, tol = s.modul * 0.012, bezDrobnych = false) {
  const L = s.linie.map((l) => { if (l.p.length < 5) return l; const p = l.zamk ? uprosc([...l.p, l.p[0]], tol).slice(0, -1) : uprosc(l.p, tol); const dosc = p.length > (l.zamk ? 5 : 1) || l.p.length <= 8; return { ...l, p: dosc ? p : l.p.filter((_, i) => i % Math.ceil(l.p.length / 8) === 0) }; });
  return { ...s, linie: L, wezly: bezDrobnych ? s.wezly.filter((w) => w.typ !== 2) : s.wezly };
}
/** Przesuwa sieć w płaszczyźnie. */
export const przesun = (s, dx, dy) => ({ ...s, linie: s.linie.map((l) => ({ ...l, p: l.p.map(([x, y]) => [x + dx, y + dy]) })), wezly: s.wezly.map((w) => ({ ...w, x: w.x + dx, y: w.y + dy })) });

const _roz = new Map();
/** Rozeta o promieniu 1, wysokość 0..~0.5, leży na xy ku +z. typ 0: ośmiopłatkowa podwójna, 1: pięciopłatkowa z guzem, 2: guzek. */
export function rozeta(typ = 0, jakosc = 'high') {
  const klucz = typ + jakosc; if (_roz.has(klucz)) return _roz.get(klucz);
  const hi = jakosc === 'high', n = typ === 2 ? (hi ? 12 : 6) : (hi ? (typ ? 40 : 48) : jakosc === 'dal' ? 8 : 16), pier = typ === 2 ? [0, 0.5, 0.85, 1] : hi ? [0, 0.12, 0.24, 0.3, 0.42, 0.55, 0.62, 0.72, 0.86, 0.96, 1] : jakosc === 'dal' ? [0, 0.62, 1] : [0, 0.3, 0.7, 1];
  const pl = typ === 1 ? 5 : 8;
  const f = (r, a) => {
    if (typ === 2) return [r, 0.62 * Math.sqrt(Math.max(0, 1 - r * r))];
    const c = Math.abs(Math.cos(a * pl / 2)), d = Math.abs(Math.sin(a * pl / 2)), brz = 0.7 + 0.3 * Math.sqrt(c), brw = 0.86 + 0.14 * Math.sqrt(typ ? c : d);
    if (r <= 0.241) return [r, 0.3 * Math.sqrt(Math.max(0, 1 - Math.pow(r / 0.27, 2))) + 0.24];
    if (r < 0.6) { const t = (r - 0.24) / 0.36; return [r * lerp(1, brw, t), 0.2 + (0.05 + 0.13 * Math.sqrt(typ ? c : d)) * Math.sin(Math.min(1, t * 0.8 + 0.2) * Math.PI) * 1.5 * (1 - 0.35 * Math.pow(typ ? c : d, 6))]; }
    const t = (r - 0.6) / 0.4; return [r * lerp(brw, brz, t), r >= 1 ? 0 : (0.09 + 0.17 * Math.sqrt(c) * (1 - 0.4 * Math.pow(c, 8))) * Math.sqrt(1 - t * t * 0.95) + 0.05 * t * c];
  };
  const P = [], I = [];
  pier.forEach((r, j) => { for (let i = 0; i < (j ? n : 1); i++) { const a = i / n * T, [q, h] = f(r, a); P.push(Math.cos(a) * q, Math.sin(a) * q, h); } });
  const id = (j, i) => (j ? 1 + (j - 1) * n + (i % n) : 0);
  for (let i = 0; i < n; i++) I.push(0, id(1, i), id(1, i + 1)); for (let j = 1; j < pier.length - 1; j++) for (let i = 0; i < n; i++) I.push(id(j, i), id(j + 1, i), id(j, i + 1), id(j, i + 1), id(j + 1, i), id(j + 1, i + 1));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const uv = []; for (let i = 0; i < P.length; i += 3) uv.push(P[i] * 0.5 + 0.5, P[i + 1] * 0.5 + 0.5); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  _roz.set(klucz, g); return g;
}

/** Macierz stycznej do powierzchni w (u,v): X=du, Y=dv, Z=normalna. */
export function ramkaMapy(mapa, u, v, h = 0, s = 1, e = 1e-2) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), p = new THREE.Vector3();
  mapa(u, v, h, p); mapa(u + e, v, h, a); mapa(u - e, v, h, b); mapa(u, v + e, h, c); mapa(u, v - e, h, d);
  a.sub(b).normalize(); c.sub(d); const n = new THREE.Vector3().crossVectors(a, c).normalize(), y = new THREE.Vector3().crossVectors(n, a);
  return macOsie(p, a, y, n, s);
}

/**
 * Nakłada sieć na powierzchnię: listwy, rozety i perełki trafiają do zestawu.
 * opcje: mapa, szer, wys, profil, krok, macierz, rola, rolaRozet, rozety, perelki, jakosc, z0
 */
export function naloz(zestaw, s, { mapa = mapy.plaska(), szer = s.modul * 0.085, wys = szer * 0.55, profil = null, krok = 0, macierz = null, rola = 'stiuk', rolaRozet = 'stiuk', rozety = true, perelki = false, jakosc = 'high', z0 = 0 } = {}) {
  profil ||= jakosc === 'high' ? PROFILE.zebro : jakosc === 'dal' ? PROFILE.daszek : PROFILE.prosta; s = uproscSiec(s, s.modul * ({ high: 0.0022, dal: 0.03 }[jakosc] ?? 0.009), jakosc === 'dal'); // punkty tylko tam, gdzie je widać
  zestaw.dodaj(rola, przeciagnij(s.linie, { szer, wys, profil, mapa, krok, z0 }), macierz);
  const wm = (m) => (macierz ? macierz.clone().multiply(m) : m);
  if (rozety) for (const r of s.wezly) zestaw.dodaj(rolaRozet, rozeta(r.typ, jakosc), wm(ramkaMapy(mapa, r.x, r.y, z0 + wys * (r.typ === 2 ? 0.5 : 0.35), r.r)));
  if (perelki) { const kul = new THREE.IcosahedronGeometry(1, 0); for (const l of s.linie) { const p = l.zamk ? [...l.p, l.p[0]] : l.p; let res = 0; const kr = szer * 0.42; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = res; for (; t < d; t += kr) { const u = lerp(a[0], b[0], t / d), v = lerp(a[1], b[1], t / d); zestaw.dodaj(rola, kul, wm(ramkaMapy(mapa, u, v, z0 + wys * 0.55, szer * 0.15))); } res = t - d; } } }
  return zestaw;
}
