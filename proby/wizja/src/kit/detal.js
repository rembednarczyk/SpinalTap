// Detal elewacji kitu PLAC: okna, opaski, naczółki, konsole, balkony, gzymsy, attyki. Wszystko w układzie Ramy (u, v, w).
import { sciezkaOtworu, TAU, losuj } from './geo.js';

/** 1 = pełny detal, 0 = uproszczony (elewacje daleko od kadrów). Ustawia plac.js przed każdą elewacją. */
let SZ = 1; export const ustawSzczegol = (n) => { SZ = n; }; export const szczegol = () => SZ;
const prosty = (p) => { if (SZ || p.length < 7) return p; const m = p.reduce((a, q) => (q[1] > a[1] ? q : a)); return [p[0], [p[0][0], p[1][1]], [m[0], m[1]], [p.at(-1)[0], m[1]], p.at(-1)]; };

// Profile [[bok, w]...]: bok w górę dla gzymsu biegnącego w prawo, na zewnątrz od otworu dla opaski (ścieżka biegnie zgodnie z zegarem).
const luk = (a, b, r, n, fi0, fi1) => Array.from({ length: n + 1 }, (_, i) => { const f = fi0 + (fi1 - fi0) * i / n; return [a + Math.sin(f) * r, b + Math.cos(f) * r]; });
export const PROFIL = {
  opaska: [[0, 0], [0, 0.05], [0.035, 0.05], [0.045, 0.035], [0.12, 0.035], [0.13, 0.06], [0.155, 0.075], [0.18, 0.06], [0.185, 0]],
  opaskaGruba: [[0, 0], [0, 0.09], [0.03, 0.1], [0.06, 0.09], [0.07, 0.055], [0.17, 0.055], [0.18, 0.09], [0.21, 0.115], [0.25, 0.12], [0.27, 0.1], [0.27, 0]],
  pasek: [[0, 0], [0, 0.04], [0.02, 0.055], [0.06, 0.055], [0.08, 0.04], [0.08, 0]],
  gzymsik: [[0, 0], [0.02, 0.04], [0.05, 0.05], [0.07, 0.1], [0.1, 0.15], [0.12, 0.19], [0.17, 0.2], [0.18, 0.225], [0.21, 0.235], [0.24, 0]],
  kordon: [[-0.02, 0], [0, 0.05], [0.06, 0.06], [0.08, 0.1], [0.12, 0.15], [0.17, 0.17], [0.19, 0.2], [0.27, 0.21], [0.28, 0.24], [0.32, 0.25], [0.37, 0]],
  parapet: [[-0.1, 0], [-0.09, 0.06], [-0.05, 0.09], [-0.03, 0.14], [0.03, 0.15], [0.05, 0.13], [0.07, 0]],
};
const profilKoronujacy = (s) => [[0, 0], [0, 0.05], [0.05, 0.06], [0.07, 0.1], [0.12, 0.13], [0.14, 0.16], [0.36, 0.16], [0.37, 0.52], [0.46, 0.53], [0.48, 0.57], ...luk(0.5, 0.66, 0.1, 4, -0.2, 1.4).map(([a, b]) => [a + 0.02, b - 0.0]), [0.66, 0.78], [0.7, 0.78], [0.72, 0]].map(([a, b]) => [a * s, b * s]);

const obrys = (u, v, r, n = 10) => Array.from({ length: n }, (_, i) => [u + Math.cos(i / n * TAU) * r, v + Math.sin(i / n * TAU) * r]);

/** Gzyms wieńczący z kroksztynami i ząbkami; v = dół gzymsu; zwraca wysokość. */
export function gzymsWienczacy(B, R, u0, u1, v, { skala = 1, ukos = [0, 0], modul = 0.62, rola = 'gzyms' } = {}) {
  const s = skala; R.listwa(B, rola, [[u0, v], [u1, v]], profilKoronujacy(s), { ukos });
  const n = Math.max(2, Math.round((u1 - u0) / (modul * s))), k = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const c = u0 + k * (i + 0.5), g = 0.09 * s;
    R.wycinanka(B, rola, [[0.15 * s, v + 0.36 * s], [0.47 * s, v + 0.36 * s], [0.49 * s, v + 0.3 * s], [0.44 * s, v + 0.24 * s], [0.34 * s, v + 0.25 * s], [0.24 * s, v + 0.19 * s], [0.15 * s, v + 0.17 * s]], c - g, c + g);
  }
  if (!SZ) return 0.72 * s; const z = Math.round((u1 - u0) / (0.13 * s)), q = (u1 - u0) / z;
  for (let i = 0; i < z; i++) R.klocek(B, rola, u0 + q * (i + 0.18), u0 + q * (i + 0.72), v + 0.055 * s, v + 0.125 * s, 0.05 * s, 0.125 * s, { gora: false });
  return 0.72 * s;
}

/** Konsola (esownica) pod balkon albo gzyms: v = góra, L = wysięg, h = wysokość. */
export function konsola(B, R, u, v, szer, L, h, rola = 'kamien') {
  const p = [[0, v], [L, v], [L, v - 0.08 * h]], n = SZ ? 12 : 4;
  for (let i = 0; i <= n; i++) { const t = i / n, w = L * (0.97 - 0.62 * t - 0.16 * Math.sin(t * TAU)); p.push([w, v - h * (0.1 + 0.8 * t)]); }
  p.push([L * 0.16, v - h * 0.97], [0, v - h]);
  R.wycinanka(B, rola, p, u - szer / 2, u + szer / 2);
  if (SZ) for (const [w, y, r] of [[L * 0.86, v - h * 0.24, h * 0.17], [L * 0.26, v - h * 0.86, h * 0.12]]) {
    const o = Array.from({ length: 14 }, (_, i) => [w + Math.cos(i / 14 * TAU) * r, y + Math.sin(i / 14 * TAU) * r]);
    R.wycinanka(B, rola, o, u - szer / 2 - 0.025, u + szer / 2 + 0.025);
    R.wycinanka(B, rola, o.map(([a, b]) => [w + (a - w) * 0.45, y + (b - y) * 0.45]), u - szer / 2 - 0.045, u + szer / 2 + 0.045);
  }
  R.klocek(B, rola, u - szer / 2 - 0.03, u + szer / 2 + 0.03, v - 0.06, v, 0, L + 0.03);
}

/** Stolarka i szyby w otworze. Szyby mają uv 0..1 po całym oknie i lekko różne normalne skrzydeł. */
export function stolarka(B, R, o, { gl = 0.2, r = 0.075, slemie = 0.7, slupki = 1, szprosy = false, los = Math.random, rola = 'stolarka' } = {}) {
  const { u0, u1, v0, v1, typ } = o, sc = sciezkaOtworu(u0, u1, v0, v1, typ);
  // rama biegnie po obwodzie do środka otworu: ścieżka zgodna z zegarem, środek po prawej, więc bok ujemny
  R.listwa(B, rola, sc, [[0, 0], [0, 0.07], [-r * 0.6, 0.07], [-r, 0.045], [-r, 0]], { zamknieta: true, w0: -gl - 0.05 });
  const W = u1 - u0, H = v1 - v0, vs = v0 + H * slemie, uu = Array.from({ length: slupki }, (_, i) => u0 + W * (i + 1) / (slupki + 1)), h = 0.035;
  const gora = (u) => { if (typ === 'prosty') return v1 - r * 0.5; for (let i = 1; i < sc.length - 2; i++) if (u >= sc[i][0] && u <= sc[i + 1][0]) return sc[i][1] + (sc[i + 1][1] - sc[i][1]) * (u - sc[i][0]) / (sc[i + 1][0] - sc[i][0] || 1) - r * 0.4; return v1; };
  for (const u of uu) R.klocek(B, rola, u - h, u + h, v0 + r, gora(u), -gl - 0.05, -gl + 0.035, { dol: false, gora: false });
  if (slemie < 1) R.klocek(B, rola, u0 + r * 0.5, u1 - r * 0.5, vs - h, vs + h, -gl - 0.05, -gl + 0.045, { lewo: false, prawo: false });
  if (szprosy && SZ) { const e = [u0, ...uu, u1]; for (let i = 0; i + 1 < e.length; i++) for (const t of [0.34, 0.67]) R.klocek(B, rola, e[i], e[i + 1], v0 + (vs - v0) * t - 0.014, v0 + (vs - v0) * t + 0.014, -gl - 0.05, -gl + 0.01, { lewo: false, prawo: false }); }
  const w = -gl - 0.03, uvk = (u, v) => [(u - u0) / W, (v - v0) / H], e = [u0, ...uu, u1];
  for (let i = 0; i + 1 < e.length; i++) {
    const n = [(los() - 0.5) * 0.05, (los() - 0.5) * 0.03, 1], vt = slemie < 1 ? vs : gora((e[i] + e[i + 1]) / 2);
    const P = [[e[i], v0], [e[i + 1], v0], [e[i + 1], vt], [e[i], vt]];
    if (slemie < 1 || typ === 'prosty') R.quad(B, 'szyba', P.map(([u, v]) => [u, v, w]), n, P.map(([u, v]) => uvk(u, v)));
  }
  if (slemie < 1 || typ !== 'prosty') {
    const dol = slemie < 1 ? vs : v0, k = sc.map(([u, v]) => [u, Math.max(v, dol)]).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
    const b = B.rola('szyba'), od = b.n; R.plyta(B, 'szyba', k, [], w);
    for (let i = od; i < b.n; i++) { const [a, c] = uvk(b.uv[i * 2], b.uv[i * 2 + 1]); b.uv[i * 2] = a; b.uv[i * 2 + 1] = c; }
  }
}

/** Opaska dookoła otworu (bez dołu), po stronie zewnętrznej. */
export function opaska(B, R, o, profil = PROFIL.opaska, rola = 'opaska') {
  const s = sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, o.typ, SZ ? 12 : 8); // lewy dół → prawy dół: na zewnątrz jest lewa strona
  R.listwa(B, rola, s, prosty(profil));
}

/** Naczółek nad oknem: 'gzymsik' | 'trojkat' | 'odcinek' | 'przerwany' | 'brak'. v = dół gzymsiku. Zwraca pole tympanonu. */
export function naczolek(B, R, c, szer, v, typ, { rola = 'opaska', konsole = true, s = 1 } = {}) {
  if (typ === 'brak') return null;
  const a = c - szer / 2, b = c + szer / 2, pr = prosty(PROFIL.gzymsik).map(([x, y]) => [x * s, y * s]);
  R.klocek(B, rola, a + 0.08, b - 0.08, v - 0.26 * s, v, 0, 0.05);
  if (konsole) for (const u of [a + 0.12, b - 0.12]) konsola(B, R, u, v, 0.12, 0.15 * s, 0.36 * s, rola);
  R.listwa(B, rola, [[a, v], [b, v]], pr);
  const h = 0.24 * s, sk = prosty(PROFIL.gzymsik).map(([x, y]) => [x * 0.8 * s, y * s]);
  if (typ === 'gzymsik') return null;
  if (typ === 'trojkat') {
    const g = szer * 0.24; R.listwa(B, rola, [[a - 0.02, v + h * 0.75], [c, v + h * 0.75 + g], [b + 0.02, v + h * 0.75]], sk, { konce: true });
    R.plyta(B, 'pole', [[a, v + h * 0.75], [b, v + h * 0.75], [c, v + h * 0.75 + g]], [], 0.045);
    return { u: c, v: v + h + g * 0.36, w: 0.05, szer: szer * 0.42, wys: g * 0.6 };
  }
  if (typ === 'odcinek') {
    const g = szer * 0.2, r = (szer * szer / 4 + g * g) / (2 * g), k = Math.asin(szer / 2 / r), l = Array.from({ length: 13 }, (_, i) => { const f = -k + 2 * k * i / 12; return [c + Math.sin(f) * r, v + h * 0.75 + g - r + Math.cos(f) * r]; });
    R.listwa(B, rola, l, sk, { konce: true }); R.plyta(B, 'pole', l, [], 0.045);
    return { u: c, v: v + h + g * 0.36, w: 0.05, szer: szer * 0.5, wys: g * 0.65 };
  }
  // przerwany: dwie esownice i miejsce na kartusz
  for (const z of [-1, 1]) { const l = Array.from({ length: 10 }, (_, i) => { const t = i / 9; return [c + z * (szer / 2 - t * szer * 0.32), v + h * 0.7 + szer * 0.24 * Math.sin(t * Math.PI / 2)]; }); R.listwa(B, rola, z > 0 ? l.slice().reverse() : l, sk, { konce: true }); }
  R.plyta(B, 'pole', [[a + 0.1, v + h * 0.7], [b - 0.1, v + h * 0.7], [b - szer * 0.32, v + h + szer * 0.2], [a + szer * 0.32, v + h + szer * 0.2]], [], 0.03);
  return { u: c, v: v + h + szer * 0.2, w: 0.09, szer: szer * 0.3, wys: szer * 0.36 };
}

/** Zwornik: klin z główką. */
export function zwornik(B, R, c, v, h = 0.42, rola = 'opaska') {
  R.relief(B, rola, [[c - 0.09, v - 0.06], [c + 0.09, v - 0.06], [c + 0.14, v + h], [c - 0.14, v + h]], 0, 0.13);
  R.klocek(B, rola, c - 0.17, c + 0.17, v + h - 0.06, v + h, 0, 0.17);
}

export function podokiennik(B, R, u0, u1, v, rola = 'kamien') { R.listwa(B, rola, [[u0 - 0.2, v], [u1 + 0.2, v]], PROFIL.parapet); R.klocek(B, rola, u0, u1, v - 0.05, v + 0.03, -0.24, 0.02, { dol: false }); }

/** Płycina podokienna albo ścienna. */
export function plycina(B, R, u0, u1, v0, v1, rola = 'opaska') { R.listwa(B, rola, [[u0, v0], [u0, v1], [u1, v1], [u1, v0]], [[0, 0], [0, 0.03], [-0.03, 0.045], [-0.06, 0.03], [-0.06, 0]], { zamknieta: true }); }

/** Okno kompletne: ościeże, stolarka, parapet, opaska, naczółek. Zwraca kotwice. */
export function okno(B, R, o, st = {}) {
  const { gl = 0.2, naczol = 'brak', opas = PROFIL.opaska, klucz = false, plyc = 0, sandrik = 0.1 } = st, kot = [];
  R.oscieze(B, 'oscieze', sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, o.typ), 0, -gl);
  stolarka(B, R, o, st);
  podokiennik(B, R, o.u0, o.u1, o.v0);
  const c = (o.u0 + o.u1) / 2, sz = o.u1 - o.u0;
  if (opas) opaska(B, R, o, opas);
  const gr = opas ? opas[opas.length - 1][0] : 0;
  if (klucz) { zwornik(B, R, c, o.v1); kot.push({ typ: 'klucz', u: c, v: o.v1 + 0.2, w: 0.15, szer: 0.34, wys: 0.5 }); }
  const t = naczolek(B, R, c, sz + gr * 2 + 0.34, o.v1 + gr + sandrik + 0.24, naczol); if (t) kot.push({ typ: 'tympanon', ...t });
  if (plyc > 0.3) { plycina(B, R, o.u0, o.u1, o.v0 - plyc, o.v0 - 0.2); kot.push({ typ: 'podokno', u: c, v: o.v0 - (plyc + 0.2) / 2, w: 0.01, szer: sz - 0.14, wys: plyc - 0.34 }); }
  return kot;
}

/** Kuta balustrada po łamanej w planie [[u,w]...] (na zewnątrz), v = poziom płyty. */
export function balustradaKuta(B, R, plan, v, { h = 1, krok = 0.13, brzuch = 0.16, rola = 'kute' } = {}) {
  if (!SZ) krok *= 1.7; const NK = SZ && brzuch ? 7 : 1;
  const P = (u, w, y) => R.p(u, v + y, w), pr = (t) => brzuch * Math.sin(Math.min(1, t * 1.25) * Math.PI) * (1 - t * 0.35);
  let dl = 0; const seg = [];
  for (let i = 0; i + 1 < plan.length; i++) { const a = plan[i], b = plan[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, L]); dl += L; }
  for (const [a, b, L] of seg) {
    const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let n = [d[1], -d[0]]; if (Math.abs(d[0]) > 0.5) { if (n[1] < 0) n = [-n[0], -n[1]]; } else { const zn = Math.sign(a[0] - (plan[0][0] + plan[plan.length - 1][0]) / 2); if (n[0] * zn < 0) n = [-n[0], -n[1]]; }
    const m = Math.max(2, Math.round(L / krok)), at = (s, y, q = 0) => P(a[0] + d[0] * s + n[0] * q, a[1] + d[1] * s + n[1] * q, y);
    for (let i = 0; i <= m; i++) {
      const s = L * i / m, gruby = i === 0 || i === m, pts = [];
      for (let k = 0; k <= NK; k++) { const t = k / NK; pts.push(at(s, 0.08 + t * (h - 0.1), gruby ? 0 : pr(t))); }
      B.rura(rola, pts, gruby ? 0.02 : 0.009, SZ ? 4 : 3, { konce: false, faza: 0.78 });
      if (gruby) B.kula(rola, at(s, h + 0.07), 0.045, 0.045, 0.045, 8);
      else if (SZ && i % 4 === 2) { // esownica między prętami
        for (const z of [-1, 1]) { const q = []; for (let k = 0; k <= 16; k++) { const t = k / 16, f = t * TAU * 1.15, r = 0.085 * (1 - 0.72 * t); q.push([z * (0.09 - Math.cos(f) * r), 0.62 + Math.sin(f) * r]); } B.rura(rola, q.map(([ds, y]) => at(s + ds, y, pr((y - 0.08) / h) + 0.012)), 0.008, 4, { konce: false }); }
        for (const z of [-1, 1]) { const q = []; for (let k = 0; k <= 12; k++) { const t = k / 12, f = t * TAU, r = 0.06 * (1 - 0.7 * t); q.push([z * (0.065 - Math.cos(f) * r), 0.3 - Math.sin(f) * r]); } B.rura(rola, q.map(([ds, y]) => at(s + ds, y, pr((y - 0.08) / h) + 0.012)), 0.008, 4, { konce: false }); }
      }
    }
    for (const [y, r] of [[0.07, 0.014], [h, 0.026], [h - 0.1, 0.01]]) B.rura(rola, [at(0, y), at(L, y)], r, 6);
  }
  return dl;
}

export function balkon(B, R, c, szer, v, { L = 1, konsole = 2, typ = 'kuty', rola = 'kamien' } = {}) {
  const a = c - szer / 2, b = c + szer / 2, pr = [[-0.18, 0], [-0.16, L - 0.1], [-0.11, L - 0.06], [-0.08, L - 0.02], [-0.02, L], [0, L - 0.01], [0, 0]];
  R.listwa(B, rola, [[a, v], [b, v]], pr);
  for (let i = 0; i < konsole; i++) konsola(B, R, a + 0.28 + (szer - 0.56) * (konsole === 1 ? 0.5 : i / (konsole - 1)), v - 0.17, 0.2, L * 0.82, 0.75, rola);
  if (typ === 'kuty') balustradaKuta(B, R, [[a + 0.05, 0.02], [a + 0.05, L - 0.08], [b - 0.05, L - 0.08], [b - 0.05, 0.02]], v);
  else { balustradaTralkowa(B, R, a + 0.02, b - 0.02, v, L - 0.14, 0.95); for (const u of [a + 0.1, b - 0.1]) { R.klocek(B, rola, u - 0.08, u + 0.08, v + 0.82, v + 0.95, 0, L - 0.2); R.klocek(B, rola, u - 0.07, u + 0.07, v, v + 0.1, 0, L - 0.2); } }
}

const TRALKA = [[0.07, 0], [0.07, 0.06], [0.045, 0.08], [0.05, 0.13], [0.075, 0.24], [0.06, 0.34], [0.034, 0.45], [0.03, 0.52], [0.05, 0.55], [0.03, 0.58], [0.06, 0.63], [0.06, 0.68]];
/** Balustrada tralkowa wzdłuż elewacji; w = środek w głąb/na zewnątrz. */
export function balustradaTralkowa(B, R, u0, u1, v, w, h = 0.95, { slupy = 0, rola = 'kamien' } = {}) {
  const g = 0.11; R.klocek(B, rola, u0, u1, v, v + 0.1, w - g, w + g, { tyl: true });
  R.listwa(B, rola, [[u0, v + h - 0.13], [u1, v + h - 0.13]], [[0, -g], [0, g], [0.03, g + 0.04], [0.1, g + 0.04], [0.13, g], [0.13, -g], [0.1, -g - 0.04], [0.03, -g - 0.04]], { w0: w });
  const n = Math.max(0, slupy), L = u1 - u0, k = n ? L / n : L;
  for (let j = 0; j <= n; j++) if (n || true) { const u = n ? u0 + k * j : j ? u1 : u0, q = 0.17, c = Math.min(u1 - q, Math.max(u0 + q, u)); R.klocek(B, rola, c - q, c + q, v, v + h - 0.13, w - 0.14, w + 0.14, { tyl: true }); if (n) R.klocek(B, rola, c - q - 0.03, c + q + 0.03, v + h - 0.04, v + h + 0.05, w - 0.19, w + 0.19, { tyl: true }); }
  const sk = (h - 0.23) / 0.68;
  for (let j = 0; j < Math.max(1, n); j++) { const a = u0 + k * j + 0.34, b = u0 + k * (j + 1) - 0.34, m = Math.max(1, Math.round((b - a) / 0.24)); for (let i = 0; i < m; i++) { const u = a + (b - a) * (i + 0.5) / m, p = R.p(u, v + 0.1, w); B.toczona(rola, p, (SZ ? TRALKA : [TRALKA[0], TRALKA[4], TRALKA[7], TRALKA[11]]).map(([r, y]) => [r, y * sk]), SZ ? 8 : 5); } }
}

/** Boniowanie: rzędy bloków z fazą na filarze u0..u1, v0..v1. Spoiny co h, przewiązane. */
export function bonie(B, R, u0, u1, v0, v1, { h = 0.4, dl = 0.95, g = 0.055, rola = 'bonie', prze = 0 } = {}) {
  const m = Math.max(1, Math.round((v1 - v0) / h)), hh = (v1 - v0) / m, L = u1 - u0; if (L < 0.12) return;
  for (let j = 0; j < m; j++) {
    const n = Math.max(1, Math.round(L / dl)), k = L / n, przes = (j + prze) % 2 && n > 1 ? k / 2 : 0, e = [u0]; for (let i = 0; i < n; i++) { const x = u0 + k * i + przes; if (x > u0 + 0.15 && x < u1 - 0.15) e.push(x); } e.push(u1);
    for (let i = 0; i + 1 < e.length; i++) R.klocek(B, rola, e[i] + 0.008, e[i + 1] - 0.008, v0 + hh * j + 0.008, v0 + hh * (j + 1) - 0.008, 0, g, { faza: 0.025 });
  }
}
/** Kliny nad otworem (rozchodzące się bonie). */
export function kliny(B, R, o, { h = 0.5, g = 0.06, rola = 'bonie' } = {}) {
  const c = (o.u0 + o.u1) / 2, r = (o.u1 - o.u0) / 2;
  if (o.typ === 'pelny') { const n = 9, y = o.v1 - r; for (let i = 0; i < n; i++) { const a = Math.PI * (1 - i / n) - 0.012, b = Math.PI * (1 - (i + 1) / n) + 0.012, R1 = r + (i === (n >> 1) ? h * 1.25 : h), q = (f, x) => [c + Math.cos(f) * x, y + Math.sin(f) * x]; R.relief(B, rola, [q(b, r), q(b, R1), q((a + b) / 2, R1), q(a, R1), q(a, r), q((a + b) / 2, r)], 0, i === (n >> 1) ? g * 2 : g); } return; }
  const n = 7, k = 2 * r / n, sk = 0.5; for (let i = 0; i < n; i++) { const a = o.u0 + k * i + 0.01, b = a + k - 0.02, s = (u) => c + (u - c) * (1 + sk * h / r); R.relief(B, rola, [[a, o.v1], [b, o.v1], [s(b), o.v1 + h], [s(a), o.v1 + h]], 0, i === 3 ? g * 2 : g); }
}

/** Pilaster z bazą, trzonem w płycinie i głowicą 'jonska' | 'toskanska' | 'liscie'. */
export function pilaster(B, R, c, szer, v0, v1, { g = 0.11, glowica = 'jonska', rola = 'opaska', kanele = false } = {}) {
  const a = c - szer / 2, b = c + szer / 2;
  R.klocek(B, rola, a - 0.06, b + 0.06, v0, v0 + 0.16, 0, g + 0.06); R.klocek(B, rola, a - 0.03, b + 0.03, v0 + 0.16, v0 + 0.24, 0, g + 0.035);
  const hg = glowica === 'toskanska' ? 0.22 : 0.42, t0 = v0 + 0.24, t1 = v1 - hg;
  R.klocek(B, rola, a, b, t0, t1, 0, g, { dol: false, gora: false });
  if (kanele) { const n = Math.max(3, Math.round(szer / 0.09)), k = (szer - 0.06) / n; for (let i = 0; i < n; i++) R.klocek(B, rola, a + 0.03 + k * (i + 0.2), a + 0.03 + k * (i + 0.8), t0 + 0.12, t1 - 0.1, g, g + 0.018); }
  else R.listwa(B, rola, [[a + 0.07, t0 + 0.12], [a + 0.07, t1 - 0.12], [b - 0.07, t1 - 0.12], [b - 0.07, t0 + 0.12]], [[0, 0], [0, 0.015], [-0.02, 0.022], [-0.035, 0]], { zamknieta: true, w0: g });
  R.klocek(B, rola, a - 0.02, b + 0.02, t1, t1 + 0.05, 0, g + 0.03);
  if (glowica === 'jonska') { for (const z of [-1, 1]) { const u = c + z * szer * 0.42; R.relief(B, rola, obrys(u, t1 + 0.2, 0.11, 14), g * 0.5, g + 0.07); R.relief(B, rola, obrys(u, t1 + 0.2, 0.055, 10), g + 0.07, g + 0.095); } R.klocek(B, rola, a, b, t1 + 0.05, v1 - 0.09, 0, g + 0.03); }
  else if (glowica === 'liscie' && SZ) { for (let r = 0; r < 2; r++) { const n = 3 + r; for (let i = 0; i < n; i++) { const u = a + szer * (i + 0.5) / n, w = szer / n * 0.55, y = t1 + 0.05 + r * 0.13; R.relief(B, rola, [[u - w * 0.7, y], [u + w * 0.7, y], [u + w, y + 0.1], [u + w * 0.4, y + 0.17], [u, y + 0.2], [u - w * 0.4, y + 0.17], [u - w, y + 0.1]], 0, g + 0.05 + r * 0.03); } } }
  R.klocek(B, rola, a - 0.07, b + 0.07, v1 - 0.09, v1, 0, g + 0.1);
}

/** Attyka renesansowa lubelska: fryz ze ślepą arkadą i grzebień z wolut, kul i pinakli. Zwraca wysokość. */
export function attykaRenesans(B, R, u0, u1, v, { h = 2.6, gr = 0.45, rola = 'attyka' } = {}) {
  const L = u1 - u0, n = Math.max(3, Math.round(L / 1.15)), k = L / n, hf = h * 0.46;
  R.klocek(B, rola, u0, u1, v, v + hf, -gr, 0, { tyl: true, dol: false });
  for (let i = 0; i < n; i++) { const a = u0 + k * i + 0.2, b = u0 + k * (i + 1) - 0.2, o = sciezkaOtworu(a, b, v + 0.16, v + hf - 0.14, 'pelny', 8); R.listwa(B, rola, o, [[0, 0], [0, 0.06], [0.05, 0.075], [0.09, 0.05], [0.09, 0]], {}); R.plyta(B, 'pole', o, [], 0.012); }
  for (let i = 0; i <= n; i++) { const c = Math.min(u1 - 0.09, Math.max(u0 + 0.09, u0 + k * i)); R.klocek(B, rola, c - 0.085, c + 0.085, v + 0.05, v + hf, 0, 0.1); }
  R.listwa(B, rola, [[u0, v + hf], [u1, v + hf]], PROFIL.kordon.map(([a, b]) => [a * 0.7, b * 0.9]), { w0: 0 });
  R.klocek(B, rola, u0, u1, v + hf, v + hf + 0.24, -gr, 0.02, { tyl: true });
  const y = v + hf + 0.24, hg = h - hf - 0.24, m = Math.max(2, Math.round(L / 1.9)), q = L / m;
  for (let i = 0; i < m; i++) {
    const c = u0 + q * (i + 0.5), s = q * 0.47, kon = [];
    // element grzebienia: szeroki dół, wklęsłe woluty, wypukły czub
    for (const [x, t] of [[1, 0], [1, 0.12], [0.93, 0.2], [0.8, 0.22], [0.66, 0.2], [0.58, 0.26], [0.55, 0.4], [0.5, 0.5], [0.42, 0.55], [0.36, 0.56], [0.34, 0.64], [0.33, 0.76], [0.27, 0.88], [0.15, 0.96], [0, 1]]) kon.push([c + x * s, y + t * hg * 0.86]);
    const pelny = [...kon, ...kon.slice(0, -1).reverse().map(([a, b]) => [2 * c - a, b])];
    R.relief(B, rola, pelny, -gr * 0.75, -0.05); R.plyta(B, rola, pelny, [], -gr * 0.75, -1);
    R.relief(B, rola, obrys(c, y + hg * 0.4, s * 0.23, 14), -0.05, 0.03); R.relief(B, 'pole', obrys(c, y + hg * 0.4, s * 0.15, 12), 0.03, 0.045);
    for (const z of [-1, 1]) R.relief(B, rola, obrys(c + z * s * 0.76, y + hg * 0.12, s * 0.12, 12), -0.05, 0.03);
    B.toczona(rola, R.p(c, y + hg * 0.84, -gr * 0.4), [[0.1, 0], [0.07, 0.05], [0.05, 0.1], [0.1, 0.16], [0.13, 0.24], [0.1, 0.33], [0.04, 0.38], [0.02, 0.55], [0, 0.6]], 8);
  }
  for (let i = 0; i <= m; i++) { const c = Math.min(u1 - 0.14, Math.max(u0 + 0.14, u0 + q * i)); R.klocek(B, rola, c - 0.13, c + 0.13, y, y + hg * 0.34, -gr * 0.4 - 0.13, -gr * 0.4 + 0.13, { tyl: true }); B.toczona(rola, R.p(c, y + hg * 0.34, -gr * 0.4), [[0.17, 0], [0.17, 0.05], [0.12, 0.08], [0.05, 0.6], [0.08, 0.66], [0.05, 0.75], [0, 0.78]], 4, { faza: Math.PI / 4 + Math.atan2(R.U[1], R.U[0]), plaska: true }); }
  return h;
}

/** Szczyt falisty (barok/secesja) na osi c. */
export function szczyt(B, R, c, szer, v, h, { gr = 0.4, rola = 'attyka' } = {}) {
  const s = szer / 2, pol = [[1, 0], [1, 0.1], [0.97, 0.16], [0.86, 0.2], [0.74, 0.25], [0.68, 0.34], [0.66, 0.48], [0.6, 0.58], [0.48, 0.63], [0.42, 0.68], [0.4, 0.76], [0.34, 0.88], [0.2, 0.97], [0, 1]].map(([x, t]) => [x * s, t * h]);
  const k = [...pol.map(([x, y]) => [c + x, v + y]), ...pol.slice(0, -1).reverse().map(([x, y]) => [c - x, v + y])];
  R.relief(B, rola, k, -gr, 0.02); R.plyta(B, rola, k, [], -gr, -1);
  R.listwa(B, rola, k.slice(1, -1).reverse(), [[-0.02, -gr - 0.05], [-0.02, 0.1], [0.05, 0.14], [0.12, 0.14], [0.12, -gr - 0.05]], {});
  const o = obrys(c, v + h * 0.52, s * 0.24, 20);
  R.listwa(B, rola, o.slice().reverse(), PROFIL.opaska.map(([a, b]) => [a, b + 0.03]), { zamknieta: true, w0: 0.0 }); R.plyta(B, 'pole', o, [], 0.035);
  B.toczona(rola, R.p(c, v + h + 0.1, -gr / 2), [[0.2, 0], [0.2, 0.08], [0.1, 0.12], [0.08, 0.2], [0.2, 0.36], [0.22, 0.5], [0.12, 0.68], [0.04, 0.75], [0.03, 1.1], [0, 1.15]], 10);
  for (const z of [-1, 1]) B.toczona(rola, R.p(c + z * s * 0.9, v + h * 0.2 + 0.05, -gr / 2), [[0.13, 0], [0.08, 0.1], [0.14, 0.25], [0.12, 0.36], [0.03, 0.45], [0, 0.7]], 8);
  return { typ: 'medalion', u: c, v: v + h * 0.52, w: 0.04, szer: s * 0.46, wys: s * 0.46 };
}

/** Witryna: szyby w cienkiej ramie, cokolik, wnętrze jako prawdziwa wnęka z lampami. */
export function witryna(B, R, o, { gl = 0.32, los = losuj(1), glebokosc = 3, wnetrze = true } = {}) {
  const { u0, u1, v0, v1 } = o, W = u1 - u0, sc = sciezkaOtworu(u0, u1, v0 - 0.7, v1, o.typ); // cokół i ościeże schodzą pod grunt, bo ulica opada wzdłuż fasady
  R.oscieze(B, 'oscieze', sc, 0, -gl);
  R.klocek(B, 'cokol', u0, u1, v0 - 0.7, v0 + 0.42, -gl - 0.1, -gl + 0.14, { dol: false, lewo: false, prawo: false });
  R.listwa(B, 'stolarka', [[u0, v0 + 0.42], [u1, v0 + 0.42]], [[0, 0], [0.01, 0.1], [0.05, 0.12], [0.07, 0.1], [0.07, 0]], { w0: -gl + 0.05, konce: false });
  stolarka(B, R, { ...o, v0: v0 + 0.42 }, { gl, r: 0.06, slemie: o.typ === 'prosty' ? 0.76 : 0.72, slupki: Math.max(1, Math.round(W / 1.1) - 1), los });
  if (wnetrze) wneka(B, R, o, gl, glebokosc, los);
}
function wneka(B, R, o, gl, g, los) {
  const { u0, u1, v0, v1 } = o, a = Math.max(0.5, u0 - 0.5), b = Math.min(R.W - 0.5, u1 + 0.5), t = v1 + 0.35, z = -gl - 0.12, y = -gl - g;
  const ag = a + (a < 1.3 ? 1.7 : 0), bg = b - (R.W - b < 1.3 ? 1.7 : 0); // przy narożniku budynku wnęka zwęża się w głąb, żeby nie przebić bocznej ściany
  R.quad(B, 'wnetrze', [[ag, v0, y], [bg, v0, y], [bg, t, y], [ag, t, y]], [0, 0, 1]);
  R.quad(B, 'wnetrze', [[a, v0, z], [ag, v0, y], [ag, t, y], [a, t, z]], [1, 0, 0]); R.quad(B, 'wnetrze', [[b, v0, z], [bg, v0, y], [bg, t, y], [b, t, z]], [-1, 0, 0]);
  R.quad(B, 'wnetrze', [[a, v0, z], [b, v0, z], [bg, v0, y], [ag, v0, y]], [0, 1, 0]); R.quad(B, 'wnetrze', [[a, t, z], [b, t, z], [bg, t, y], [ag, t, y]], [0, -1, 0]);
  // półki i lada: sylwetki w głębi, żeby witryna nie była pusta
  for (const h of [0.95, 1.45, 1.95]) { if (bg - ag < 0.8) break; R.klocek(B, 'sprzety', ag + 0.1, bg - 0.1, v0 + h, v0 + h + 0.04, y + 0.02, y + 0.35); for (let u = ag + 0.2; u < bg - 0.3;) { const s = 0.07 + los() * 0.16, hh = 0.12 + los() * 0.28; if (los() < 0.8) R.klocek(B, 'sprzety', u, u + s, v0 + h + 0.04, v0 + h + 0.04 + hh, y + 0.06, y + 0.24, { dol: false }); u += s + 0.03 + los() * 0.1; } }
  R.klocek(B, 'sprzety', u0 + 0.3, u1 - 0.3, v0, v0 + 1, -gl - g * 0.62, -gl - g * 0.42);
  const n = Math.max(1, Math.round((u1 - u0) / 1.3)); for (let i = 0; i < n; i++) { const p = R.p(u0 + (u1 - u0) * (i + 0.5) / n, v0 + 2.35, -gl - 0.9); B.kula('lampa', p, 0.13, 0.13, 0.13, 10); B.rura('stal', [[p[0], p[1] + 0.12, p[2]], [p[0], p[1] + 0.9, p[2]]], 0.008, 4); }
}

/** Drzwi dwuskrzydłowe w głębokim portalu; dół v0. */
export function drzwi(B, R, o, { gl = 0.45, los = losuj(2), swiatlik = 0.74, wnetrze = false } = {}) {
  const { u0, u1, v0, v1 } = o, H = v1 - v0, c = (u0 + u1) / 2, vs = v0 + H * swiatlik;
  R.oscieze(B, 'oscieze', sciezkaOtworu(u0, u1, v0, v1, o.typ), 0, -gl);
  stolarka(B, R, { ...o, v0: vs }, { gl, r: 0.06, slemie: 1, slupki: 2, los });
  if (wnetrze) wneka(B, R, o, gl, 3, los);
  // ościeżnica i ciemna płyta za skrzydłami: bez nich między ościeżem a skrzydłem zostaje prześwit na wylot
  for (const [a, b] of [[u0 - 0.02, u0 + 0.055], [u1 - 0.055, u1 + 0.02]]) R.klocek(B, 'stolarka', a, b, v0 + 0.02, vs + 0.02, -gl - 0.06, -gl + 0.025, { dol: false, gora: false });
  if (!wnetrze) R.quad(B, 'wnetrze', [[u0 - 0.1, v0, -gl - 0.07], [u1 + 0.1, v0, -gl - 0.07], [u1 + 0.1, vs + 0.03, -gl - 0.07], [u0 - 0.1, vs + 0.03, -gl - 0.07]], [0, 0, 1]);
  for (const [a, b] of [[u0 + 0.05, c - 0.006], [c + 0.006, u1 - 0.05]]) {
    const w = -gl; R.klocek(B, 'drzwi', a, b, v0 + 0.02, vs, w - 0.05, w, { dol: false });
    const p = [v0 + 0.14, v0 + 0.14 + (vs - v0) * 0.26, v0 + (vs - v0) * 0.38, vs - 0.14];
    for (const [y0, y1, szk] of [[p[0], p[1], false], [p[2], p[3], true]]) {
      R.listwa(B, 'drzwi', [[a + 0.09, y0], [a + 0.09, y1], [b - 0.09, y1], [b - 0.09, y0]], [[0, 0], [0, 0.02], [-0.025, 0.035], [-0.05, 0]], { zamknieta: true, w0: w });
      if (szk) R.quad(B, 'szyba', [[a + 0.13, y0 + 0.04, w + 0.004], [b - 0.13, y0 + 0.04, w + 0.004], [b - 0.13, y1 - 0.04, w + 0.004], [a + 0.13, y1 - 0.04, w + 0.004]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      else R.klocek(B, 'drzwi', a + 0.17, b - 0.17, y0 + 0.08, y1 - 0.08, w, w + 0.02, { faza: 0.015 });
    }
    const uk = a < c - 0.3 ? b - 0.05 : a + 0.05; B.rura('metal', [R.p(uk, v0 + 0.95, w + 0.05), R.p(uk, v0 + 1.35, w + 0.05)], 0.014, 6); for (const y of [0.97, 1.33]) B.rura('metal', [R.p(uk, v0 + y, w), R.p(uk, v0 + y, w + 0.05)], 0.01, 5);
  }
  R.klocek(B, 'kamien', u0 - 0.12, u1 + 0.12, v0 - 0.4, v0 + 0.02, -gl - 0.05, 0.22);
}
