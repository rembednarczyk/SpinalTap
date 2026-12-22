// Patroni rzemiosł roku 2077: wymyślone postacie w technice fresku ruskiego (sankir, ochra, ożywki białym kreskowaniem).
// Układ: wysokość 100, stopy w y = 0, w górę ujemne. Nimb mówi o stanie człowieka: koło = wszczepy, kwadrat = żywy bez wszczepów,
// sześciokąt = pracownik korporacji, koło zębate = cech, okrąg przerwany = dług medyczny.
import { K, ciem, jasn, mix } from './paleta.js';
import { splajn, lustro } from './pedzel.js';

const T = Math.PI * 2;
export function nimb(P, typ = 'kolo', r = 10.6, kol = K.cynober) {
  const ks = { kolo: (c) => c.arc(0, 0, r, 0, 7), kwadrat: (c) => c.rect(-r * 0.86, -r * 0.95, r * 1.72, r * 1.8), szesc: wiel(6, r * 1.06), zab: zebatka(14, r * 1.1, r * 0.97), dlug: (c) => c.arc(0, 0, r, 0, 7) }[typ];
  P.pole(ks, K.kosc); P.uk(0, 0, 0.955, 0, () => P.pole(ks, ciem(kol, 0.1))); P.uk(0, 0, 0.9, 0, () => { P.pole(ks, K.zloto, { zl: 1 }); });
  P.uk(0, 0, 1, 0, () => { // ryty w złocie: promienie, sieć lubelska z serc i gwiazd
    for (let i = 0; i < 48; i++) { const a = i / 48 * T; P.obrys([[Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62], [Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84]], r * 0.011, K.zlotoC, { zl: 0.6, zamk: false }); }
    P.obrys((c) => c.arc(0, 0, r * 0.6, 0, 7), r * 0.02, K.zlotoC, { zl: 0.6 });
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * T; P.kolo(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74, r * 0.036, i % 3 ? K.lapis : kol, { zl: 0 }); P.obrys((c) => c.arc(Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74, r * 0.045, 0, 7), r * 0.012, K.zlotoJ, { zl: 1 }); }
  });
  if (typ === 'dlug') P.pole([[r * 0.5, -r * 1.05], [r * 0.78, -r * 0.98], [r * 0.4, -r * 0.3], [r * 0.3, -r * 0.42]], K.cynoberC);
  return P;
}
const wiel = (n, r, f = Math.PI / 2) => Array.from({ length: n }, (_, i) => [Math.cos(f + i / n * T) * r, Math.sin(f + i / n * T) * r]);
const zebatka = (n, R, r) => Array.from({ length: n * 4 }, (_, i) => { const a = (i + 0.5) / (n * 4) * T, q = i % 4 < 2 ? R : r; return [Math.cos(a) * q, Math.sin(a) * q]; });

/** Faldy: ciemna strzałka i jasna krawędź obok. */
function falda(P, p, g, kol, o = {}) { P.kreska(p, g, ciem(kol, o.c ?? 0.5), { ksz: o.ksz ?? [0.15, 1, 0.1] }); if (o.j !== 0) { const d = o.d ?? 1; P.kreska(p.map(([x, y]) => [x + g * 0.62 * d, y]), g * 0.42, jasn(kol, o.j ?? 0.3), { ksz: [0.1, 1, 0.05] }); } }

export const CERA = [['#7b5a34', '#c98f58', '#eec391'], ['#5c3c22', '#9b6238', '#cf9560'], ['#86683f', '#d6a26c', '#f4d3a8'], ['#4a2f1c', '#7d4d2d', '#b87a4c']];
/** Głowa; środek twarzy w (0,0), pół wysokości 5,3. */
export function glowa(P, { cera = 0, wlosy = '#2c1a12', obrot = 0.4, nakrycie = 'chusta', kolN = K.cynober, kolN2 = K.kosc, broda = false, wiek = 0, wszczep = null, krotkie = false, oczy = '#3a2417' } = {}) {
  const [cien, sr, jas] = CERA[cera], o = obrot, U = K.umbra;
  const owal = splajn([[0, -5.6], [2.6, -4.9], [3.75, -2.2], [3.65, 0.6], [2.9, 3.4], [1.3, 5.3], [0, 5.8], [-1.3, 5.3], [-2.9, 3.4], [-3.65, 0.6], [-3.75, -2.2], [-2.6, -4.9]], 5, true);
  // włosy i tył nakrycia
  if (nakrycie === 'chusta') { P.pole(splajn([[0, -7.6], [4.6, -6], [5.9, -1], [6.4, 5], [8.6, 10.5], [4, 12.6], [0, 11.5], [-4, 12.6], [-8.6, 10.5], [-6.4, 5], [-5.9, -1], [-4.6, -6]], 6, true), ciem(kolN, 0.25)); }
  else if (nakrycie !== 'helm') { P.pole(splajn(wiek || krotkie ? [[0, -7], [4.6, -5.4], [5.4, 0], [4.8, 4], [-4.8, 4], [-5.4, 0], [-4.6, -5.4]] : [[0, -7.2], [4.8, -5.6], [5.8, 0], [5.6, 5], [4.6, 8.5], [-4.6, 8.5], [-5.6, 5], [-5.8, 0], [-4.8, -5.6]], 6, true), wlosy); for (let i = -5; i <= 5; i++) if (Math.abs(i) > 2 && !krotkie) P.kreska([[i * 0.7, -6.4], [i * 1.04, -1], [i * 0.98, 6]], 0.22, jasn(wlosy, 0.28), {}); }
  // szyja
  P.pole([[-2.1, 3], [2.1, 3], [2.5, 9.5], [-2.5, 9.5]], cien); P.pole([[-0.4 + o, 6], [1.7, 5], [2, 9], [0.2, 9.5]], sr, { a: 0.7 }); P.kreska([[-2.2, 6.6], [0, 7.6], [2.2, 6.7]], 0.3, U, { a: 0.7 });
  P.pole(owal, cien); P.przytnij(owal, () => {
    P.plama(o * 0.7, -3.4, 3.6, sr, 1, 1.9); P.plama(o * 0.7 + 1.9, 0.9, 2.2, sr, 1, 2.6); P.plama(o * 0.7 - 1.8, 0.9, 2.1, sr, 0.95, 2.6); P.plama(o * 0.9, 0.2, 0.95, sr, 1, 3.4); P.plama(o * 0.6, 4.5, 1.9, sr, 0.95, 1.3);
    P.plama(o * 0.7 + 1.9, 0.5, 1.4, jas, 0.9, 1.3, 0.3); P.plama(o * 0.7 - 1.8, 0.5, 1.3, jas, 0.85, 1.3, -0.3); P.plama(o * 0.8, -3.7, 2.4, jas, 0.85, 1); P.plama(o * 0.6, 4.6, 1, jas, 0.8, 0.7);
    P.plama(o + 2.4, 2.2, 1.5, '#b5503a', 0.5); P.plama(o - 2.2, 2.2, 1.4, '#b5503a', 0.45);
    if (broda) { P.pole(splajn([[-4, 0], [-3.1, 2.4], [-1.7, 2.6], [0, 2.3], [1.7, 2.6], [3.1, 2.4], [4, 0], [4, 8], [-4, 8]], 5, true), broda); }
  });
  // oczy
  const y0 = -0.75; for (const s of [-1, 1]) { const x = o * 0.62 + s * (1.72 - s * o * 0.22), w = 1.22 - s * o * -0.1;
    P.kreska([[x - w, y0 + 0.75], [x, y0 + 1.35], [x + w, y0 + 0.75]], 0.3, cien, { a: 0.9 }); P.kreska([[x - w * 0.9, y0 + 1.25], [x, y0 + 1.75], [x + w * 0.8, y0 + 1.2]], 0.2, '#f6e2bd', { a: 0.85 });
    const oko = splajn([[x - w, y0 + 0.12], [x - w * 0.3, y0 - 0.62], [x + w * 0.45, y0 - 0.52], [x + w, y0 + 0.1], [x + w * 0.2, y0 + 0.55], [x - w * 0.5, y0 + 0.5]], 5, true); P.pole(oko, '#f0e2c4');
    P.przytnij(oko, () => { P.kolo(x + o * 0.28, y0 - 0.02, 0.56, wszczep === 'oko' && s > 0 ? K.zloto : oczy, wszczep === 'oko' && s > 0 ? { zl: 1, sw: 0.7 } : {}); P.kolo(x + o * 0.28, y0 - 0.02, 0.26, '#120907'); });
    P.kreska([[x - w * 1.12, y0 + 0.18], [x - w * 0.3, y0 - 0.72], [x + w * 0.5, y0 - 0.6], [x + w * 1.18, y0 + 0.2]], 0.36, U, { ksz: [0.4, 1, 0.3] }); P.kreska([[x - w * 0.8, y0 + 0.4], [x, y0 + 0.64], [x + w * 0.8, y0 + 0.36]], 0.13, U);
    P.kreska([[x - w * 1.05, y0 - 0.55], [x - w * 0.2, y0 - 1.2], [x + w * 1.1, y0 - 0.65]], 0.17, U, { a: 0.6 });
    P.kreska([[x - s * w * 1.05, y0 - 1.3], [x, y0 - 2.1], [x + s * w * 1.3, y0 - 1.45]], 0.42, wiek ? mix(wlosy, '#8d8578', 0.5) : ciem(wlosy, 0.2), { ksz: [0.6, 1, 0.15] });
    if (wszczep === 'oko' && s > 0) { P.obrys((c) => c.arc(x, y0, 1.75, 0, 7), 0.3, K.chrom, { nowe: 1 }); P.obrys((c) => c.arc(x, y0, 1.95, 0, 7), 0.12, U); }
  }
  // nos i usta
  const nx = o * 1.05, st = o >= 0 ? -1 : 1; P.kreska([[o * 0.4 + st * 0.75, -2.4], [nx + st * 0.62, -0.2], [nx + st * 0.72, 1.35], [nx + st * 0.95, 1.95]], 0.3, U, { a: 0.9 }); P.kreska([[nx - 0.85, 2.15], [nx - 0.3, 2.35], [nx, 2.6], [nx + 0.35, 2.32], [nx + 0.85, 2.1]], 0.26, U); P.kreska([[o * 0.5 - st * 0.1, -2.6], [nx - st * 0.05, 1.7]], 0.42, '#fbe9c6', { a: 0.9, lamana: true }); P.kolo(nx, 2, 0.34, '#fbe9c6', { a: 0.8 });
  P.kreska([[nx - 1.25, 3.42], [nx - 0.4, 3.2], [nx, 3.34], [nx + 0.4, 3.2], [nx + 1.2, 3.4]], 0.5, '#8e2d20', { ksz: [0.2, 1, 0.2] }); P.kreska([[nx - 0.8, 3.72], [nx, 3.98], [nx + 0.75, 3.7]], 0.42, '#b9573e', { ksz: [0.2, 1, 0.2] }); P.kreska([[nx - 0.55, 4.45], [nx + 0.5, 4.42]], 0.2, cien, { lamana: true });
  // ożywki
  for (const [a, b, k] of [[-1.5, -4.2, 5], [2, 0.95, 4], [-2.4, 0.95, 4]]) for (let i = 0; i < k; i++) P.kreska([[o * 0.8 + a + i * 0.12, b + i * 0.34], [o * 0.8 + a + 0.8, b + i * 0.34 - 0.12], [o * 0.8 + a + (b < 0 ? 2.8 : 1.5) - i * 0.18, b + i * 0.34 + 0.1]], 0.11, '#fff3d8', { a: 0.8 });
  if (wiek) for (const [x, y] of [[-1.6, -3.7], [-1.4, -3]]) P.kreska([[o * 0.8 + x, y], [o * 0.8, y - 0.3], [o * 0.8 - x, y]], 0.14, U, { a: 0.6 });
  if (broda) { for (let i = -5; i <= 5; i++) P.kreska([[i * 0.6 + nx * 0.4, 2.9 + Math.abs(i) * -0.12 + (Math.abs(i) < 2 ? 1.6 : 0)], [i * 0.62, 5.6], [i * 0.42, 8 - Math.abs(i) * 0.25]], 0.62, i % 2 ? broda : jasn(broda, 0.35), { ksz: [0.4, 1, 0.1] }); for (const s of [-1, 1]) P.kreska([[nx, 2.75], [nx + s * 1.3, 3.1], [nx + s * 2, 4.4]], 0.6, jasn(broda, 0.15)); }
  P.obrys(owal, 0.22, U, { a: 0.85 });
  // szew złoty: naprawiona skroń
  if (wszczep === 'skron') { P.kreska([[2.2, -5], [2.9, -3], [2.5, -1.8], [3.4, -0.2], [2.9, 1.8]], 0.34, K.zlotoJ, { zl: 1, sw: 0.5 }); for (const y of [-3.4, -1.5, 0.2]) P.kreska([[2.2, y], [3.4, y - 0.3]], 0.2, K.zloto, { zl: 1, lamana: true }); P.kolo(3.1, 2.4, 0.42, K.chrom, { nowe: 1 }); P.kolo(3.1, 2.4, 0.2, K.sadza); }
  nakrycieG(P, nakrycie, kolN, kolN2, wlosy, o);
}
function nakrycieG(P, typ, k1, k2, wlosy, o) {
  const U = K.umbra, ob = (p, g = 0.24) => P.obrys(p, g, U, { a: 0.85 });
  if (typ === 'chusta') { const g = splajn([[0, -5.1], [2.9, -4.3], [3.95, -1.6], [3.8, 1.4], [3.1, 4], [1.7, 5.9], [3.4, 8.8], [7.6, 9.8], [6.3, 4.4], [5.7, -1.2], [4.2, -6.2], [0, -7.7], [-4.2, -6.2], [-5.7, -1.2], [-6.3, 4.4], [-7.6, 9.8], [-3.4, 8.8], [-1.7, 5.9], [-3.1, 4], [-3.8, 1.4], [-3.95, -1.6], [-2.9, -4.3]], 5, true); P.pole(g, k1); for (const s of [-1, 1]) { falda(P, [[s * 1.5, -7.2], [s * 4.5, -4], [s * 5, 2], [s * 6.2, 8]], 0.5, k1); falda(P, [[s * 4.2, 1], [s * 4.2, 5], [s * 3.2, 8.2]], 0.4, k1); P.blik([[s * 2, -6.7], [s * 4.8, -3.4], [s * 5.2, 1]], 0.16, 3, 0.35 * s, jasn(k1, 0.7), 0.8); } P.kreska([[-3.95, 1.6], [-3.95, -1.8], [-2.9, -4.4], [0, -5.3], [2.9, -4.4], [3.95, -1.8], [3.95, 1.6]], 0.55, k2, { ksz: [1, 1, 1] }); ob(g); }
  else if (typ === 'czepek') { P.pole(splajn([[-4.4, -2.2], [-5.4, -6], [-3, -9.4], [0, -10.3], [3, -9.4], [5.4, -6], [4.4, -2.2], [0, -4.2]], 6, true), k2); P.kreska([[-4.4, -2.3], [0, -4.4], [4.4, -2.3]], 1.1, k1, { ksz: [1, 1, 1] }); for (let i = -2; i <= 2; i++) falda(P, [[i * 1.5, -4.8], [i * 1.7, -7], [i * 1.1, -9.4]], 0.34, k2, { c: 0.35 }); ob(splajn([[-4.4, -2.2], [-5.4, -6], [-3, -9.4], [0, -10.3], [3, -9.4], [5.4, -6], [4.4, -2.2], [0, -4.2]], 6, true)); }
  else if (typ === 'chirurg') { P.pole(splajn([[-4.2, -1.6], [-4.7, -5.2], [-2.4, -7.9], [2.4, -7.9], [4.7, -5.2], [4.2, -1.6], [2.4, -4.2], [-2.4, -4.2]], 6, true), k1); for (const x of [-2.6, 0, 2.6]) falda(P, [[x, -4.6], [x * 1.1, -7]], 0.34, k1); P.kreska([[-4.4, -2.6], [0, -5], [4.4, -2.6]], 0.7, k2, { ksz: [1, 1, 1] }); P.kolo(o * 0.7, -5.6, 1.65, K.zloto, { zl: 1, sw: 0.8 }); P.kolo(o * 0.7, -5.6, 1.1, K.kosc, { sw: 1, nowe: 1 }); P.obrys((c) => c.arc(o * 0.7, -5.6, 1.65, 0, 7), 0.22, U); }
  else if (typ === 'helm') { const h = splajn([[-4.9, 1.6], [-5.6, -3], [-3.4, -8], [0, -9.2], [3.4, -8], [5.6, -3], [4.9, 1.6], [3.9, -1.9], [0, -3], [-3.9, -1.9]], 6, true); P.pole(h, k1); P.blik([[-4.6, -2], [-3.4, -6.4], [-0.8, -8.2]], 0.3, 4, -0.4, jasn(k1, 0.8), 0.9); P.kreska([[0, -9], [0.4, -6], [0, -3.2]], 0.7, k2, { ksz: [1, 1, 1] }); ob(h); P.kreska([[4.2, -5], [6.6, -12], [6.8, -19]], 0.34, K.zloto, { zl: 1, ksz: [1, 1, 0.6] }); P.kolo(6.8, -19.3, 0.8, K.zlotoJ, { zl: 1, sw: 1 }); for (const r of [1.9, 3]) P.obrys((c) => c.arc(6.8, -19.3, r, -1.1, 0.9), 0.2, K.zloto, { zl: 1, sw: 0.6, zamk: false }); }
  else if (typ === 'kapelusz') { P.pole((c) => c.ellipse(0, -4.4, 9.4, 1.9, 0, 0, 7), k1); P.pole(splajn([[-4.4, -4.6], [-4, -8.6], [-1.4, -9.4], [1.4, -9.4], [4, -8.6], [4.4, -4.6], [0, -3.8]], 6, true), k1); P.kreska([[-4.4, -5], [0, -4.2], [4.4, -5]], 1, k2, { ksz: [1, 1, 1] }); P.blik([[-8.6, -4.4], [-4, -3.2], [2, -3]], 0.2, 3, 0.3, jasn(k1, 0.7), 0.8); P.obrys((c) => c.ellipse(0, -4.4, 9.4, 1.9, 0, 0, 7), 0.2, U, { a: 0.7 }); }
  else if (typ === 'czapka') { P.pole(splajn([[-5, -3.4], [-5.6, -6.6], [-2, -8.6], [2.6, -8.6], [5.6, -6.4], [5, -3.4]], 6, true), k1); P.pole(splajn([[-4.6, -3.2], [0, -4.4], [4.6, -3.2], [5.6 + o * 2, -2.2], [o * 2, -2.7], [-5.2 + o * 2, -2.2]], 6, true), ciem(k1, 0.4)); P.kreska([[-4.9, -3.7], [0, -4.9], [4.9, -3.7]], 0.5, k2, { ksz: [1, 1, 1], zl: 1 }); P.kolo(0, -6.4, 0.9, K.zloto, { zl: 1 }); }
  else if (typ === 'korona') { for (let i = -3; i <= 3; i++) P.pole([[i * 1.35 - 0.7, -4.6 + Math.abs(i) * 0.3], [i * 1.5, -8.6 + Math.abs(i) * 0.5], [i * 1.35 + 0.7, -4.6 + Math.abs(i) * 0.3]], K.zloto, { zl: 1 }); P.kreska([[-4.6, -3.4], [0, -5], [4.6, -3.4]], 0.9, K.zloto, { zl: 1, ksz: [1, 1, 1] }); for (let i = -2; i <= 2; i++) P.kolo(i * 1.7, -4.7 + Math.abs(i) * 0.35, 0.4, i % 2 ? K.cynober : K.lapis); }
  else if (typ === 'opaska') { P.kreska([[-4.1, -1], [-3.6, -4.8], [0, -6.1], [3.6, -4.8], [4.1, -1]], 1.9, wlosy, { ksz: [0.7, 1, 0.7] }); P.blik([[-3.2, -5], [0, -6.4], [3, -5.2]], 0.2, 3, 0.4, jasn(wlosy, 0.5), 0.8); P.kreska([[-4.1, -2.9], [0, -4.5], [4.1, -2.9]], 0.95, k1, { ksz: [1, 1, 1] }); for (const s of [-1, 1]) { P.kolo(s * 4.5, 0.2, 1.7, k2, { zl: 1 }, 2.2); P.kolo(s * 4.6, 0.2, 1.05, k1, {}, 1.5); P.obrys((c) => c.ellipse(s * 4.5, 0.2, 1.7, 2.2, 0, 0, 7), 0.2, U); } P.kreska([[-4.6, -1.6], [-4.2, -6.6], [0, -8.4], [4.2, -6.6], [4.6, -1.6]], 0.6, k2, { zl: 1, ksz: [1, 1, 1] }); }
  else P.kreska([[-4, -1.4], [-3.4, -4.6], [0, -5.7], [3.4, -4.6], [4, -1.4]], 1.3, wlosy, { ksz: [0.6, 1, 0.5] });
}

/** Dłoń w układzie: nadgarstek (0,0), palce ku −y. */
export function dlon(P, { typ = 'otwarta', cera = 0, chrom = false, lustr = 1 } = {}) {
  const [cien, sr, jas] = chrom ? [K.chromC, K.chrom, '#f4fbfb'] : CERA[cera], U = K.umbra, o = chrom ? { nowe: 1 } : {}, zar = chrom ? '#26343c' : U;
  P.zap().oba((c) => c.scale(lustr, 1));
  const palec = (p, g) => { P.kreska(p, g + 0.34, zar, { ksz: [1, 1, 0.6], ...o }); P.kreska(p, g, sr, { ksz: [1, 1, 0.55], ...o }); P.kreska(p.map(([x, y]) => [x - g * 0.18, y]), g * 0.3, jas, { ksz: [0.4, 1, 0.3], ...o }); };
  if (typ === 'otwarta') {
    const pal = [[[-1.2, -2.6], [-1.75, -4.6], [-2, -6.2]], [[-0.45, -2.9], [-0.65, -5.4], [-0.6, -7.2]], [[0.35, -2.9], [0.5, -5.2], [0.75, -6.9]], [[1.1, -2.5], [1.6, -4.3], [2.1, -5.6]]]; pal.forEach((p) => palec(p, 0.72)); palec([[-1.2, -0.9], [-2.6, -2.1], [-3.4, -3.4]], 0.8);
    const d = splajn([[-1, 0.6], [-1.5, -1], [-1.5, -2.8], [0, -3.3], [1.4, -2.7], [1.4, -1], [0.9, 0.6]], 5, true); P.pole(d, sr, o); P.plama(0, -1.6, 1.3, jas, 0.8); P.kreska([[-1.1, -1], [0, -1.5], [1.1, -2.1]], 0.16, cien, o); P.kreska([[-0.7, -0.2], [0.2, -0.9], [0.6, -2.6]], 0.14, cien, o); P.obrys(d.slice(0), 0.17, zar, { ...o, a: 0.75 });
  } else { // chwyt
    const d = splajn([[-1.1, 0.6], [-1.7, -1.2], [-1.3, -2.8], [0.6, -3.1], [1.6, -1.8], [1.2, 0.5]], 5, true); P.pole(d, sr, o); P.obrys(d, 0.17, zar, o); for (let i = 0; i < 4; i++) palec([[-1.5 + i * 0.25, -2.8 + i * 0.68], [0.2, -3.1 + i * 0.66], [1.6 - i * 0.1, -2.5 + i * 0.66]], 0.62); palec([[-1.2, -0.6], [-0.6, -2.4], [0.6, -3.5]], 0.68);
  }
  if (chrom) for (const y of [0.1, 0.7]) P.kreska([[-1, y], [1, y]], 0.24, K.zloto, { zl: 1, lamana: true });
  P.odd();
}
/** Chromowana dłoń chirurżki: pięć palców to pięć narzędzi. */
export function dlonNarzedzi(P) {
  const Z = '#26343c', o = { nowe: 1 }, pr = (p, g, k = K.chrom) => { P.kreska(p, g + 0.36, Z, { ...o, ksz: [1, 1, 0.8] }); P.kreska(p, g, k, { ...o, ksz: [1, 1, 0.8] }); P.kreska(p.map(([x, y]) => [x - g * 0.2, y]), g * 0.3, '#f8ffff', { ...o, ksz: [0.5, 1, 0.4] }); };
  const W = [[-3.4, -4.4, -0.75], [-1.7, -6.4, -0.28], [0, -7, 0], [1.6, -6.4, 0.26], [3, -5, 0.6]];
  W.forEach(([x, y, k], i) => { pr([[x * 0.4, -2.2], [x * 0.75, y * 0.62], [x, y]], 0.85); P.kolo(x * 0.75, y * 0.62, 0.55, K.zloto, { zl: 1 }); P.uk(x, y, 1, k, () => {
    if (i === 0) { P.pole([[-0.45, 0], [0.45, 0], [0.45, -2], [-0.2, -4.6], [-0.45, -2.6]], '#eef7f7', o); P.obrys([[-0.45, 0], [0.45, 0], [0.45, -2], [-0.2, -4.6], [-0.45, -2.6]], 0.16, Z, o); }
    if (i === 1) { P.kreska([[0, 0], [0, -5]], 0.36, '#f4fbfb', { lamana: true, ksz: [1, 0.8, 0.1], ...o }); P.kreska([[0, -4.4], [3, -7], [7, -5], [10, -8], [14, -7]], 0.26, K.cynober, { sw: 0.3 }); }
    if (i === 2) { P.kolo(0, -1.8, 1.5, K.zloto, { zl: 1, sw: 1 }); P.kolo(0, -1.8, 0.95, '#fff3cf', { sw: 1 }); for (let q = 0; q < 12; q++) { const a = q / 12 * T; P.kreska([[Math.cos(a) * 2, -1.8 + Math.sin(a) * 2], [Math.cos(a) * (q % 2 ? 3 : 3.8), -1.8 + Math.sin(a) * (q % 2 ? 3 : 3.8)]], 0.26, K.zlotoJ, { zl: 1, sw: 0.8, lamana: true }); } }
    if (i === 3) { for (const s of [-1, 1]) P.kreska([[0, 0], [s * 0.9, -1.8], [s * 0.15, -4.2]], 0.36, '#eef7f7', { ksz: [1, 1, 0.4], ...o }); }
    if (i === 4) { P.kreska([[0, 0], [0, -2.4], [0.9, -3.4], [1.5, -2.5]], 0.4, '#eef7f7', { ksz: [1, 1, 0.3], ...o }); }
  }); });
  const d = splajn([[-1.3, 1], [-2, -1], [-1.8, -3], [0, -3.7], [1.8, -3], [2, -1], [1.3, 1]], 5, true); P.pole(d, K.chrom, o); P.obrys(d, 0.2, Z, o); P.kolo(0, -1.5, 1, K.zloto, { zl: 1 }); P.kolo(0, -1.5, 0.5, K.cynober, { sw: 0.6 }); for (const y of [0.5, 1.2]) P.kreska([[-1.4, y], [1.4, y]], 0.3, K.zloto, { zl: 1, lamana: true });
}

function ramie(P, S, E, W, kol, o = {}) { // rękaw
  const q = splajn([S, E, W], 10), n = q.length, L = [], R = []; q.forEach((p, i) => { const e = q[Math.max(0, i - 1)], f = q[Math.min(n - 1, i + 1)], l = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1, t = i / (n - 1), g = 3.7 - 1.4 * t + 0.9 * Math.exp(-(((t - 0.5) / 0.12) ** 2)) * 0.6, nx = -(f[1] - e[1]) / l * g, ny = (f[0] - e[0]) / l * g; L.push([p[0] + nx, p[1] + ny]); R.push([p[0] - nx, p[1] - ny]); });
  const kp = []; { const a0 = Math.atan2(R[0][1] - L[0][1], R[0][0] - L[0][0]), rr = Math.hypot(R[0][1] - L[0][1], R[0][0] - L[0][0]) / 2; for (let i = 1; i < 8; i++) { const a = a0 + Math.PI + (i / 8 - 1) * -Math.PI * 1; kp.push([q[0][0] + Math.cos(a) * rr, q[0][1] + Math.sin(a) * rr]); } }
  const kap = kp[3][1] > q[0][1] ? kp.map(([x, y]) => [2 * q[0][0] - x, 2 * q[0][1] - y]).reverse() : kp, k = [...L, ...R.slice().reverse(), ...kap.reverse()]; P.pole(k, kol); P.przytnij(k, () => { for (let i = 0; i < 7; i++) { const t = 0.12 + i * 0.13, a = q[Math.round(t * (n - 1))], b = L[Math.round(Math.min(1, t + 0.06) * (n - 1))], c = R[Math.round(Math.max(0, t - 0.03) * (n - 1))]; falda(P, [b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.6], c], 0.6 + 0.5 * (i % 2), kol, { c: 0.42 }); } P.blik(q.slice(3, 9), 0.34, 4, 0.75, jasn(kol, 0.75), 0.85); P.blik(q.slice(11, 19), 0.3, 4, 0.7, jasn(kol, 0.75), 0.85); }); P.obrys(k, 0.24, K.umbra, { a: 0.85, zamk: true });
  const a = q[n - 3], b = q[n - 1], kt = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; P.uk(b[0], b[1], 1, kt, () => { P.prost(-2.6, -0.3, 5.2, 1.9, K.zloto, { zl: 1 }); P.prost(-2.6, 0.3, 5.2, 0.6, o.pas ?? K.cynober); for (let i = -2; i <= 2; i++) P.kolo(i * 0.95, 0.6, 0.26, K.kosc); P.obrys([[-2.6, -0.3], [2.6, -0.3], [2.6, 1.6], [-2.6, 1.6]], 0.18, K.umbra); }); return kt;
}

export const REKWIZYTY = {
  cebularz(P) { P.kolo(0, 0, 9.4, K.zloto, { zl: 1 }); for (let i = 0; i < 20; i++) { const a = i / 20 * T, r = i % 2 ? 11.4 : 13.4; P.pole([[Math.cos(a - 0.09) * 9, Math.sin(a - 0.09) * 9], [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + 0.09) * 9, Math.sin(a + 0.09) * 9]], K.zloto, { zl: 1, sw: 0.25 }); } P.kolo(0, 0, 8.3, '#a5622a'); P.plama(-2, -2, 7, '#e3ad62', 0.9); P.kolo(0, 0, 6.2, '#d99a50'); P.plama(-1.4, -1.6, 5, '#f3cf8c', 0.8); for (let i = 0; i < 60; i++) { const a = P.los() * T, r = Math.sqrt(P.los()) * 5.4; if (i % 3) P.uk(Math.cos(a) * r, Math.sin(a) * r, 1, P.los() * 6, () => P.kreska([[-0.7, 0], [0, 0.3], [0.7, 0]], 0.42, P.los() < 0.5 ? '#f7ead0' : '#c98a4c')); else P.kolo(Math.cos(a) * r, Math.sin(a) * r, 0.22, '#1d1512'); } P.obrys((c) => c.arc(0, 0, 8.3, 0, 7), 0.4, K.umbra); P.obrys((c) => c.arc(0, 0, 6.3, 0, 7), 0.22, '#7a431c'); },
  paczka(P) { P.pole([[-6, -5], [5, -6], [6.4, 4], [-5, 5.6]], K.koscC); P.pole([[5, -6], [7.4, -4.4], [8.4, 4.6], [6.4, 4]], ciem(K.koscC, 0.35)); P.kreska([[-0.6, -5.5], [0.6, 4.9]], 0.9, K.cynober, { lamana: true, ksz: [1, 1, 1] }); P.kreska([[-5.6, 0.2], [5.7, -0.9]], 0.9, K.cynober, { lamana: true, ksz: [1, 1, 1] }); P.kolo(0, -0.3, 1.5, K.cynoberC); P.obrys([[-6, -5], [5, -6], [6.4, 4], [-5, 5.6]], 0.28, K.umbra); },
  kierownica(P) { P.obrys((c) => c.arc(0, 0, 8, 0, 7), 1.5, K.umbra); P.obrys((c) => c.arc(0, 0, 8, 0, 7), 1.05, K.cynober); P.obrys((c) => c.arc(-0.1, -0.1, 7.8, 2.4, 5), 0.3, K.cynoberJ, { zamk: false }); for (let i = 0; i < 3; i++) { const a = i / 3 * T + 0.5; P.kreska([[0, 0], [Math.cos(a) * 7.6, Math.sin(a) * 7.6]], 0.9, K.zloto, { zl: 1, lamana: true, ksz: [1, 1, 1] }); } P.kolo(0, 0, 2, K.zloto, { zl: 1 }); P.kolo(0, 0, 1.1, K.lapis); },
  grona(P) { for (let r = 0; r < 6; r++) for (let i = 0; i < 6 - r; i++) { const x = (i - (5 - r) / 2) * 1.9, y = r * 1.7; P.kolo(x, y, 1.12, K.wino); P.kolo(x - 0.3, y - 0.3, 0.5, '#a05a78'); P.kolo(x - 0.4, y - 0.45, 0.2, '#f2dce0'); P.obrys((c) => c.arc(x, y, 1.12, 0, 7), 0.16, K.umbraC); } P.uk(-3, -2.5, 1.2, -0.5, lisc); P.uk(3.4, -2.2, 1, 0.6, lisc); P.kreska([[0, 0], [0.4, -4], [-0.6, -7]], 0.6, '#6a4524'); },
  zegar(P) { P.kolo(0, 0, 7, K.zloto, { zl: 1 }); P.kolo(0, 0, 5.8, K.kosc, { sw: 0.5 }); for (let i = 0; i < 12; i++) { const a = i / 12 * T; P.kreska([[Math.cos(a) * 4.4, Math.sin(a) * 4.4], [Math.cos(a) * 5.4, Math.sin(a) * 5.4]], 0.4, K.umbra, { lamana: true }); } P.kreska([[0, 0], [1.6, -3.8]], 0.5, K.umbra, { lamana: true }); P.kreska([[0, 0], [-2.6, -1]], 0.6, K.cynober, { lamana: true }); P.obrys((c) => c.arc(0, 0, 7, 0, 7), 0.3, K.umbra); },
  flakon(P) { P.pole(splajn([[-1.2, -8], [-1.3, -4.6], [-4.6, 0], [-4.2, 5], [0, 6.4], [4.2, 5], [4.6, 0], [1.3, -4.6], [1.2, -8]], 6, true), '#8fb7c4', { a: 0.8 }); P.pole(splajn([[-4.4, 0.6], [-2, -0.4], [1.6, 0.8], [4.5, 0], [4.1, 5], [0, 6.2], [-4.1, 5]], 6, true), K.lapisJ, { sw: 0.4 }); for (const [x, y] of [[-1.6, 2.4], [1.2, 3.6], [0.4, 1.4]]) P.kolo(x, y, 0.5, K.zlotoJ, { zl: 1, sw: 1 }); P.blik([[-3.4, -1], [-3.6, 2], [-2.6, 4.6]], 0.3, 2, -0.6); P.prost(-1.6, -9.4, 3.2, 1.8, K.zloto, { zl: 1 }); P.obrys(splajn([[-1.2, -8], [-1.3, -4.6], [-4.6, 0], [-4.2, 5], [0, 6.4], [4.2, 5], [4.6, 0], [1.3, -4.6], [1.2, -8]], 6, true), 0.28, K.umbra); },
  zwoj(P, t = ['PAMIĘTAJ', 'KIM', 'BYŁEŚ']) { P.pole([[-4.6, -9], [4.6, -9.4], [5, 9], [3.6, 11], [-4.4, 9.6]], K.kosc); P.prost(-5.2, -10.2, 10.4, 1.8, K.koscC); t.forEach((s, i) => P.tekst(s, 0, -5.4 + i * 4, 2.9, K.umbra, { font: 'Ruslan', max: 8 })); P.obrys([[-4.6, -9], [4.6, -9.4], [5, 9], [3.6, 11], [-4.4, 9.6]], 0.26, K.umbra); },
  kosz(P) { P.pole(splajn([[-7, -3], [-6, 4], [-3, 6], [3, 6], [6, 4], [7, -3]], 6, true), '#8d5c2a'); for (let i = -5; i <= 5; i++) P.kreska([[i * 1.2, -2.6], [i * 1.1, 2], [i * 0.8, 5.6]], 0.4, i % 2 ? '#5a3617' : '#c89650'); P.kreska([[-7.2, -2.8], [0, -2], [7.2, -2.8]], 1.1, '#c89650', { ksz: [1, 1, 1] }); for (let i = 0; i < 7; i++) P.kolo(-5 + i * 1.7, -4.4 - (i % 2) * 1.3, 1.6, i % 3 ? '#cf8a42' : '#e0aa5c'); },
};
export function lisc(P) { const L = splajn([[0, 0], [-1.8, -0.6], [-3.4, -0.4], [-2.6, -2], [-3.6, -3.6], [-1.7, -3.6], [0, -5.6], [1.7, -3.6], [3.6, -3.6], [2.6, -2], [3.4, -0.4], [1.8, -0.6]], 3, true); P.pole(L, K.malachit); P.kreska([[0, 0], [0, -5]], 0.24, K.malachitJ, { lamana: true }); for (const s of [-1, 1]) P.kreska([[0, -1.4], [s * 2.6, -3]], 0.2, K.malachitJ, { lamana: true }); P.obrys(L, 0.18, K.malachitC); }

/** Cała postać. */
export function patron(P, o = {}) {
  const { szata = K.cynober, plaszcz = K.lapis, pas = K.zloto, typNimbu = 'kolo', kolNimbu = K.cynober, cera = 0, obrot = 0.4, lewa = {}, prawa = {}, rekwizyt = null, rx = 0, ry = -58, rs = 1, udrapowanie = 'himation', sinopia = false, g = {} } = o, U = K.umbra;
  const s = obrot >= 0 ? 1 : -1;
  if (!o.bezNimbu) P.uk(obrot * 0.4, -91.4, 1, 0, () => nimb(P, typNimbu, 11.4, kolNimbu));
  // płaszcz z tyłu
  const tyl = splajn([[-3, -83.5], [-10.8, -80.4], [-13, -66], [-12.4, -46], [-13.6, -24], [-14.6, -10], [-11, -7.4], [-8, -9], [8, -9], [11, -7.4], [14.6, -10], [13.6, -24], [12.4, -46], [13, -66], [10.8, -80.4], [3, -83.5]], 5, true); P.pole(tyl, ciem(plaszcz, 0.38)); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) falda(P, [[q * (10.6 + i * 0.4), -66], [q * (11 + i * 0.8), -40], [q * (11.6 + i * 1.1), -11]], 0.8, ciem(plaszcz, 0.3)); P.obrys(tyl, 0.28, U, { a: 0.8 });
  // buty
  for (const q of [-1, 1]) { const b = splajn([[q * 3.4, -6], [q * 6.4, -5.6], [q * 8.6, -1.6], [q * 8.2, 0.6], [q * 5, 1], [q * 3, -1.4]], 5, true); P.pole(b, '#4b2416'); P.blik([[q * 5, -4.6], [q * 7, -2.4], [q * 8, -0.6]], 0.28, 2, 0.4, K.cynoberJ); P.obrys(b, 0.22, U); }
  // chiton
  const ch = splajn([[-2.8, -84.2], [-10.6, -80.6], [-9.8, -70], [-8.4, -59], [-10.4, -48], [-11, -28], [-12.4, -7], [-8.6, -4.4], [-4.4, -6.2], [0, -4], [4.4, -6.2], [8.6, -4.4], [12.4, -7], [11, -28], [10.4, -48], [8.4, -59], [9.8, -70], [10.6, -80.6], [2.8, -84.2]], 6, true);
  P.pole(ch, szata); P.przytnij(ch, () => {
    P.plama(-8 * s, -40, 9, ciem(szata, 0.5), 0.75, 40); P.plama(4.6 * s, -36, 5, jasn(szata, 0.35), 0.6, 18); P.plama(3 * s, -72, 5, jasn(szata, 0.35), 0.6, 7);
    for (let i = 0; i < 9; i++) { const x = -9 + i * 2.25; falda(P, [[x * 0.62, -55], [x * 0.9 + 0.5, -34], [x * 1.12, -6]], 0.75 + (i % 3) * 0.4, szata); }
    for (const q of [-1, 1]) { falda(P, [[q * 8, -78], [q * 5, -69], [q * 5.6, -60]], 0.8, szata); P.blik([[q * 4, -52], [q * 4.8, -42], [q * 5, -28]], 0.42, 5, 0.86 * -q, jasn(szata, 0.8), 0.9); P.blik([[q * 3.2, -78], [q * 4.6, -72], [q * 4, -66]], 0.36, 4, 0.7 * -q, jasn(szata, 0.8), 0.85); }
    P.prost(-14, -11.4, 28, 3.2, K.zloto, { zl: 1 }); P.prost(-14, -12.2, 28, 0.6, K.kosc); P.prost(-14, -8.2, 28, 0.6, K.kosc); for (let i = -7; i <= 7; i++) { P.pole([[i * 1.9 - 0.65, -9.8], [i * 1.9, -10.8], [i * 1.9 + 0.65, -9.8], [i * 1.9, -8.8]], i % 2 ? K.lapis : K.cynober); }
    if (o.fartuch) { const f = splajn([[-6, -60], [-6.6, -36], [-7.4, -16], [0, -14.4], [7.4, -16], [6.6, -36], [6, -60]], 6, true); P.pole(f, K.kosc); P.plama(-5 * s, -38, 5, '#8d7a5e', 0.7, 24); for (let i = -2; i <= 2; i++) falda(P, [[i * 2, -57], [i * 2.5, -38], [i * 2.9, -17]], 0.6, K.kosc, { c: 0.4, j: 0.6 }); P.obrys(f, 0.24, U); if (o.fartuch !== true) o.fartuch(P); }
  });
  P.obrys(ch, 0.3, U, { a: 0.9 });
  P.przytnij(ch, () => { P.kreska([[-4.6, -84], [-3.6, -79.4], [0, -77.6], [3.6, -79.4], [4.6, -84]], 2.1, K.zloto, { zl: 1, ksz: [1, 1, 1] }); for (let i = -3; i <= 3; i++) P.kolo(i * 1.15, -78 - Math.abs(i) ** 1.8 * 0.36, 0.42, i % 2 ? K.lapis : K.cynober); P.prost(-10, -60.4, 20, 2.6, pas, pas === K.zloto ? { zl: 1 } : {}); P.obrys([[-10, -60.4], [10, -60.4], [10, -57.8], [-10, -57.8]], 0.2, U); });
  if (udrapowanie === 'himation') {
    P.zap().oba((c) => c.scale(s, 1));
    const hi = splajn([[2.4, -84], [10.8, -80.8], [12.4, -68], [11.4, -56], [12.6, -40], [13.6, -23], [9.4, -20], [2, -18.4], [-6, -16.4], [-12.4, -14.6], [-12, -34], [-10.8, -50], [-5, -56.4], [1.6, -64], [3.4, -74]], 6, true);
    P.pole(hi, plaszcz); P.przytnij(hi, () => { P.plama(9, -40, 8, ciem(plaszcz, 0.55), 0.8, 26); P.plama(-6, -34, 6.5, jasn(plaszcz, 0.35), 0.7, 13);
      for (let i = 0; i < 10; i++) { const t = i / 9; falda(P, [[9.8, -57 + t * 3], [4 - t * 3, -50 + t * 12], [-11.6 + t * 18, -44 + t * 26]], 0.8 + (i % 2) * 0.55, plaszcz, { d: 0.9 }); }
      for (let i = 0; i < 4; i++) falda(P, [[4 + i * 2.1, -82], [5 + i * 1.7, -71], [7 + i * 1.1, -59]], 0.7, plaszcz);
      P.blik([[1, -47], [-5, -41], [-8, -30]], 0.5, 6, 1.05, jasn(plaszcz, 0.82), 0.92); P.blik([[-2, -30], [-5, -25], [-9, -20]], 0.42, 5, 0.9, jasn(plaszcz, 0.82), 0.9); P.blik([[5, -79], [6.6, -72], [7.6, -64]], 0.4, 4, -0.9, jasn(plaszcz, 0.82), 0.88);
      P.kreska([[2.4, -84], [3.4, -74], [1.6, -64], [-5, -56.4], [-10.8, -50]], 1.3, K.zloto, { zl: 1, ksz: [1, 1, 1] }); P.kreska([[13.6, -23], [9.4, -20], [2, -18.4], [-6, -16.4], [-12.4, -14.6]], 1.3, K.zloto, { zl: 1, ksz: [1, 1, 1] }); });
    P.obrys(hi, 0.3, U, { a: 0.9 });
    // kaskada przez przedramię
    const ka = [[9.6, -58], [14, -58.4], [16.4, -46], [15.2, -42], [17.6, -36], [15.8, -32], [18, -25], [15, -21.6], [13.2, -26], [12, -20], [10, -24.6]]; P.pole(ka, jasn(plaszcz, 0.12)); P.przytnij(ka, () => { falda(P, [[11, -57], [12, -42], [12.4, -24]], 1.2, plaszcz); falda(P, [[13, -57], [14.6, -44], [15.4, -25]], 1.1, plaszcz); P.pole([[15.2, -42], [17.6, -36], [13, -38]], podszewka(o)); P.pole([[15.8, -32], [18, -25], [13.6, -27]], podszewka(o)); }); P.obrys(ka, 0.28, U); P.kreska([[15, -21.6], [13.2, -26], [12, -20], [10, -24.6]], 0.7, K.zloto, { zl: 1, lamana: true, ksz: [1, 1, 1] });
    P.odd();
  }
  if (rekwizyt && !o.nadDlonia) P.uk(rx, ry, rs, 0, () => (typeof rekwizyt === 'function' ? rekwizyt(P) : REKWIZYTY[rekwizyt](P, o.tekst)));
  const R = { p: { S: [-9.4, -77], E: [-14.4, -62], W: [-6, -57], k: 0.9, ...prawa }, l: { S: [9.4, -77], E: [14.4, -62], W: [6, -57], k: -0.9, ...lewa } };
  for (const [q, r] of Object.entries(R)) { ramie(P, r.S, r.E, r.W, r.kol ?? (q === (s > 0 ? 'l' : 'p') && udrapowanie === 'himation' ? jasn(plaszcz, 0.06) : jasn(szata, 0.08))); P.uk(r.W[0], r.W[1], r.sk ?? 1.12, r.k, () => { if (r.narzedzia) dlonNarzedzi(P); else dlon(P, { typ: r.typ ?? 'chwyt', cera, chrom: r.chrom, lustr: q === 'l' ? -1 : 1 }); }); }
  if (rekwizyt && o.nadDlonia) P.uk(rx, ry, rs, 0, () => (typeof rekwizyt === 'function' ? rekwizyt(P) : REKWIZYTY[rekwizyt](P, o.tekst)));
  if (!o.bezGlowy) P.uk(obrot * 0.5, -91.6, 1.12, obrot * 0.05, () => glowa(P, { cera, obrot, ...g }));
}
const podszewka = (o) => o.podszewka ?? K.cynober;

/** Katalog patronów: każdy z rzemiosłem, imieniem i nimbem. */
export const PATRONI = {
  chirurzka: { imie: 'BRONKA OD SZWÓW', szata: '#4f8f86', plaszcz: K.kosc, podszewka: K.cynober, typNimbu: 'kolo', kolNimbu: K.lapis, obrot: 0.45, fartuch: true, udrapowanie: 'kitel', lewa: { E: [17, -64], W: [15.6, -76], k: 0.12, narzedzia: true, sk: 1.35 }, prawa: { E: [-14.6, -63], W: [-7.4, -55], k: 0.6, typ: 'otwarta' }, g: { nakrycie: 'chirurg', kolN: K.malachit, kolN2: K.kosc, wszczep: 'skron', krotkie: true, wlosy: '#b5532a' } },
  kurier: { imie: 'KURIER DYMITR', szata: K.ochra, plaszcz: K.malachit, typNimbu: 'szesc', kolNimbu: K.malachit, obrot: -0.5, cera: 1, rekwizyt: 'paczka', rx: 1, ry: -56, rs: 1.1, lewa: { W: [8.6, -54], k: -0.7 }, prawa: { W: [-7.4, -54], k: 0.7 }, g: { nakrycie: 'helm', kolN: K.lapis, kolN2: K.zloto, wszczep: 'oko' } },
  piekarka: { imie: 'WANDA OD CEBULARZY', szata: '#b0512f', plaszcz: K.ochra, podszewka: K.malachit, typNimbu: 'kwadrat', kolNimbu: K.malachit, obrot: 0.3, cera: 2, fartuch: true, rekwizyt: 'cebularz', rx: 0, ry: -60, rs: 1.15, lewa: { E: [16, -64], W: [10.8, -55], k: -0.6 }, prawa: { E: [-16, -64], W: [-10.8, -55], k: 0.6 }, g: { nakrycie: 'czepek', kolN: K.cynober, kolN2: K.kosc, wiek: 1, wlosy: '#7a6a58' } },
  trolejbusiarka: { imie: 'ZOFIA OD SZELEK', udrapowanie: 'kitel', szata: K.lapis, plaszcz: K.cynober, podszewka: K.ochra, typNimbu: 'zab', kolNimbu: K.cynober, obrot: -0.4, cera: 0, rekwizyt: 'kierownica', rx: 0, ry: -60, rs: 1.05, lewa: { E: [16, -65], W: [9, -58], k: -0.5 }, prawa: { E: [-16, -65], W: [-9, -58], k: 0.5 }, nadDlonia: false, g: { nakrycie: 'czapka', kolN: K.lapis, kolN2: K.zloto, krotkie: true } },
  winiarz: { imie: 'STARY MARCIN', szata: K.malachit, plaszcz: K.wino, podszewka: K.ochra, typNimbu: 'kwadrat', kolNimbu: K.wino, obrot: 0.5, cera: 1, rekwizyt: 'grona', rx: -14.4, ry: -70, rs: 1.15, nadDlonia: true, prawa: { E: [-16, -66], W: [-14, -78], k: 0, typ: 'chwyt' }, lewa: { W: [6, -56], k: -0.8, typ: 'otwarta' }, g: { nakrycie: 'kapelusz', kolN: '#8a6a34', kolN2: K.cynober, broda: '#b9ab93', wiek: 1, wlosy: '#a89a82' } },
  zegarmistrzyni: { imie: 'HELENA OD MINUT', szata: '#6b3a58', plaszcz: K.ochra, podszewka: K.lapis, typNimbu: 'zab', kolNimbu: K.ochra, obrot: 0.35, cera: 2, rekwizyt: 'zegar', rx: 0, ry: -58, rs: 1.05, lewa: { W: [7.4, -53], k: -0.7 }, prawa: { W: [-7.4, -53], k: 0.7 }, g: { nakrycie: 'opaska', kolN: K.cynober, kolN2: K.zloto, wlosy: '#8a8272', wiek: 1, wszczep: 'oko' } },
  pamiec: { imie: 'IGNACY OD WSPOMNIEŃ', szata: '#7c4a63', plaszcz: K.ochra, podszewka: K.lapis, typNimbu: 'dlug', kolNimbu: K.lapis, obrot: -0.45, cera: 1, rekwizyt: 'flakon', rx: -13, ry: -70, rs: 1.1, nadDlonia: true, prawa: { E: [-16.6, -62], W: [-13, -65], k: 0, typ: 'chwyt' }, lewa: { E: [15, -62], W: [8, -64], k: -0.4, typ: 'otwarta', chrom: true }, g: { nakrycie: 'opaska', kolN: K.lapis, kolN2: K.zloto, wlosy: '#8f887c', krotkie: true, wiek: 1, wszczep: 'oko' } },
  ogrodniczka: { imie: 'JADWIGA Z DACHÓW', szata: K.glejta, plaszcz: '#8a3a2a', podszewka: K.malachit, typNimbu: 'kwadrat', kolNimbu: K.glejta, obrot: 0.4, cera: 3, rekwizyt: 'kosz', rx: 0, ry: -57, rs: 1.15, lewa: { W: [8.8, -54], k: -0.6 }, prawa: { W: [-8.8, -54], k: 0.6 }, g: { nakrycie: 'chusta', kolN: K.ochra, kolN2: K.cynober, wlosy: '#1c120c' } },
};
