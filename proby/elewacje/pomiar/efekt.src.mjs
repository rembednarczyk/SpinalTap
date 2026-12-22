import './lib.mjs';
import * as THREE from 'three';
import { Sklad, Rama, losuj, sciezkaOtworu } from 'kit/geo.js';
import * as D from 'kit/detal.js';
import { lukarna as lukK, nadbudowa } from 'kit/dachy.js';
import * as O from 'kit/ornament.js';
import * as E from './oszczedne.mjs';
import { lista, klatka, roznica, png } from './raster.mjs';
// Ściana próbna: 9,4 × 13,8 m, 4 osie, 4 kondygnacje jak klinika; na północ od ulicy, lico ku +z.
const W = 9.4, H = 13.8, hp = 4.2, he = 1.24, osie = [1.42, 3.72, 6.0, 8.05], h = (H - he - hp) / 3, sz = 1.05;
const okna = []; for (let f = 0; f < 3; f++) osie.forEach((c, i) => okna.push({ f, i, u0: c - sz / 2, u1: c + sz / 2, v0: hp + f * h + (f ? 0.75 : 0.62), v1: hp + f * h + (f ? 0.75 : 0.62) + (f ? 1.65 : 1.85), typ: 'prosty', zap: [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1][f * 4 + i] }));
const par = [{ u0: 0.75, u1: 2.0, v0: 1.05, v1: 3.1, r: 'szyba' }, { u0: 3.0, u1: 4.5, v0: 0.02, v1: 2.75, r: 'drzwi' }, { u0: 5.05, u1: 6.75, v0: 0.42, v1: 3.1, r: 'witryna' }, { u0: 7.15, u1: 8.85, v0: 0.42, v1: 3.1, r: 'witryna' }];
const R = new Rama([0, 0], [1, 0], 0, W, H), q = (B, r, a, b, c, d, w) => R.quad(B, r, [[a, c, w], [b, c, w], [b, d, w], [a, d, w]], [0, 0, 1]);
const szkla = (B, o, w) => { const r = o.r ?? (o.zap ? 'szybaZ' : 'szyba'); q(B, r, o.u0, o.u1, o.v0, o.v1, w); if (o.r === 'drzwi') return; const c = (o.u0 + o.u1) / 2, t = o.v0 + (o.v1 - o.v0) * 0.66; q(B, 'stolarka', c - 0.035, c + 0.035, o.v0, o.v1, w + 0.004); q(B, 'stolarka', o.u0, o.u1, t - 0.03, t + 0.03, w + 0.004); };
const baza = (B, wciecie = false) => { // dzisiejsza bryła: płaska ściana, malowane okna, cokół, gzyms działowy, dwa stopnie gzymsu, attyka gładka
  const ws = [...okna, ...par]; if (wciecie) { R.plyta(B, 'tynk', [[0, 0], [W, 0], [W, H + 0.9], [0, H + 0.9]], ws.map((o) => sciezkaOtworu(o.u0, o.u1, o.v0, o.v1))); for (const o of ws) { R.oscieze(B, 'oscieze', sciezkaOtworu(o.u0, o.u1, o.v0, o.v1), 0, -0.2, true); szkla(B, o, -0.2); } } else { q(B, 'tynk', 0, W, 0, H + 0.9, 0); for (const o of ws) szkla(B, o, 0.004); }
  R.klocek(B, 'cokol', 0, 3, -0.2, 0.42, 0, 0.06); R.klocek(B, 'cokol', 4.5, W, -0.2, 0.42, 0, 0.06); R.klocek(B, 'gzyms', -0.12, W + 0.12, hp, hp + 0.22, 0, 0.12); R.klocek(B, 'gzyms', -0.18, W + 0.18, H - 0.55, H - 0.3, 0, 0.18); R.klocek(B, 'gzyms', -0.42, W + 0.42, H - 0.3, H, 0, 0.42);
  for (const u of [0, W]) R.quad(B, 'bok', [[u, 0, 0], [u, 0, -9], [u, H + 0.9, -9], [u, H + 0.9, 0]], [u ? 1 : -1, 0, 0]); B.quad('grunt', [[-90, 0, 0], [90, 0, 0], [90, 0, 25], [-90, 0, 25]], [0, 1, 0]); R.quad(B, 'dach', [[0, H + 0.6, 0], [W, H + 0.6, 0], [W, H + 0.6, -9], [0, H + 0.6, -9]], [0, 1, 0]); };
const nap = (f) => (f === 0 ? 'odcinek' : f === 1 ? 'gzymsik' : 'brak');
const sieci = [0, 1, 2].flatMap((i) => [0, 1, 2].map((f) => ({ u: (osie[i] + osie[i + 1]) / 2, v: hp + f * h + 1.55, w: osie[i + 1] - osie[i] - sz - 0.56, h: 1.6 })));
const rysSieci = (B, szer, w, mur) => { for (const p of sieci) { const s = O.siec({ kol: 1, rzad: 2, modul: 1, wzor: ['gwiazda', 'serca'], ziarno: 3 }), P = s.linie.flatMap((l) => l.p), x = P.map((a) => a[0]), y = P.map((a) => a[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y), k = Math.min(p.w * 0.9 / (x1 - x0), p.h * 0.95 / (y1 - y0)); for (const l of s.linie) { const n = l.zamk ? [...l.p, l.p[0]] : l.p; for (let i = 0; i + 1 < n.length; i++) { const a = [p.u + (n[i][0] - (x0 + x1) / 2) * k, p.v + (n[i][1] - (y0 + y1) / 2) * k], b = [p.u + (n[i + 1][0] - (x0 + x1) / 2) * k, p.v + (n[i + 1][1] - (y0 + y1) / 2) * k], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = [-(b[1] - a[1]) / d * szer / 2, (b[0] - a[0]) / d * szer / 2]; R.quad(B, 'siec', [[a[0] - m[0], a[1] - m[1], w], [b[0] - m[0], b[1] - m[1], w], [b[0] + m[0], b[1] + m[1], w], [a[0] + m[0], a[1] + m[1], w]], [0, 0, 1]); } } } };
const filary = [[0, 0.75], [2.0, 2.9], [4.6, 5.05], [6.75, 7.15], [8.85, W]];
export const EL = {
  'ościeże wcięte 20 cm': { wciecie: true },
  'opaska okna (12)': { o: (B) => okna.forEach((o) => E.opaska(B, R, o)), k: (B) => okna.forEach((o) => D.opaska(B, R, o, o.f ? D.PROFIL.opaska : D.PROFIL.opaskaGruba)) },
  'parapet (12)': { o: (B) => okna.forEach((o) => E.parapet(B, R, o)), k: (B) => okna.forEach((o) => D.podokiennik(B, R, o.u0, o.u1, o.v0)) },
  'naczółek (8)': { o: (B) => okna.forEach((o) => o.f < 2 && E.naczolek(B, R, o, nap(o.f))), k: (B) => okna.forEach((o) => o.f < 2 && D.naczolek(B, R, (o.u0 + o.u1) / 2, sz + 0.7, o.v1 + 0.45, nap(o.f), {})) },
  'zwornik (4)': { o: (B) => okna.forEach((o) => o.f === 2 && E.zwornik(B, R, o)), k: (B) => okna.forEach((o) => o.f === 2 && D.zwornik(B, R, (o.u0 + o.u1) / 2, o.v1)) },
  'płycina podokienna (12)': { o: (B) => okna.forEach((o) => q(B, 'pole', o.u0, o.u1, o.v0 - 0.55, o.v0 - 0.18, 0.012)), k: (B) => okna.forEach((o) => D.plycina(B, R, o.u0, o.u1, o.v0 - 0.55, o.v0 - 0.18)) },
  'balkon 3,4 m kuty (1)': { o: (B) => E.balkon(B, R, 4.86, 4.4, hp + h + 0.1, { konsole: 3 }), k: (B) => D.balkon(B, R, 4.86, 4.4, hp + h + 0.1, { konsole: 3 }) },
  'balkoniki 1 oś (3)': { o: (B) => [0, 1, 3].forEach((i) => E.balkon(B, R, osie[i], 1.9, hp + 0.3, { L: 0.8 })), k: (B) => [0, 1, 3].forEach((i) => D.balkon(B, R, osie[i], 1.9, hp + 0.3, { L: 0.8 })) },
  'kroksztyny pod gzymsem': { o: (B) => E.kroksztyny(B, R, W, H - 0.3), k: (B) => D.gzymsWienczacy(B, R, 0, W, H - 0.72, {}) },
  'gzyms wieńczący 3 stopnie + kroksztyny': { o: (B) => E.gzymsPelny(B, R, W, H), k: (B) => D.gzymsWienczacy(B, R, 0, W, H - 0.72, {}) },
  'opaska łukowa maskująca prostokąt (12)': { o: (B) => okna.forEach((o) => E.opaskaLuk(B, R, o)) },
  'naroża boniowane': { o: (B) => E.naroza(B, R, W, hp + 0.3, H - 0.6), k: (B) => { for (const [a, b] of [[0, 0.55], [W - 0.55, W]]) { const m = 20, g = (H - 0.9 - hp) / m; for (let j = 0; j < m; j++) { const d = j % 2 ? 0.16 : 0; R.klocek(B, 'bonie', a ? a + d : a, a ? b : b - d, hp + 0.3 + g * j + 0.01, hp + 0.3 + g * (j + 1) - 0.01, 0, 0.055, { faza: 0.022 }); } } } },
  'bonie parteru': { o: (B) => E.bonieParteru(B, R, filary, 0.5, 4.1), k: (B) => { for (const [a, b] of filary) D.bonie(B, R, a, b, 0.5, 3.6); } },
  'pilastry wielkie (5)': { o: (B) => [0.3, 2.57, 4.86, 7.03, 9.1].forEach((c) => E.pilaster(B, R, c, 0.4, hp + 0.22, H - 0.55)), k: (B) => [0.3, 2.57, 4.86, 7.03, 9.1].forEach((c) => D.pilaster(B, R, c, 0.4, hp + 0.22, H - 0.55, { glowica: 'liscie' })) },
  'attyka lubelska': { o: (B) => E.attyka(B, R, W, H + 0.02, 2.9), k: (B) => D.attykaRenesans(B, R, 0, W, H + 0.02, { h: 2.9 }) },
  'szczyt falisty': { o: (B) => E.szczyt(B, R, W / 2, 6, H + 0.9, 3.6), k: (B) => D.szczyt(B, R, W / 2, 6, H + 0.9, 3.6) },
  'portal': { o: (B) => E.portal(B, R, par[1]) },
  'sieć stiukowa (9 pól, tekstura)': { o: (B) => rysSieci(B, 0.045, 0.01) },
  'lukarny (3)': { o: (B) => osie.slice(1).forEach((c) => E.lukarna(B, R, c, H + 0.9, -0.9)), k: (B) => osie.slice(1).forEach((c) => lukK(B, R, c, H + 0.9, -0.9, 2.2, losuj(3))) },
  'wykusz 2 kondygnacje (1)': { o: (B) => E.wykusz(B, R, 6.0, hp + 0.35, hp + 2 * h + 0.1) },
  'nadbudowa: skrzynia': { o: (B) => E.skrzynia(B, R, 1.2, 8.6, H + 1.2, 6), k: (B) => { nadbudowa(B, R, H + 1.2, 9, losuj(5), { typy: ['skrzynia'], u0: 1.2, u1: 8.6, z1: -1.4, wysun: 0.3, vd: H, maszty: 0 }); } },
  'nadbudowa: oranżeria': { o: (B) => E.oranzeria(B, R, 1.2, 8.6, H + 1.2, -6, -0.6), k: (B) => { nadbudowa(B, R, H + 1.2, 9, losuj(5), { typy: ['oranzeria'], u0: 1.2, u1: 8.6, z1: -1.4, wysun: 0.3, vd: H, maszty: 0 }); } },
  'zestaw bez dachu (oszczędny)': { o: (B) => { for (const z of ['opaska okna (12)', 'parapet (12)', 'naczółek (8)', 'balkon 3,4 m kuty (1)', 'gzyms wieńczący 3 stopnie + kroksztyny', 'portal']) EL[z].o(B); }, k: (B) => { for (const z of ['opaska okna (12)', 'parapet (12)', 'naczółek (8)', 'balkon 3,4 m kuty (1)', 'gzyms wieńczący 3 stopnie + kroksztyny']) EL[z].k(B); EL.portal.o(B); } },
  'nadbudowa: skrzynia i oranżeria': { k: (B) => { nadbudowa(B, R, H + 1.2, 9, losuj(5), { typy: ['skrzynia', 'oranzeria'], u0: 1.2, u1: 8.6, z1: -1.4, wysun: 0.3, vd: H, maszty: 0 }); } },
};
const ILE = { 'sieć stiukowa (9 pól, tekstura)': 0 };
const kam = { 5: { oko: [W / 2 - 3, 1.5, 4], cel: [W / 2 + 0.6, 4.2, 0] }, 20: { oko: [W / 2 - 12, 1.5, 16], cel: [W / 2, 6.5, 0] }, 60: { oko: [W / 2 - 57.5, 1.5, 17], cel: [W / 2, 6, 0], fovX: 80 } };
const ile = (B) => Object.values(B.r).reduce((a, b) => a + b.m / 3, 0);
const swiatla = { dzien: {}, noc: { noc: true, ks: (() => { const a = [-0.46, 0.66, -0.6], l = Math.hypot(...a); return a.map((v) => v / l); })(), lampa: { p: [2, 4.2, 4.5], r: 13, k: [0.75, 0.55, 0.32] } } };
const wyb = process.argv[2], tylko = process.argv[3] ? process.argv[3].split(';') : null;
if (!wyb || wyb === '-') {
  const B0 = new Sklad(); baza(B0); const t0 = ile(B0); console.log('baza', t0); const ref = {}, mas = {};
  for (const d of [5, 20, 60]) for (const [s, o] of Object.entries(swiatla)) { const k = klatka(lista(B0), { ...kam[d], ...o }); ref[d + s] = k; const T = lista(B0), m = mas[d] ??= Uint8Array.from(k.I, (i) => (i >= 0 && !['grunt','bok','dach'].includes(T[i][4]) ? 1 : 0)); if (s === 'dzien') console.log(d, 'm, px elewacji', m.reduce((a, b) => a + b, 0)); }
  console.log('element | wersja | trójkąty | % pikseli elewacji zmienionych: 5 dzień/noc, 20 dzień/noc, 60 dzień/noc | siła 5 20 60 (dzień)');
  for (const [n, e] of Object.entries(EL)) if (!tylko || tylko.some((x) => n.includes(x))) for (const w of ['o', 'k']) { if (e.wciecie ? w === 'k' : !e[w]) continue; const B = new Sklad(); baza(B, !!e.wciecie); if (!e.wciecie) e[w](B); const t = ILE[n] ?? ile(B) - t0, r = [], c = []; for (const d of [5, 20, 60]) for (const [s, o] of Object.entries(swiatla)) { const x = roznica(ref[d + s], klatka(lista(B), { ...kam[d], ...o }), mas[d]); r.push(x.proc.toFixed(1)); if (s === 'dzien') c.push(x.suma.toFixed(1)); } console.log(`${n} | ${w === 'o' ? 'oszczędna' : 'kit'} | ${t} | ${r[0]}/${r[1]}  ${r[2]}/${r[3]}  ${r[4]}/${r[5]} | ${c.join(' ')}`); }
} else { // obrazy: baza, oszczędna pełna, kit pełny
  const zest = ['opaska okna (12)', 'parapet (12)', 'naczółek (8)', 'balkon 3,4 m kuty (1)', 'gzyms wieńczący 3 stopnie + kroksztyny', 'nadbudowa: oranżeria', 'naroża boniowane', 'attyka lubelska', 'portal'];
  for (const [n, w] of [['baza', null], ['oszczedna', 'o'], ['kit', 'k']]) { const B = new Sklad(); baza(B, false); if (w) for (const z of zest) (EL[z][w] ?? EL[z].o)(B); console.log(n, ile(B)); if (w) rysSieci(B, 0.045, 0.01); for (const d of [5, 20, 60]) for (const [s, o] of Object.entries(swiatla)) if (s === 'dzien' || d === 20) png(`obraz-${n}-${d}-${s}.png`, klatka(lista(B), { ...kam[d], ...o })); }
}
