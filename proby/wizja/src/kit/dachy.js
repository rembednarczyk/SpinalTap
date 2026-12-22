// Dachy z obrysu wypukłego (połacie = przecięcie półpłaszczyzn odległości od okapów), ogniomury, kominy, lukarny i nadbudowa 2077.
import { Rama, dod as plus, TAU, sciezkaOtworu } from './geo.js';
import * as D from './detal.js';

const tnij = (p, f) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], x = f(a), y = f(b); if (x >= -1e-6) o.push(a); if (x > 1e-6 && y < -1e-6 || x < -1e-6 && y > 1e-6) { const t = x / (x - y); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o.filter((q, i) => { const r = o[(i + 1) % o.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > 1e-4; }); };
export const pole = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

/**
 * obrys [[x,Z]...] w kolejności danych (normalna krawędzi na zewnątrz = (−dZ, dX)), okap[i] = wysunięcie okapu krawędzi i albo null (szczyt, ściana ogniowa).
 * Zwraca { polacie: [{ rama, d0, d1, U, spad }], h: (x,Z) => y } do stawiania lukarn i kominów.
 */
export function dach(B, { obrys, okap, y, wys, mansarda = false, rola = 'dach', szczytRola = 'cegla', ogniomur = 0.3, maxSpad = 1.15 }) {
  const n = obrys.length, L = obrys.map((a, i) => { const b = obrys[(i + 1) % n], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, U = [d[0] / l, d[1] / l]; return { a, b, l, U, N: [-U[1], U[0]], o: okap[i] === 'w' ? null : okap[i], og: okap[i] === 'w' ? 0 : ogniomur }; });
  if (!L.some((e) => e.o !== null)) { const j = L.reduce((m, e, i) => (e.l > L[m].l ? i : m), 0); L[j].o = 0.2; }
  const odl = (e, p) => -((p[0] - e.a[0]) * e.N[0] + (p[1] - e.a[1]) * e.N[1]); // w głąb budynku dodatnia
  let P = obrys.map((p, i) => { // wysunięcie okapów: przecięcie przesuniętych prostych
    const e0 = L[(i - 1 + n) % n], e1 = L[i], o0 = e0.o ?? 0, o1 = e1.o ?? 0, det = e0.N[0] * e1.N[1] - e0.N[1] * e1.N[0];
    if (Math.abs(det) < 0.15) return [p[0] + e1.N[0] * o1, p[1] + e1.N[1] * o1];
    const c0 = p[0] * e0.N[0] + p[1] * e0.N[1] + o0, c1 = p[0] * e1.N[0] + p[1] * e1.N[1] + o1; return [(c0 * e1.N[1] - c1 * e0.N[1]) / det, (c1 * e0.N[0] - c0 * e1.N[0]) / det];
  });
  const E = L.filter((e) => e.o !== null), od = (e, p) => odl(e, p) + e.o; let dm = 0; const twarze = [];
  for (const e of E) { let f = P; for (const g of E) if (g !== e) f = f.length ? tnij(f, (p) => od(g, p) - od(e, p)) : f; if (f.length > 2 && Math.abs(pole(f)) > 0.05) { twarze.push([e, f]); for (const p of f) dm = Math.max(dm, od(e, p)); } }
  if (dm < 0.05) return { polacie: [], h: () => y, szczyt: y };
  const H = Math.min(wys, dm * maxSpad), d1 = Math.min(1.5, dm * 0.3), h1 = H * 0.62, prof = mansarda ? [[0, 0], [d1, h1], [dm + 0.01, H]] : [[0, 0], [dm + 0.01, H]];
  const hd = (d) => { for (let i = 0; i + 1 < prof.length; i++) if (d <= prof[i + 1][0]) return prof[i][1] + (prof[i + 1][1] - prof[i][1]) * (d - prof[i][0]) / (prof[i + 1][0] - prof[i][0]); return H; };
  const hp = (p) => y + hd(Math.max(0, Math.min(...E.map((e) => od(e, p)))));
  const polacie = [];
  for (const [e, f] of twarze) for (let i = 0; i + 1 < prof.length; i++) {
    let q = tnij(f, (p) => od(e, p) - prof[i][0]); q = tnij(q, (p) => prof[i + 1][0] - od(e, p)); if (q.length < 3) continue;
    const s = (prof[i + 1][1] - prof[i][1]) / (prof[i + 1][0] - prof[i][0]), k = Math.hypot(1, s), nn = [e.N[0] * s, 1, e.N[1] * s];
    B.wielokat(rola, q.map((p) => [p[0], y + hd(od(e, p)), p[1]]), nn, ([x, , z]) => [(x - e.a[0]) * e.U[0] + (z - e.a[1]) * e.U[1], od(e, [x, z]) * k]);
    if (!i) polacie.push({ e, s, d1: prof[1][0], f: q });
  }
  // podbitka i deska okapu
  for (const [e, f] of twarze) for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; if (Math.abs(od(e, a)) < 1e-3 && Math.abs(od(e, b)) < 1e-3) { const z = 0.16; B.quad('blacha', [[a[0], y - z, a[1]], [b[0], y - z, b[1]], [b[0], y + 0.02, b[1]], [a[0], y + 0.02, a[1]]], [e.N[0], 0, e.N[1]]); if (e.o > 0.02) B.quad('blacha', [[a[0], y - z, a[1]], [b[0], y - z, b[1]], [b[0] - e.N[0] * (e.o + 0.05), y - z, b[1] - e.N[1] * (e.o + 0.05)], [a[0] - e.N[0] * (e.o + 0.05), y - z, a[1] - e.N[1] * (e.o + 0.05)]], [0, -1, 0]); } }
  // szczyty i ogniomury na krawędziach bez okapu
  for (const e of L) if (e.o === null) {
    const ts = [0, e.l]; for (const [, f] of twarze) for (const p of f) if (Math.abs(odl(e, p)) < 2e-3) { const t = (p[0] - e.a[0]) * e.U[0] + (p[1] - e.a[1]) * e.U[1]; if (t > 0.01 && t < e.l - 0.01) ts.push(t); }
    ts.sort((a, b) => a - b); const at = (t, w = 0) => [e.a[0] + e.U[0] * t + e.N[0] * w, e.a[1] + e.U[1] * t + e.N[1] * w];
    for (let i = 0; i + 1 < ts.length; i++) { if (ts[i + 1] - ts[i] < 0.01) continue; const [t0, t1] = [ts[i], ts[i + 1]], a = at(t0), b = at(t1), c = at(t1, -0.3), d = at(t0, -0.3), ha = hp(at(t0, -0.02)) + e.og, hb = hp(at(t1, -0.02)) + e.og, y0 = y - 0.05;
      const q = (p, h) => [p[0], h, p[1]], uv = [[t0, y0], [t1, y0], [t1, hb], [t0, ha]];
      B.quad(szczytRola, [q(a, y0), q(b, y0), q(b, hb), q(a, ha)], [e.N[0], 0, e.N[1]], uv); if (e.og) { B.quad(szczytRola, [q(d, y0), q(c, y0), q(c, hb), q(d, ha)], [-e.N[0], 0, -e.N[1]], uv); B.quad('blacha', [q(a, ha), q(b, hb), q(c, hb), q(d, ha)], [0, 1, 0]); } }
  }
  return { polacie, h: (x, z) => hp([x, z]), szczyt: y + H, wysokoscNad: H };
}

export function komin(B, x, z, y0, y1, U, los, dl = 0.9 + los() * 0.8, sz = 1) {
  const R = new Rama([x - U[0] * dl / 2, z - U[1] * dl / 2], U, y0, dl, y1 - y0), h = y1 - y0;
  R.klocek(B, 'komin', 0, dl, 0, h, -0.25, 0.25, { tyl: true, dol: false }); if (sz) R.klocek(B, 'komin', -0.07, dl + 0.07, h - 0.24, h - 0.1, -0.32, 0.32, { tyl: true }); R.klocek(B, 'komin', -0.03, dl + 0.03, h - 0.1, h, -0.28, 0.28, { tyl: true });
  const n = Math.max(1, Math.round(dl / 0.42)); for (let i = 0; i < n; i++) B.toczona('ceramika', R.p(dl * (i + 0.5) / n, h, 0), !sz ? [[0.11, 0], [0.11, 0.38]] : [[0.11, 0], [0.09, 0.3], [0.12, 0.33], [0.12, 0.4], [0.07, 0.4]], sz ? 8 : 5);
}

/** Lukarna na połaci: R = rama z v=0 na wysokości parapetu lukarny, w=0 na licu; glebokosc do wtopienia w połać. */
export function lukarna(B, R, c, v, w, g, los, { s = 1.25, h = 1.5 } = {}) {
  const a = c - s / 2, b = c + s / 2, o = { u0: c - s * 0.33, u1: c + s * 0.33, v0: v + 0.3, v1: v + h - 0.12, typ: 'pelny' }, r = 0.45;
  const Q = Object.create(R); Q.p = (x, y, z = 0) => R.p(x, y, z + w);
  Q.plyta(B, 'tynk', [[a, v - 0.3], [b, v - 0.3], [b, v + h], [c, v + h + r], [a, v + h]], [[[o.u0, o.v0], [o.u0, o.v1 - 0.4], [c - s * 0.23, o.v1 - 0.1], [c, o.v1], [c + s * 0.23, o.v1 - 0.1], [o.u1, o.v1 - 0.4], [o.u1, o.v0]]]);
  Q.quad(B, 'szyba', [[o.u0 - 0.1, o.v0 - 0.1, -0.1], [o.u1 + 0.1, o.v0 - 0.1, -0.1], [o.u1 + 0.1, o.v1 + 0.1, -0.1], [o.u0 - 0.1, o.v1 + 0.1, -0.1]], [0, 0.03, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  Q.klocek(B, 'stolarka', c - 0.03, c + 0.03, o.v0, o.v1, -0.1, -0.04); Q.klocek(B, 'stolarka', o.u0, o.u1, v + h * 0.62, v + h * 0.62 + 0.05, -0.1, -0.04);
  D.opaska(B, Q, { ...o }, D.PROFIL.pasek);
  for (const [u, z] of [[a, -1], [b, 1]]) Q.quad(B, 'blacha', [[u, v - 0.3, 0], [u, v - 0.3, -g], [u, v + h, -g], [u, v + h, 0]], [z, 0, 0]);
  const e = 0.14; for (const [u, z] of [[a, -1], [b, 1]]) Q.quad(B, 'dach', [[u + z * e, v + h - e * 0.7, e], [u + z * e, v + h - e * 0.7, -g], [c, v + h + r + 0.05, -g], [c, v + h + r + 0.05, e]], [z * r, s / 2, 0]);
  D.PROFIL.pasek && Q.listwa(B, 'opaska', [[a - e, v + h - e * 0.7], [c, v + h + r + 0.02], [b + e, v + h - e * 0.7]], [[-0.14, 0], [-0.12, 0.08], [-0.03, 0.14], [0.02, 0.14], [0.03, 0]], {});
}

/** Maszt kratownicowy z odciągami. */
export function maszt(B, p, h, s = 0.35) {
  const n = Math.round(h / 0.9), q = (i, j) => { const t = 1 - 0.55 * i / n, f = j / 3 * TAU; return [p[0] + Math.cos(f) * s * t, p[1] + h * i / n, p[2] + Math.sin(f) * s * t]; };
  for (let j = 0; j < 3; j++) { B.rura('stal', [q(0, j), q(n, j)], 0.028, 5); for (let i = 0; i < n; i++) { B.rura('stal', [q(i, j), q(i + 1, (j + 1) % 3)], 0.013, 3, { konce: false }); B.rura('stal', [q(i, j), q(i, (j + 1) % 3)], 0.013, 3, { konce: false }); } }
  B.rura('stal', [[p[0], p[1] + h, p[2]], [p[0], p[1] + h * 1.35, p[2]]], (t) => 0.03 * (1 - t * 0.7), 5); B.kula('lampa', [p[0], p[1] + h * 1.35, p[2]], 0.07, 0.07, 0.07, 6);
  for (const [y, r] of [[0.82, 0.32], [0.66, 0.24]]) { const f = y * 9, c = [p[0] + Math.cos(f) * s, p[1] + h * y, p[2] + Math.sin(f) * s]; B.rura('nadbudowa', [c, plus(c, [Math.cos(f) * 0.12, 0, Math.sin(f) * 0.12])], r, 10); }
}

/** Oranżeria: żeliwno-szklana hala z kolebkowym dachem wzdłuż elewacji. */
function oranzeria(B, R, a, b, v, z0, z1, hs = 1.7) {
  const c = (z0 + z1) / 2, r = (z1 - z0) / 2, ha = Math.min(r, 2.5), n = 10, m = Math.max(2, Math.round((b - a) / 1.05)), k = (b - a) / m, W = (t) => { const f = Math.PI * t; return [c + Math.cos(f) * r, v + hs + Math.sin(f) * ha]; }, L = Array.from({ length: n + 1 }, (_, i) => W(i / n)), prof = [[z1, v], ...L, [z0, v]];
  R.klocek(B, 'nadbudowa', a, b, v, v + 0.45, z0, z1 + 0.03, { tyl: true });
  for (let i = 0; i <= m; i++) B.rura('kute', prof.map(([w, y]) => R.p(a + k * i, y, w)), i % 3 ? 0.028 : 0.055, 5, { konce: false });
  for (const [w, y] of [[z1, v + hs], [z0, v + hs], L[2], L[4], L[6], L[8]]) B.rura('kute', [R.p(a, y, w), R.p(b, y, w)], 0.024, 5);
  for (let i = 0; i < m; i++) for (let j = 0; j + 1 < prof.length; j++) { const [w0, y0] = prof[j], [w1, y1] = prof[j + 1]; B.d[1] = (i * 131 + j * 37) % 1000; R.quad(B, 'szyba', [[a + k * i, y0, w0], [a + k * (i + 1), y0, w0], [a + k * (i + 1), y1, w1], [a + k * i, y1, w1]], [((i * 7 + j * 3) % 5 - 2) * 0.012, w0 - w1, y1 - y0], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  for (const [u, z] of [[a, -1], [b, 1]]) { // czoło: wachlarz i drzwi
    const p = prof.map(([w, y]) => R.p(u, y, w)); B.wielokat('szyba', p, R.n(z, 0, 0), (q) => [(q[1] - v - R.y0) / (hs + ha), 0.5]); const s = R.p(u, v + hs, c); for (let i = 1; i < 6; i++) { const [w, y] = W(i / 6); B.rura('kute', [s, R.p(u + z * 0.01, y, w)], 0.02, 4); } B.rura('kute', [R.p(u, v + hs, z1), R.p(u, v + hs, z0)], 0.03, 5); for (const w of [c - 0.5, c + 0.5]) B.rura('kute', [R.p(u, v, w), R.p(u, v + hs, w)], 0.03, 5);
    const l = []; for (let i = 0; i <= 12; i++) { const f = Math.PI * i / 12; l.push(R.p(u + z * 0.02, v + hs + Math.sin(f) * ha * 0.45, c + Math.cos(f) * r * 0.45)); } B.rura('kute', l, 0.025, 5);
  }
  for (let i = 0; i <= m; i += 1) { const p = R.p(a + k * i, v + hs + ha, c); B.toczona('zloto', p, [[0.05, 0], [0.03, 0.08], [0.06, 0.16], [0.015, 0.26], [0, 0.42]], 5); }
  return hs + ha;
}

/** Wieżyczka ośmioboczna z hełmem: r = promień, h = wysokość ścian. */
export function wiezyczka(B, p, r, h, faza = 0) {
  const ap = r * Math.cos(Math.PI / 8), s = 2 * r * Math.sin(Math.PI / 8), tg = Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i++) { const f = faza + i / 8 * TAU, N = [Math.cos(f), Math.sin(f)], K = [N[1], -N[0]], R = new Rama([p[0] + N[0] * ap - K[0] * s / 2, p[2] + N[1] * ap - K[1] * s / 2], K, p[1], s, h), o = { u0: s * 0.2, u1: s * 0.8, v0: h * 0.28, v1: h * 0.84, typ: 'pelny' }; B.d[1] = i * 120;
    R.plyta(B, 'nadbudowa', [[0, 0], [s, 0], [s, h], [0, h]], [sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, 'pelny', 8)]); R.oscieze(B, 'nadbudowa', sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, 'pelny', 8), 0, -0.12); D.stolarka(B, R, o, { gl: 0.12, r: 0.045, slemie: 0.62, los: () => ((i * 37 + p[0] * 13) % 10) / 10 }); D.opaska(B, R, o, D.PROFIL.pasek, 'gzyms');
    R.listwa(B, 'gzyms', [[0, h - 0.12], [s, h - 0.12]], D.PROFIL.gzymsik.map(([a, b]) => [a * 1.2, b * 1.4]), { ukos: [tg, tg] }); R.listwa(B, 'gzyms', [[0, h * 0.18], [s, h * 0.18]], D.PROFIL.pasek, { ukos: [tg, tg] }); }
  B.toczona('miedz', [p[0], p[1] + h + 0.15, p[2]], [[r * 1.18, 0], [r * 1.1, 0.12], [r * 1.02, r * 0.3], [r * 0.98, r * 0.55], [r * 0.82, r * 0.9], [r * 0.52, r * 1.2], [r * 0.24, r * 1.42], [r * 0.14, r * 1.75], [r * 0.2, r * 1.95], [r * 0.18, r * 2.15], [r * 0.05, r * 2.4], [0.02, r * 3.4], [0, r * 3.45]], 8, { faza: faza + Math.PI / 8, plaska: true });
  B.kula('zloto', [p[0], p[1] + h + 0.15 + r * 2.6, p[2]], r * 0.1, r * 0.1, r * 0.1, 8);
  return h + r * 3.6;
}

/**
 * Nadbudowa ponad gzymsem na stalowym ruszcie. R = rama frontu, v0 = poziom pomostu (nad dachem), gl = głębokość budynku.
 * typy: lista pięter od dołu: 'skrzynia' (stalowa kamienica z arkadą), 'oranzeria', 'taras' (pergola z ogrodem), 'wieza' (wieżyczka na rogu, bez piętra).
 */
export function nadbudowa(B, R, v0, gl, los, { pietra = 2, typy = null, wysun = 0.5, u0 = 0.6, u1 = R.W - 0.6, vd = v0 - 2.5, maszty = 1, z1: zp = -1.1, wieza = null } = {}) {
  const lista = typy ?? Array.from({ length: pietra }, (_, i) => (i < pietra - 1 ? 'skrzynia' : los() < 0.55 ? 'oranzeria' : los() < 0.5 ? 'taras' : 'skrzynia')), h = 2.95; let a = u0, b = u1, z1 = zp, z0 = Math.min(zp - 3.2, -Math.min(gl - 1, 7.2)), v = v0; const opis = [];
  // ruszt: słupy, kratownica podłużna i zastrzały
  const n = Math.max(2, Math.round((b - a) / 2.6)), kk = (b - a) / n; for (let i = 0; i <= n; i++) for (const w of [z1 - 0.2, z0 + 0.3]) { R.klocek(B, 'stal', a + kk * i - 0.07, a + kk * i + 0.07, vd, v0, w - 0.07, w + 0.07, { tyl: true }); }
  for (let i = 0; i < n; i++) { const l = []; for (let j = 0; j <= 8; j++) { const f = Math.PI * j / 8; l.push(R.p(a + kk * (i + 0.5) - Math.cos(f) * kk / 2, v0 - 0.75 + Math.sin(f) * 0.42, z1 - 0.2)); } B.rura('stal', l, 0.045, 5); for (const q of [-1, 1]) B.toczona('stal', R.p(a + kk * (i + 0.5 + q * 0.42), v0 - 0.42, z1 - 0.2), [[0.0, 0], [0.09, 0.0], [0.09, 0.12], [0, 0.12]], 8); }
  lista.forEach((typ, p) => {
    if (b - a < 2.4) return; const front = p ? z1 : Math.max(z1, wysun), W = b - a, wys = typ === 'oranzeria' ? 1.7 + Math.min((z1 - z0) / 2, 2.5) : typ === 'taras' ? 2.7 : h;
    R.klocek(B, 'pomost', a - 0.3, b + 0.3, v - 0.2, v, z0, front + 0.7, { tyl: true }); R.listwa(B, 'stal', [[a - 0.34, v - 0.32], [b + 0.34, v - 0.32]], [[0, -0.2], [0, 0.04], [0.05, 0.1], [0.1, 0.05], [0.2, 0.05], [0.25, 0.12], [0.32, 0.12], [0.32, -0.2]], { w0: front + 0.66 });
    const m0 = Math.max(2, Math.round(W / 1.9)); for (let i = 0; i <= m0; i++) { const u = a + W * i / m0, q = front + 0.62, w = p ? front - 0.3 : Math.min(z1 - 0.1, front - 0.6), l = []; for (let j = 0; j <= 7; j++) { const f = j / 7 * Math.PI / 2; l.push([w + (q - w) * Math.sin(f), v - 0.3 - Math.min(1.5, q - w) * (1 - (1 - Math.cos(f)))]); } R.wycinanka(B, 'stal', [[w, v - 0.2], [q, v - 0.2], [q, v - 0.32], ...l.slice().reverse().slice(1, -1).map(([x, y]) => [x, Math.min(v - 0.32, y)]), [w, v - 0.3 - Math.min(1.5, q - w)]], u - 0.04, u + 0.04); }
    if (typ === 'oranzeria') oranzeria(B, R, a, b, v, z0 + 0.2, front, 1.7);
    else if (typ === 'taras') {
      for (let i = 0; i <= m0; i++) for (const w of [front - 0.2, (front + z0) / 2]) { const u = a + W * i / m0; B.toczona('kute', R.p(u, v, w), [[0.09, 0], [0.05, 0.1], [0.045, 2.3], [0.09, 2.42]], 7); }
      for (let i = 0, q = Math.round(W / 0.45); i <= q; i++) R.klocek(B, 'drewno', a - 0.2 + (W + 0.4) * i / q - 0.03, a - 0.2 + (W + 0.4) * i / q + 0.03, v + 2.55, v + 2.67, (front + z0) / 2 - 0.4, front + 0.25, { tyl: true }); for (const w of [front - 0.2, (front + z0) / 2]) R.klocek(B, 'drewno', a - 0.3, b + 0.3, v + 2.42, v + 2.55, w - 0.05, w + 0.05, { tyl: true });
      for (let i = 0; i < W * 26; i++) { const c = R.p(a + los() * W, v + 2.5 + los() * 0.35 - (los() < 0.35 ? los() * 1.3 : 0), front + 0.2 - los() * 2.4), s = 0.09 + los() * 0.09, f = los() * TAU; B.d[1] = Math.round(los() * 1000); B.quad('zielen', [[c[0] - Math.cos(f) * s, c[1], c[2] - Math.sin(f) * s], [c[0], c[1] - s * 0.6, c[2] + 0.02], [c[0] + Math.cos(f) * s, c[1], c[2] + Math.sin(f) * s], [c[0], c[1] + s * 0.6, c[2] + 0.02]], [los() - 0.5, 0.6, los() - 0.2], [[0, 0.5], [0.5, 0], [1, 0.5], [0.5, 1]]); }
    } else {
      const Q = Object.create(R); Q.p = (x, y, w = 0) => R.p(x, y, w + front); const m = Math.max(2, Math.round(W / 1.45)), k = W / m, o = Array.from({ length: m }, (_, i) => ({ u0: a + k * i + 0.2, u1: a + k * (i + 1) - 0.2, v0: v + (i % 3 === 1 ? 0.1 : 0.75), v1: v + h - 0.5, typ: 'pelny' }));
      Q.plyta(B, 'nadbudowa', [[a, v], [b, v], [b, v + h], [a, v + h]], o.map((q) => sciezkaOtworu(q.u0, q.u1, q.v0, q.v1, 'pelny', 8)));
      for (const q of o) { B.d[1] = Math.round(los() * 1000); Q.oscieze(B, 'nadbudowa', sciezkaOtworu(q.u0, q.u1, q.v0, q.v1, 'pelny', 8), 0, -0.14); D.stolarka(B, Q, q, { gl: 0.14, r: 0.05, slemie: 0.66, slupki: 1, los }); Q.listwa(B, 'gzyms', sciezkaOtworu(q.u0, q.u1, q.v1 - (q.u1 - q.u0) / 2, q.v1, 'pelny', 8), [[0, 0], [0, 0.05], [0.06, 0.07], [0.1, 0.03], [0.1, 0]]); }
      for (let i = 0; i <= m; i++) { const u = a + k * i; Q.klocek(B, 'stal', u - 0.06, u + 0.06, v, v + h - 0.28, 0, 0.09, { dol: false }); if (D.szczegol()) for (let j = 0; j < 7; j++) Q.klocek(B, 'stal', u - 0.025, u + 0.025, v + 0.2 + j * 0.36, v + 0.25 + j * 0.36, 0.09, 0.11); }
      Q.listwa(B, 'gzyms', [[a - 0.1, v + h - 0.3], [b + 0.1, v + h - 0.3]], D.PROFIL.kordon.map(([x, y]) => [x * 0.9, y * 1.2]));
      for (const [u, z] of [[a, -1], [b, 1]]) { const S = new Rama([R.p(u, 0, z < 0 ? z0 : front)[0], R.p(u, 0, z < 0 ? z0 : front)[2]], [R.N[0] * -z, R.N[1] * -z], R.y0 + v, front - z0, h), mm = Math.max(1, Math.round((front - z0) / 1.7)), kq = (front - z0) / mm, oo = Array.from({ length: mm }, (_, i) => ({ u0: kq * i + 0.35, u1: kq * (i + 1) - 0.35, v0: 0.75, v1: h - 0.5, typ: 'pelny' })); S.plyta(B, 'nadbudowa', [[0, 0], [front - z0, 0], [front - z0, h], [0, h]], oo.map((q) => sciezkaOtworu(q.u0, q.u1, q.v0, q.v1, 'pelny', 8))); for (const q of oo) { S.oscieze(B, 'nadbudowa', sciezkaOtworu(q.u0, q.u1, q.v0, q.v1, 'pelny', 8), 0, -0.14); D.stolarka(B, S, q, { gl: 0.14, r: 0.05, slemie: 0.66, los }); } for (let i = 0; i <= mm; i++) S.klocek(B, 'stal', kq * i - 0.05, kq * i + 0.05, 0, h, 0, 0.07, { dol: false }); S.listwa(B, 'gzyms', [[0, h - 0.3], [front - z0, h - 0.3]], D.PROFIL.kordon.map(([x, y]) => [x * 0.9, y * 1.2])); }
      R.quad(B, 'nadbudowa', [[a, v, z0], [b, v, z0], [b, v + h, z0], [a, v + h, z0]], [0, 0, -1]);
      if (p === lista.length - 1) { const s = 1.1, c = (front + z0) / 2; for (const z of [-1, 1]) { const e = z > 0 ? front + 0.3 : z0 - 0.3; R.quad(B, 'miedz', [[a - 0.25, v + h, e], [b + 0.25, v + h, e], [b + 0.25, v + h + s, c], [a - 0.25, v + h + s, c]], [0, 1, z * s / Math.abs(e - c)]); for (let u = a - 0.2; u <= b + 0.2; u += 0.55) B.rura('miedz', [R.p(u, v + h + 0.02, e), R.p(u, v + h + s + 0.02, c)], 0.025, 3, { konce: false }); } for (const [u, z] of [[a, -1], [b, 1]]) B.wielokat('nadbudowa', [R.p(u, v + h, front), R.p(u, v + h, z0), R.p(u, v + h + s * 0.94, c)], R.n(z, 0, 0)); }
      else R.klocek(B, 'pomost', a - 0.2, b + 0.2, v + h - 0.02, v + h + 0.14, z0 - 0.1, front + 0.1, { tyl: true });
    }
    // kuta poręcz pomostu
    const y = v, w = front + 0.62; D.balustradaKuta(B, R, [[a - 0.24, front - 0.1], [a - 0.24, w], [b + 0.24, w], [b + 0.24, front - 0.1]], y, { h: 0.95, krok: 0.24, brzuch: 0 });
    opis.push({ typ, u0: a, u1: b, v0: v, v1: v + wys, w: front }); v += wys + (typ === 'skrzynia' ? 0.45 : 0.3);
    if (p < lista.length - 1) { const ub = (b - a) * (0.2 + los() * 0.2); if (los() < 0.5) a += ub; else b -= ub; z1 = Math.min(z1, front) - 0.7; }
  });
  const ost = opis.at(-1); if (wieza !== null) { const u = wieza; wiezyczka(B, R.p(u, v0, zp - 1.1), 1.25, 5.2, Math.atan2(R.N[1], R.N[0])); }
  if (maszty && ost) maszt(B, R.p(ost.typ === 'oranzeria' ? ost.u1 + 0.9 : ost.u0 + (ost.u1 - ost.u0) * 0.8, ost.typ === 'oranzeria' ? ost.v0 - 0.3 : ost.v1 + 0.2, z0 + 1), 5 + los() * 4, 0.3);
  if (los() < 0.6 && opis.length) { const t = R.p(opis[0].u0 + 0.9, opis.length > 1 ? opis[1].v0 : ost.v1 - 0.3, z0 + 1.2); B.toczona('zbiornik', t, [[0, 0.35], [0.85, 0.35], [0.85, 0.45], [0.8, 0.5], [0.8, 1.7], [0.87, 1.75], [0.87, 1.82], [0.36, 2.25], [0.08, 2.35], [0, 2.5]], 14); }
  return { pietra: opis, wierzch: v };
}
