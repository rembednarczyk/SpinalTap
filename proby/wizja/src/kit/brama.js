// Brama Krakowska: przedbramie z blankami, ceglana wieża z zendrówką, biały ośmiobok z zegarami, barokowy hełm z latarnią.
// Położenie i rzut z danych (r7224409, w617597407, w617878341). Wysokości ośmioboku i hełmu wydłużone względem danych gry do proporcji ze zdjęć: całość ok. 40 m.
import { Rama, TAU, sciezkaOtworu, losuj } from './geo.js';
import * as D from './detal.js';

const U = [0.405, 0.914], A = [0.914, -0.405]; // U: w prawo patrząc na wschód (południe), A: na wschód przez przejazd
export const BRAMA = { srodek: [477.6, 88.95], U, A, szer: 11.1, glWiezy: 10.4, przedbramie: { szer: 9.9, gl: 11, wys: 10.6 }, wieza: 19.5, osmiobok: 28.4, helm: 41 };

function mury(B, C, w, g, y0, y1, otw, rola) { // cztery lica prostopadłościanu; otw[i] = lista otworów i-tego lica
  const lica = []; const os = [[A, -1], [U, 1], [A, 1], [U, -1]];
  os.forEach(([d, z], i) => { const N = [d[0] * z, d[1] * z], K = [N[1], -N[0]], W = i % 2 ? g : w, pol = i % 2 ? w / 2 : g / 2; const R = new Rama([C[0] + N[0] * pol - K[0] * W / 2, C[1] + N[1] * pol - K[1] * W / 2], K, y0, W, y1 - y0); R.plyta(B, rola, [[0, -1.5], [W, -1.5], [W, y1 - y0], [0, y1 - y0]], (otw[i] ?? []).map((o) => (o.sc ?? sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, o.typ, 16)))); lica.push(R); });
  return lica; // [zachód, południe, wschód, północ]
}
const blanki = (B, R, v, { gr = 0.7, m = 1.15, p = 1.85, h = 1.25, rola = 'cegla' } = {}) => { const n = Math.round(R.W / p), k = (R.W - m) / Math.max(1, n - 1); R.klocek(B, rola, 0, R.W, v, v + 0.55, -gr, 0.06, { tyl: true }); R.listwa(B, 'kamien', [[0, v], [R.W, v]], D.PROFIL.kordon.map(([a, b]) => [a * 0.6, b * 0.7])); for (let i = 0; i < n; i++) { const a = k * i; R.klocek(B, rola, a, a + m, v + 0.55, v + 0.55 + h, -gr, 0.06, { tyl: true }); R.relief(B, 'kamien', [[a - 0.07, v + 0.55 + h], [a + m + 0.07, v + 0.55 + h], [a + m / 2, v + 0.55 + h + 0.34]], -gr - 0.05, 0.12); R.plyta(B, 'kamien', [[a - 0.07, v + 0.55 + h], [a + m + 0.07, v + 0.55 + h], [a + m / 2, v + 0.55 + h + 0.34]], [], -gr - 0.05, -1); } };
/** Romby z ciemnej, wystającej o centymetr cegły. */
function zendrowka(B, R, v0, v1, omin = []) { const kr = 1.5, c = 0.27, h = 0.08; for (let v = v0; v < v1; v += h + 0.012) { const f = ((v - v0) / (kr * 1.35)) % 1, d = f < 0.5 ? f * 2 : 2 - f * 2; for (let i = 0; i * kr < R.W + kr; i++) for (const z of [-1, 1]) { const u = i * kr + z * d * kr / 2; if (u < 0.4 || u > R.W - 0.4 || omin.some((o) => u > o[0] - 0.2 && u < o[1] + 0.2 && v > o[2] - 0.2 && v < o[3] + 0.2)) continue; R.quad(B, 'zendrowka', [[u - c / 2, v, 0.012], [u + c / 2, v, 0.012], [u + c / 2, v + h, 0.012], [u - c / 2, v + h, 0.012]], [0, 0, 1]); } } }

export function brama(B, teren, bud = 900) {
  const los = losuj(77), { srodek: S, szer: W, glWiezy: G, przedbramie: P } = BRAMA, y = teren(464, 97) - 0.05, pr = 3.7, ph = 4.7; B.dane(bud, 0.5, 0, 0);
  const luk = (R) => ({ u0: R / 2 - pr / 2, u1: R / 2 + pr / 2, v0: 0, v1: ph, typ: 'ostry' });
  // --- przedbramie ---
  const C = [S[0] - A[0] * (G / 2 + P.gl / 2), S[1] - A[1] * (G / 2 + P.gl / 2)], okPB = { u0: P.szer / 2 - 0.62, u1: P.szer / 2 + 0.62, v0: 6.1, v1: 8.4, typ: 'pelny' }, strz = [-3.3, 3.3].map((d) => ({ u0: P.szer / 2 + d - 0.22, u1: P.szer / 2 + d + 0.22, v0: 6.2, v1: 7.7, typ: 'ostry' }));
  const boczne = Array.from({ length: 3 }, (_, i) => ({ u0: 1.9 + i * 3, u1: 2.7 + i * 3, v0: 5.4, v1: 7.4, typ: 'odcinek' }));
  const pb = mury(B, C, P.szer, P.gl, y, y + P.wys, [[luk(P.szer), okPB, ...strz], boczne, [luk(P.szer)], boczne], 'cegla');
  const F = pb[0], lp = luk(P.szer);
  for (const [r, o] of [[0, 0], [0.34, 0.16], [0.68, 0.28]]) { const q = { u0: lp.u0 - r, u1: lp.u1 + r, v0: 0, v1: lp.v1 + r, typ: 'ostry' }; F.listwa(B, r === 0.68 ? 'kamien' : 'cegla', sciezkaOtworu(q.u0, q.u1, q.v0, q.v1, 'ostry', 16), [[0, 0], [0, 0.1 + o * 0.5], [0.05, 0.14 + o], [0.24, 0.14 + o], [0.3, 0.08 + o], [0.32, 0]]); }
  // nisza na obraz: malowidło jest polem do wypełnienia, w środku tylko płyta
  F.oscieze(B, 'oscieze', sciezkaOtworu(okPB.u0, okPB.u1, okPB.v0, okPB.v1, 'pelny'), 0, -0.45); F.plyta(B, 'pole', sciezkaOtworu(okPB.u0, okPB.u1, okPB.v0, okPB.v1, 'pelny'), [], -0.45); D.opaska(B, F, okPB, D.PROFIL.opaskaGruba, 'kamien'); D.podokiennik(B, F, okPB.u0, okPB.u1, okPB.v0);
  for (const o of strz) { F.oscieze(B, 'oscieze', sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, 'ostry'), 0, -0.4, true); F.plyta(B, 'szyba', sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, 'ostry'), [], -0.4); D.opaska(B, F, o, D.PROFIL.opaska, 'kamien'); }
  for (let i = 0; i < 6; i++) { const c = P.szer * (i + 0.5) / 6; F.listwa(B, 'cegla', [[c - 0.5, 9], [c - 0.5, 9.9], [c + 0.5, 9.9], [c + 0.5, 9]], [[0, 0], [0, 0.07], [0.08, 0.07], [0.08, 0]], { zamknieta: true }); F.plyta(B, 'pole', [[c - 0.5, 9], [c + 0.5, 9], [c + 0.5, 9.9], [c - 0.5, 9.9]], [], 0.02); }
  zendrowka(B, F, 5.2, 8.9, [[lp.u0 - 0.9, lp.u1 + 0.9, 0, 5.9], [okPB.u0 - 0.3, okPB.u1 + 0.3, 5.8, 8.8], ...strz.map((o) => [o.u0 - 0.2, o.u1 + 0.2, o.v0, o.v1])]);
  for (const R of [pb[1], pb[3]]) { for (const o of boczne) { R.oscieze(B, 'oscieze', sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, o.typ), 0, -0.35, true); D.stolarka(B, R, o, { gl: 0.35, los }); D.opaska(B, R, o, D.PROFIL.opaska, 'kamien'); } zendrowka(B, R, 1.2, 9.6, boczne.map((o) => [o.u0 - 0.2, o.u1 + 0.2, o.v0, o.v1])); }
  for (const R of [pb[0], pb[1], pb[3]]) { blanki(B, R, P.wys - 0.2); R.klocek(B, 'kamien', -0.1, R.W + 0.1, -1.5, 0.7, 0, 0.12, { faza: 0.04, prawo: true }); }
  if (pb[0]) for (const u of [0.55, P.szer - 0.55]) { // przypory z kamiennymi daszkami
    let g = 1.35; for (const [a, b] of [[-1.5, 3], [3, 6.2]]) { F.klocek(B, 'cegla', u - 0.6, u + 0.6, a, b, 0, g); F.wycinanka(B, 'kamien', [[0, b], [g + 0.08, b], [g + 0.08, b + 0.08], [g - 0.62, b + 0.7], [0, b + 0.7]], u - 0.66, u + 0.66); g -= 0.62; } }
  B.wielokat('dach', [[0, 0], [P.szer, 0], [P.szer, -P.gl], [0, -P.gl]].map(([u, w]) => F.p(u, P.wys - 0.1, w)), [0, 1, 0]);
  // --- wieża ---
  const hw = BRAMA.wieza, okW = (u, v, s = 0.5, h = 1.5) => ({ u0: u - s, u1: u + s, v0: v, v1: v + h, typ: 'odcinek' }), front = [okW(W / 2, 12.2, 0.6, 1.9), okW(W / 2 - 3.3, 15.4), okW(W / 2, 15.4, 0.6, 1.9), okW(W / 2 + 3.3, 15.4)], bok = [okW(G * 0.3, 8.5), okW(G * 0.7, 8.5), okW(G * 0.3, 12), okW(G * 0.7, 12), okW(G / 2, 15.4, 0.6, 1.9)];
  const lt = { ...luk(W) }, wi = mury(B, S, W, G, y, y + hw, [[lt, ...front], bok, [lt, ...front, okW(W / 2 - 3.3, 8), okW(W / 2 + 3.3, 8)], bok], 'cegla');
  wi.forEach((R, i) => {
    const o = i % 2 ? bok : i ? [...front, okW(W / 2 - 3.3, 8), okW(W / 2 + 3.3, 8)] : front;
    for (const q of o) { R.oscieze(B, 'oscieze', sciezkaOtworu(q.u0, q.u1, q.v0, q.v1, q.typ), 0, -0.4, true); D.stolarka(B, R, q, { gl: 0.4, los, szprosy: true }); D.opaska(B, R, q, D.PROFIL.opaska, 'kamien'); D.podokiennik(B, R, q.u0, q.u1, q.v0); }
    zendrowka(B, R, i ? 1.4 : P.wys + 1.4, hw - 1.7, [...o.map((q) => [q.u0 - 0.2, q.u1 + 0.2, q.v0 - 0.1, q.v1 + 0.2]), [lt.u0 - 0.5, lt.u1 + 0.5, 0, 5.4]]);
    for (const a of [0, R.W - 0.7]) for (let j = 0, m = 22; j < m; j++) R.klocek(B, 'kamien', a ? a + (j % 2) * 0.25 : a, a ? R.W + 0.05 : a + 0.7 - (j % 2) * 0.25, hw * j / m + 0.02, hw * (j + 1) / m - 0.02, 0, 0.05, { faza: 0.02 });
    R.listwa(B, 'gzyms', [[0, 11.2], [R.W, 11.2]], D.PROFIL.kordon, { ukos: [1, 1] }); D.gzymsWienczacy(B, R, 0, R.W, hw - 1.0, { skala: 1.4, ukos: [1, 1], modul: 0.6 });
    D.balustradaTralkowa(B, R, 0.2, R.W - 0.2, hw, 0.35, 1.05, { slupy: 4, rola: 'kamien' });
    for (const a of [0.15, R.W - 0.15]) B.toczona('kamien', R.p(a, hw + 1.0, 0.3), [[0.24, 0], [0.24, 0.1], [0.1, 0.16], [0.22, 0.4], [0.26, 0.62], [0.16, 0.86], [0.05, 0.96], [0.03, 1.5], [0, 1.55]], 10);
  });
  B.wielokat('dach', [[0, 0], [W, 0], [W, -G], [0, -G]].map(([u, w]) => wi[0].p(u, hw + 0.02, w)), [0, 1, 0]);
  // przejazd: sklepienie ostrołukowe przez całą długość
  const dlg = P.gl + G, sc = sciezkaOtworu(lp.u0, lp.u1, -0.6, lp.v1, 'ostry', 16); F.oscieze(B, 'cegla', sc, 0, -dlg); for (let w = -1.8; w > -dlg; w -= 2.6) F.listwa(B, 'kamien', sc, [[0, -0.16], [0, 0.16], [-0.12, 0.12], [-0.16, 0], [-0.12, -0.12]], { zamknieta: false, w0: w });
  // --- ośmiobok ---
  const r = 4.35, ap = r * Math.cos(Math.PI / 8), sb = 2 * r * Math.sin(Math.PI / 8), yo = y + hw, ho = BRAMA.osmiobok - hw, zegary = [], f0 = Math.atan2(-A[1], -A[0]);
  for (let i = 0; i < 8; i++) {
    const f = f0 + i / 8 * TAU, N = [Math.cos(f), Math.sin(f)], K = [N[1], -N[0]], R = new Rama([S[0] + N[0] * ap - K[0] * sb / 2, S[1] + N[1] * ap - K[1] * sb / 2], K, yo, sb, ho), c = sb / 2, tg = Math.tan(Math.PI / 8), o1 = { u0: c - 0.55, u1: c + 0.55, v0: 1.5, v1: 3.9, typ: 'pelny' }, zeg = i % 2 === 0; B.dane(bud, los(), 5, i);
    const o2 = zeg ? null : { u0: c - 0.42, u1: c + 0.42, v0: 5.4, v1: 7, typ: 'pelny' }, ot = [o1, o2].filter(Boolean);
    R.plyta(B, 'tynk', [[0, 0], [sb, 0], [sb, ho], [0, ho]], ot.map((o) => sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, o.typ)));
    for (const o of ot) { R.oscieze(B, 'oscieze', sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, o.typ), 0, -0.3); D.stolarka(B, R, o, { gl: 0.3, los }); D.opaska(B, R, o, D.PROFIL.opaska); D.zwornik(B, R, c, o.v1, 0.36); D.podokiennik(B, R, o.u0, o.u1, o.v0); }
    R.klocek(B, 'cokol', 0, sb, 0, 0.8, 0, 0.12); R.listwa(B, 'gzyms', [[0, 0.8], [sb, 0.8]], D.PROFIL.gzymsik, { ukos: [tg, tg] }); R.listwa(B, 'gzyms', [[0, 4.55], [sb, 4.55]], D.PROFIL.kordon, { ukos: [tg, tg] });
    for (const [a, z] of [[0.02, 1], [sb - 0.02, -1]]) for (const [v0, v1] of [[1.04, 4.55], [4.92, ho - 1.05]]) D.pilaster(B, R, a + z * 0.22, 0.4, v0, v1, { glowica: 'jonska' });
    D.gzymsWienczacy(B, R, 0, sb, ho - 1.05, { skala: 1.35, ukos: [tg, tg], modul: 0.5 });
    if (zeg) { // tarcza zegara
      const v = 6.15, rr = 1.05, kr = (q, n = 28) => Array.from({ length: n }, (_, j) => [c + Math.cos(-j / n * TAU) * q, v + Math.sin(-j / n * TAU) * q]); R.listwa(B, 'zloto', kr(rr), [[0, 0], [0, 0.12], [0.05, 0.18], [0.14, 0.18], [0.19, 0.08], [0.19, 0]], { zamknieta: true }); R.plyta(B, 'tarcza', kr(rr), [], 0.06);
      for (let h = 0; h < 12; h++) { const a = h / 12 * TAU, d = [Math.sin(a), Math.cos(a)], n = [d[1], -d[0]], g = h % 3 ? 0.03 : 0.055, p = (x, z) => [c + d[0] * x + n[0] * z, v + d[1] * x + n[1] * z]; R.relief(B, 'zloto', [p(0.74, -g), p(0.74, g), p(0.94, g), p(0.94, -g)], 0.06, 0.09); }
      for (const [a, l, g] of [[TAU * 0.92, 0.8, 0.04], [TAU * (10.92 / 12), 0.55, 0.06]]) { const d = [Math.sin(a), Math.cos(a)], n = [d[1], -d[0]], p = (x, z) => [c + d[0] * x + n[0] * z, v + d[1] * x + n[1] * z]; R.relief(B, 'zloto', [p(-0.15, -g), p(-0.15, g), p(l * 0.8, g), p(l, 0), p(l * 0.8, -g)], 0.09, 0.12); }
      zegary.push({ i, srodek: R.p(c, v, 0.13), normalna: R.n(0, 0, 1), macierz: R.macierz(c, v, 0.13), promien: rr });
    }
  }
  // --- hełm: dzwon, latarnia, cebulka, iglica ---
  B.dane(bud, 0.3, 8, 0); const yh = y + BRAMA.osmiobok, oct = { faza: f0 + Math.PI / 8 };
  const dzw = [[r * 1.17, 0], [r * 1.16, 0.12], [r * 1.09, 0.35], [r * 1.0, 0.9], [r * 0.96, 1.5], [r * 0.9, 2.1], [r * 0.79, 2.7], [r * 0.64, 3.25], [r * 0.5, 3.65], [r * 0.4, 3.95], [r * 0.36, 4.3]];
  B.toczona('miedz', [S[0], yh, S[1]], dzw, 8, { ...oct, plaska: true });
  for (let i = 0; i < 8; i++) { const f = f0 + Math.PI / 8 + i / 8 * TAU; B.rura('zebra', dzw.map(([R, h]) => [S[0] + Math.cos(f) * R, yh + h, S[1] + Math.sin(f) * R]), 0.075, 6); }
  for (let i = 0; i < 8; i += 2) { const f = f0 + (i + 1) / 8 * TAU, N = [Math.cos(f), Math.sin(f)], K = [N[1], -N[0]], R = new Rama([S[0] + N[0] * r * 0.94 - K[0], S[1] + N[1] * r * 0.94 - K[1]], K, yh + 0.9, 2, 2), o = Array.from({ length: 16 }, (_, j) => [1 + Math.cos(-j / 16 * TAU) * 0.36, 0.55 + Math.sin(-j / 16 * TAU) * 0.46]); R.listwa(B, 'zebra', o, D.PROFIL.opaska.map(([a, b]) => [a * 0.9, b * 2.2]), { zamknieta: true }); R.plyta(B, 'szyba', o, [], 0.05); R.relief(B, 'miedz', [[0.45, -0.05], [1.55, -0.05], [1.5, 1.05], [1, 1.35], [0.5, 1.05]], -0.9, 0.0); }
  const yl = yh + 4.3, rl = 1.42; B.toczona('gzyms', [S[0], yl, S[1]], [[rl * 1.15, 0], [rl * 1.25, 0.08], [rl * 1.25, 0.26], [rl * 1.05, 0.34], [0, 0.34]], 8, { ...oct, plaska: true });
  for (let i = 0; i < 8; i++) { const f = f0 + Math.PI / 8 + i / 8 * TAU, p = [S[0] + Math.cos(f) * rl * 0.92, yl + 0.34, S[1] + Math.sin(f) * rl * 0.92]; B.toczona('tynk', p, [[0.2, 0], [0.2, 0.12], [0.14, 0.18], [0.125, 1.85], [0.2, 1.95], [0.22, 2.1]], 8);
    const g = f0 + (i + 1) / 8 * TAU, N = [Math.cos(g), Math.sin(g)], K = [N[1], -N[0]], a2 = rl * 0.92 * Math.cos(Math.PI / 8), s2 = 2 * rl * 0.92 * Math.sin(Math.PI / 8), R = new Rama([S[0] + N[0] * a2 - K[0] * s2 / 2, S[1] + N[1] * a2 - K[1] * s2 / 2], K, yl + 0.34, s2, 2.1); const s = sciezkaOtworu(0.12, s2 - 0.12, 0, 1.75, 'pelny', 8); R.plyta(B, 'tynk', [[0, 0], ...s, [s2, 0], [s2, 2.1], [0, 2.1]].filter((p, j) => !(j && j < 1)), [], 0.0); D.zwornik(B, R, s2 / 2, 1.75, 0.22); }
  B.toczona('gzyms', [S[0], yl + 2.4, S[1]], [[rl * 0.9, 0], [rl * 1.0, 0.06], [rl * 1.18, 0.18], [rl * 1.18, 0.3], [rl * 0.95, 0.34]], 8, { ...oct, plaska: true });
  const yc = yl + 2.72; B.toczona('miedz', [S[0], yc, S[1]], [[rl * 1.0, 0], [rl * 0.86, 0.12], [rl * 0.62, 0.35], [rl * 0.52, 0.55], [rl * 0.62, 0.85], [rl * 0.74, 1.15], [rl * 0.72, 1.45], [rl * 0.52, 1.8], [rl * 0.28, 2.1], [rl * 0.13, 2.4], [0.09, 2.9]], 16);
  B.kula('zloto', [S[0], yc + 3.15, S[1]], 0.32, 0.32, 0.32, 14); B.rura('zloto', [[S[0], yc + 3.4, S[1]], [S[0], yc + 5.4, S[1]]], (t) => 0.06 * (1 - t * 0.75), 6);
  { const R = new Rama([S[0], S[1]], K0(), yc + 4.2, 2, 1); R.relief(B, 'zloto', [[0.05, 0], [1.1, 0.05], [0.9, 0.28], [1.15, 0.55], [0.05, 0.6]], -0.015, 0.015); R.plyta(B, 'zloto', [[0.05, 0], [1.1, 0.05], [0.9, 0.28], [1.15, 0.55], [0.05, 0.6]], [], -0.015, -1); }
  const mac = (R, u, v, w) => ({ srodek: R.p(u, v, w), normalna: R.n(0, 0, 1), macierz: R.macierz(u, v, w) });
  return { ...BRAMA, y, wierzch: yc + 5.4, ramaFrontu: F, ramyWiezy: wi, zegary, nisza: { ...mac(F, P.szer / 2, 7.2, -0.44), szer: 1.24, wys: 2.3 }, luk: { ...mac(F, P.szer / 2, 0, 0), szer: pr, wys: ph }, nadPrzedbramiem: { ...mac(wi[0], W / 2, 14, 0.02), szer: W - 1.6, wys: 5 } };
}
const K0 = () => [0.5, 0.866];
