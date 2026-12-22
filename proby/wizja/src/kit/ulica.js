// Ulica: teren, płyty deptaka, rynsztok, ławki, latarnie, drzewa, donice, właz.
import { Rama, TAU, losuj, dod as plus, jed, krzyz, skal } from './geo.js';

/** Oś deptaka [x, Z] od Placu Litewskiego do bramy. */
export const OS = [[236, 66.5], [262, 72], [285, 77.5], [312, 83], [340, 87], [368, 93], [395, 97.5], [425, 99.5], [464, 97]];

export function osDeptaka() { // gładka łamana co 1 m z normalnymi (t dodatnie = południe)
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), g = [];
  for (let i = 0; i + 1 < OS.length; i++) { const p = [OS[Math.max(0, i - 1)], OS[i], OS[i + 1], OS[Math.min(OS.length - 1, i + 2)]]; for (let k = 0; k < 40; k++) g.push([0, 1].map((q) => cr(p[0][q], p[1][q], p[2][q], p[3][q], k / 40))); }
  const pt = [g[0]]; let r = 1; for (let i = 1; i < g.length; i++) { let a = pt.at(-1), d = Math.hypot(g[i][0] - a[0], g[i][1] - a[1]); while (d >= r) { const t = r / d; pt.push([a[0] + (g[i][0] - a[0]) * t, a[1] + (g[i][1] - a[1]) * t]); a = pt.at(-1); d = Math.hypot(g[i][0] - a[0], g[i][1] - a[1]); } }
  const n = pt.map((p, i) => { const a = pt[Math.max(0, i - 2)], b = pt[Math.min(pt.length - 1, i + 2)], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return [-d[1] / l, d[0] / l]; });
  return { dl: pt.length - 1, punkt: (s, t = 0) => { const i = Math.max(0, Math.min(pt.length - 2, Math.floor(s))), f = s - i, m = [n[i][0] + (n[i + 1][0] - n[i][0]) * f, n[i][1] + (n[i + 1][1] - n[i][1]) * f]; return [pt[i][0] + (pt[i + 1][0] - pt[i][0]) * f + m[0] * t, pt[i][1] + (pt[i + 1][1] - pt[i][1]) * f + m[1] * t]; }, normalna: (s) => n[Math.max(0, Math.min(n.length - 1, Math.round(s)))] };
}

export function teren(B, dane, y) {
  const t = dane.teren, b = B.rola('grunt'), N = (x, z) => jed([y(x - 1, z) - y(x + 1, z), 2, y(x, z - 1) - y(x, z + 1)]); B.dane(0);
  const i = []; for (let j = 0; j < t.wier; j++) for (let k = 0; k < t.kol; k++) { const x = t.x0 + k * t.krok, z = t.z0 + j * t.krok; i.push(B.w(b, [x, y(x, z) - 0.1, z], N(x, z), x, -z, 0, 0)); }
  for (let j = 0; j + 1 < t.wier; j++) for (let k = 0; k + 1 < t.kol; k++) { const a = j * t.kol + k; B.tz(b, i[a], i[a + 1], i[a + t.kol + 1]); B.tz(b, i[a], i[a + t.kol + 1], i[a + t.kol]); }
}

/** Płyty: środkowy pas dużych płyt, rynsztoki z kratą, boczne pasy mniejszych; każda płyta ma własny przechył i los. */
export function chodnik(B, os, y, wBudynku, { gestosc = 1 } = {}) {
  const los = losuj(4711), rz = [], K = 1 / gestosc; const dodaj = (t0, t1, dl, rola) => rz.push({ t0, t1, dl, rola });
  for (let t = -4.8; t < 4.79; t += 0.8 * K) dodaj(t, Math.min(4.8, t + 0.8 * K), 1.2 * K, 'plyty');
  for (const z of [-1, 1]) { const q = (a, b, dl, r) => (z > 0 ? dodaj(a, b, dl, r) : dodaj(-b, -a, dl, r)); q(4.8, 5.0, 1, 'krata'); q(5, 5.45, 0.45, 'kostka'); for (let t = 5.45; t < 46; t += t > 16 ? 1.2 * K : 0.6 * K) q(t, t + (t > 16 ? 1.2 * K : 0.6 * K), (t > 16 ? 1.8 : 0.9) * K, 'plyty'); }
  const sz = 0.006; let n = 0;
  for (const [ri, r] of rz.entries()) {
    const przes = (ri % 2) * r.dl / 2;
    for (let s = -przes; s < os.dl; s += r.dl) {
      const s0 = Math.max(0, s) + sz, s1 = Math.min(os.dl, s + r.dl) - sz, sm = (s0 + s1) / 2, tm = (r.t0 + r.t1) / 2; if (s1 - s0 < 0.1) continue;
      const m = os.punkt(sm, tm); if (Math.abs(tm) > 15 && (m[0] < 397 || m[0] > 462 || tm > 34 || m[1] < 78)) continue; if (wBudynku(m[0], m[1])) continue;
      const P = [[s0, r.t0 + sz], [s1, r.t0 + sz], [s1, r.t1 - sz], [s0, r.t1 - sz]].map(([a, t]) => os.punkt(a, t)), h = (los() - 0.5) * 0.006, dx = (los() - 0.5) * 0.012, dz = (los() - 0.5) * 0.012;
      B.dane(0, los(), 0, ri); const L = [0, 1, 1, 0], uv = [[s0, r.t0], [s1, r.t0], [s1, r.t1], [s0, r.t1]];
      B.quad(r.rola, P.map(([x, z]) => [x, y(x, z) + h, z]), [dx, 1, dz], uv, P.map((_, i) => [L[i], i > 1 ? 1 : 0])); n++;
      if (r.rola === 'krata') for (let k = 0; k < 8; k++) { const a = s0 + (s1 - s0) * (k + 0.25) / 8, b = s0 + (s1 - s0) * (k + 0.75) / 8, Q = [[a, r.t0 + 0.03], [b, r.t0 + 0.03], [b, r.t1 - 0.03], [a, r.t1 - 0.03]].map(([q, t]) => os.punkt(q, t)); B.quad('szczelina', Q.map(([x, z]) => [x, y(x, z) + 0.006, z]), [0, 1, 0]); }
    }
  }
  return n;
}

export function lawka(B, x, z, y, kat) {
  const R = new Rama([x - Math.cos(kat), z - Math.sin(kat)], [Math.cos(kat), Math.sin(kat)], y, 2, 1); B.dane(0, (x * 7.3) % 1);
  for (let i = 0; i < 5; i++) R.klocek(B, 'drewno', 0, 2, 0.43 + (i < 1 ? 0.01 : 0), 0.465, 0.24 - i * 0.105 - 0.09, 0.24 - i * 0.105, { tyl: true });
  for (let i = 0; i < 4; i++) { const w = -0.3 - i * 0.035, v = 0.56 + i * 0.105; R.klocek(B, 'drewno', 0, 2, v, v + 0.085, w - 0.03, w, { tyl: true }); }
  for (const u of [0.22, 1.78]) { const p = (w, v) => R.p(u, v, w); B.rura('zeliwo', [p(0.2, 0), p(0.23, 0.05), p(0.17, 0.2), p(0.2, 0.36), p(0.24, 0.42), p(0, 0.42), p(-0.24, 0.42), p(-0.29, 0.55), p(-0.42, 0.98)], 0.024, 6); B.rura('zeliwo', [p(-0.36, 0), p(-0.33, 0.12), p(-0.2, 0.26), p(-0.14, 0.42)], 0.024, 6); const l = []; for (let i = 0; i <= 14; i++) { const t = i / 14, f = t * TAU * 1.2, r = 0.13 * (1 - t * 0.75); l.push(p(0.13 + Math.cos(f) * r, 0.62 + Math.sin(f) * r * 0.7)); } B.rura('zeliwo', l, 0.016, 5); }
}

/** Latarnia pastorał: żeliwny trzon, wygięte ramię z wolutą, wisząca kloszowa lampa. Zwraca środek światła. */
export function pastoral(B, x, z, y, kat, { ramiona = 1, h = 4.6 } = {}) {
  B.dane(0, (x * 3.1) % 1); B.toczona('zeliwo', [x, y, z], [[0.24, 0], [0.24, 0.1], [0.19, 0.16], [0.2, 0.4], [0.13, 0.52], [0.15, 0.6], [0.1, 0.72], [0.085, 1.1], [0.11, 1.16], [0.075, 1.22], [0.05, h - 0.5], [0.08, h - 0.44], [0.05, h - 0.38], [0.045, h]], 12);
  for (let i = 0; i < 8; i++) { const f = i / 8 * TAU; B.rura('zeliwo', [[x + Math.cos(f) * 0.135, y + 0.6, z + Math.sin(f) * 0.135], [x + Math.cos(f) * 0.095, y + 1.12, z + Math.sin(f) * 0.095]], 0.014, 4); }
  const sw = []; for (let r = 0; r < ramiona; r++) {
    const f = kat + r * Math.PI, d = [Math.cos(f), Math.sin(f)], p = (a, v) => [x + d[0] * a, y + v, z + d[1] * a], l = [p(0, h - 0.05)]; for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12 * 1.0); l.push(p(0.48 + Math.cos(a) * 0.48, h + 0.25 + Math.sin(a) * 0.55)); } B.rura('zeliwo', l, 0.03, 7);
    const w = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = Math.PI + t * TAU * 1.25, q = 0.24 * (1 - t * 0.8); w.push(p(0.3 + Math.cos(a) * q, h + 0.18 + Math.sin(a) * q)); } B.rura('zeliwo', w, 0.014, 5);
    const c = p(0.96, h - 0.35); B.toczona('zeliwo', c, [[0.3, 0.1], [0.31, 0.13], [0.26, 0.2], [0.12, 0.3], [0.07, 0.42], [0.09, 0.47], [0.03, 0.52], [0.03, 0.62]], 14); B.toczona('lampa', c, [[0, -0.18], [0.1, -0.16], [0.17, -0.09], [0.2, 0.02], [0.19, 0.12]], 14); sw.push([c[0], c[1] - 0.05, c[2]]);
  }
  return sw;
}

export function donica(B, x, z, y, los) {
  B.dane(0, los()); B.toczona('kamien', [x, y, z], [[0.42, 0], [0.45, 0.06], [0.42, 0.1], [0.5, 0.45], [0.6, 0.62], [0.64, 0.64], [0.64, 0.74], [0.55, 0.74], [0.53, 0.66], [0, 0.66]], 18);
  for (let i = 0; i < 90; i++) { const a = los() * TAU, r = Math.sqrt(los()) * 0.52, v = 0.68 + (1 - r) * 0.5 * los(), p = [x + Math.cos(a) * r, y + v, z + Math.sin(a) * r]; lisc(B, p, [Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.6], 0.1 + los() * 0.1, los); }
}
function lisc(B, p, n, s, los) { const N = jed(n), t = jed(krzyz(N, [los() - 0.5, los() - 0.5, los() - 0.5])), b = krzyz(N, t); B.d[1] = Math.round(los() * 1000); B.quad('liscie', [plus(p, skal(t, -s)), plus(p, skal(b, -s * 0.42)), plus(p, skal(t, s)), plus(p, skal(b, s * 0.42))], N, [[0, 0.5], [0.5, 0], [1, 0.5], [0.5, 1]]); }

/** Drzewo zimowe z rzadkimi liśćmi: gałęzie nie zasłaniają elewacji. */
export function drzewo(B, x, z, y, ziarno, { h = 6.5, liscie = 1, szczegol = 1 } = {}) {
  const los = losuj(ziarno); B.dane(0, los());
  const galaz = (p, d, l, r, g) => {
    const pts = [p]; let q = p, k = d; const m = szczegol ? 3 : 2; for (let i = 0; i < m; i++) { k = jed(plus(k, [(los() - 0.5) * 0.35, 0.09 * g, (los() - 0.5) * 0.35])); q = plus(q, skal(k, l / m)); pts.push(q); }
    B.rura('kora', pts, (t) => r * (1 - 0.42 * t), szczegol ? (g > 1 ? 3 : g ? 4 : 7) : 3, { konce: false });
    if (r < 0.013 || g > (szczegol ? 3 : 1)) { if (liscie) for (let i = 0; i < 3; i++) if (los() < 0.55 * liscie) { const q1 = szczegol ? 0.35 : 1.3; lisc(B, plus(q, [(los() - 0.5) * q1, (los() - 0.5) * q1, (los() - 0.5) * q1]), [los() - 0.5, los(), los() - 0.5], szczegol ? 0.09 : 0.3, los); }; return; }
    const n = g ? 2 + (los() < 0.35) : 4; for (let i = 0; i < n; i++) { const a = (i + los() * 0.7) / n * TAU, s = 0.45 + los() * 0.35, o = jed(krzyz(k, Math.abs(k[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), o2 = krzyz(k, o), e = jed(plus(skal(k, Math.cos(s)), plus(skal(o, Math.cos(a) * Math.sin(s)), skal(o2, Math.sin(a) * Math.sin(s))))); galaz(g ? pts[Math.min(m, 2 + (i % 2))] : pts[m - (i % 2)], e, l * (0.62 + los() * 0.16), r * 0.58, g + 1); }
  };
  galaz([x, y, z], [0, 1, 0], h * 0.36, 0.13, 0);
  B.toczona('zeliwo', [x, y, z], [[0.65, 0.0], [0.65, 0.025], [0.2, 0.025]], 20);
}

export function wlaz(B, x, z, y) { B.dane(0); B.toczona('zeliwo', [x, y, z], [[0.42, 0.0], [0.42, 0.018], [0.36, 0.018], [0.35, 0.006], [0, 0.006]], 32); for (let i = 0; i < 24; i++) { const f = i / 24 * TAU, r = i % 2 ? 0.27 : 0.18; B.pudlo('zeliwo', [x + Math.cos(f) * r, y + 0.006, z + Math.sin(f) * r], 0.1, 0.012, 0.022, f); } for (const r of [0.31, 0.22, 0.1]) B.toczona('zeliwo', [x, y + 0.006, z], [[r + 0.012, 0], [r + 0.01, 0.012], [r - 0.01, 0.012], [r - 0.012, 0]], 28); }
export function slupek(B, x, z, y) { B.toczona('zeliwo', [x, y, z], [[0.09, 0], [0.09, 0.08], [0.06, 0.12], [0.055, 0.7], [0.08, 0.74], [0.08, 0.8], [0.05, 0.84], [0.06, 0.9], [0.03, 0.97], [0, 0.98]], 8); }

/** Miasto poza danymi: podłoże do 3 km i proste domy z dwuspadowymi dachami, żeby horyzont i stopa megabudowli nie wisiały w pustce. Zmyślone, bez danych. */
export function dal(B, ile) {
  const los = losuj(20770), y = -14, G = 3200; B.dane(0); const q = (x0, z0, x1, z1) => B.quad('grunt', [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  q(-G, -G, G, -160); q(-G, 330, G, G); q(-G, -160, 60, 330); q(700, -160, G, 330);
  for (let i = 0; i < ile;) {
    const x = -500 + los() * 1540, z = -620 + los() * 1420; if (x > 50 && x < 712 && z > -172 && z < 342) continue; i++;
    const k = Math.round(los() * 2) * 0.35 + Math.sin(x * 0.01) * 0.6, w = 10 + los() * 22, d = 9 + los() * 6, h = 14 + los() * 13, s = d * 0.35 + los() * 1.5; B.dane(0, los(), 0, 0); const R = new Rama([x, z], [Math.cos(k), Math.sin(k)], y, w, h);
    R.klocek(B, 'tynk', 0, w, 0, h, -d, 0, { tyl: true, dol: false, gora: false }); const c = -d / 2;
    for (const [e, zn] of [[0.3, 1], [-d - 0.3, -1]]) R.quad(B, 'dach', [[-0.2, h - 0.1, e], [w + 0.2, h - 0.1, e], [w + 0.2, h + s, c], [-0.2, h + s, c]], [0, d / 2, zn * s]);
    for (const [u, zn] of [[0, -1], [w, 1]]) B.wielokat('tynk', [R.p(u, h, 0), R.p(u, h, -d), R.p(u, h + s, c)], R.n(zn, 0, 0));
    const n = Math.floor(w / 3), m = Math.floor(h / 3.4); for (let a = 0; a < n; a++) for (let b = Math.max(1, m - 3); b < m; b++) if (los() < 0.8) { B.d[1] = Math.round(los() * 1000); const u = (a + 0.5) * w / n, v = b * 3.4; for (const [e, zn] of [[0.03, 1], [-d - 0.03, -1]]) R.quad(B, 'szyba', [[u - 0.6, v, e], [u + 0.6, v, e], [u + 0.6, v + 1.8, e], [u - 0.6, v + 1.8, e]], [0, 0, zn], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  }
}
