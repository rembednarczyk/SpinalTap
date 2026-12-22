// Koziołek wspinający się na winorośl: własny rysunek, jeden szkielet dla płaskiej sylwetki, reliefu i megabudowli.
// Układ: y w górę 0..1, kozioł patrzy w lewo (−x), oś z to grubość.
import * as THREE from 'three';
import { smin, lancuch, siatkaSDF, kontury } from './sdf.js';
import { plyta } from './baza.js';

const S = (pts, k, dz, gr) => ({ pts: lancuch(pts, dz ?? 3), k, gr });
export const SZKIELET = [
  // tułów: zad, brzuch, klatka, kłąb
  S([[0.205, 0.335, 0, 0.078], [0.165, 0.405, 0, 0.082], [0.095, 0.49, 0, 0.083], [0.025, 0.575, 0, 0.098], [-0.005, 0.64, 0, 0.082]], 0.05, 8, 'tulow'),
  // zmierzwiona sierść: kosmyki na piersi, brzuchu, udach i karku
  ...[[-0.062, 0.7, -0.098, 0.638, 0.026], [-0.05, 0.655, -0.092, 0.588, 0.03], [-0.03, 0.6, -0.066, 0.53, 0.032], [0.02, 0.505, -0.012, 0.44, 0.03], [0.055, 0.455, 0.03, 0.385, 0.028], [0.09, 0.4, 0.068, 0.325, 0.026], [0.235, 0.33, 0.278, 0.268, 0.03], [0.225, 0.27, 0.262, 0.212, 0.026], [0.11, 0.25, 0.06, 0.205, 0.024], [-0.01, 0.8, 0.012, 0.745, 0.02], [0.03, 0.74, 0.062, 0.685, 0.022], [0.075, 0.66, 0.112, 0.605, 0.022]].map(([a, b, c, d, r]) => S([[a, b, 0, r], [(a + c) / 2 + 0.004, (b + d) / 2, 0, r * 0.72], [c, d, 0, r * 0.12]], 0.02, 3, 'siersc')),
  // szyja i pierś
  S([[-0.01, 0.62, 0, 0.082], [-0.04, 0.70, 0, 0.062], [-0.062, 0.765, 0, 0.047], [-0.075, 0.815, 0, 0.041]], 0.05, 8, 'szyja'),
  // głowa: potylica, czoło, pysk
  S([[-0.068, 0.835, 0, 0.041], [-0.108, 0.822, 0, 0.036], [-0.152, 0.796, 0, 0.0245], [-0.186, 0.774, 0, 0.021]], 0.022, 3, 'glowa'),
  S([[-0.095, 0.8, 0, 0.026], [-0.135, 0.774, 0, 0.016], [-0.168, 0.757, 0, 0.0125]], 0.014, 3, 'glowa'),
  // broda
  S([[-0.142, 0.766, 0, 0.013], [-0.146, 0.728, 0, 0.0145], [-0.132, 0.69, 0, 0.0085], [-0.128, 0.668, 0, 0.002]], 0.008, 3, 'broda'),
  // rogi: długi łuk do tyłu
  ...[1, -1].map((s) => S([[-0.066, 0.862, 0.016 * s, 0.0195], [-0.05, 0.925, 0.03 * s, 0.0185], [0.0, 0.978, 0.05 * s, 0.0165], [0.07, 0.99, 0.068 * s, 0.0135], [0.135, 0.958, 0.08 * s, 0.0095], [0.17, 0.905, 0.086 * s, 0.0045]], 0.008, 4, 'rogi')),
  // uszy
  ...[1, -1].map((s) => S([[-0.045, 0.848, 0.03 * s, 0.011], [-0.005, 0.852, 0.062 * s, 0.0155], [0.042, 0.832, 0.082 * s, 0.003]], 0.01, 3, 'uszy')),
  // tylne nogi: udo, staw skokowy, pęcina
  S([[0.2, 0.345, 0.03, 0.08], [0.15, 0.255, 0.05, 0.062], [0.098, 0.2, 0.058, 0.04], [0.135, 0.145, 0.06, 0.0255], [0.17, 0.105, 0.06, 0.0205], [0.15, 0.055, 0.06, 0.0155], [0.135, 0.026, 0.06, 0.0175]], 0.03, 3, 'nogi'),
  S([[0.215, 0.33, -0.03, 0.078], [0.225, 0.24, -0.05, 0.058], [0.205, 0.185, -0.058, 0.036], [0.25, 0.14, -0.06, 0.0245], [0.29, 0.108, -0.06, 0.0205], [0.278, 0.055, -0.06, 0.0155], [0.266, 0.026, -0.06, 0.0175]], 0.03, 3, 'nogi'),
  // przednie nogi: jedna sięga w górę, druga ugięta
  S([[0.0, 0.6, 0.045, 0.06], [-0.05, 0.555, 0.06, 0.046], [-0.105, 0.56, 0.064, 0.0295], [-0.19, 0.615, 0.06, 0.0225], [-0.218, 0.63, 0.06, 0.021], [-0.268, 0.61, 0.058, 0.015], [-0.3, 0.602, 0.058, 0.0165]], 0.03, 3, 'nogi'),
  S([[0.01, 0.56, -0.045, 0.056], [-0.04, 0.5, -0.06, 0.044], [-0.095, 0.478, -0.064, 0.029], [-0.18, 0.495, -0.06, 0.022], [-0.206, 0.488, -0.06, 0.0205], [-0.228, 0.435, -0.058, 0.0145], [-0.236, 0.405, -0.058, 0.0165]], 0.03, 3, 'nogi'),
  // ogon
  S([[0.255, 0.385, 0, 0.026], [0.3, 0.425, 0, 0.022], [0.318, 0.47, 0, 0.0135], [0.306, 0.5, 0, 0.004]], 0.02, 3, 'ogon'),
];
export const KOPYTA = [[0.128, 0.0, 0.06], [0.259, 0.0, -0.06], [-0.322, 0.592, 0.058], [-0.24, 0.378, -0.058]];
export const OKO = [-0.1, 0.836, 0.034, 0.0095];
const kopyto = (i) => (i < 2 ? { a: [KOPYTA[i][0] + 0.004, 0.03, KOPYTA[i][2]], b: [KOPYTA[i][0], 0.0165, KOPYTA[i][2]] } : i === 2 ? { a: [-0.305, 0.601, 0.058], b: [-0.328, 0.594, 0.058] } : { a: [-0.236, 0.4, -0.058], b: [-0.24, 0.378, -0.058] });

/**
 * Pole kozła. bez: Set grup do pominięcia; tylko: Set grup; plaskie: rzut na xy (sylwetka); gr: pogrubienie.
 */
export function sdfKoziol({ bez = null, tylko = null, plaskie = false, gr = 0 } = {}) {
  const L = SZKIELET.filter((c) => !(bez?.has(c.gr)) && (!tylko || tylko.has(c.gr))).map((c) => ({ ...c, pl: c.gr === 'tulow' ? 0.86 : 1 })), kop = !(bez?.has('kopyta')) && (!tylko || tylko.has('kopyta'));
  return (x, y, z = 0) => {
    let d = 1e3;
    for (const c of L) {
      const p = c.pts; let q = 1e3;
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = plaskie ? 0 : b[2] - a[2], px = x - a[0], py = y - a[1], pz = plaskie ? 0 : (z - a[2]) / c.pl; let t = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t;
        const e = px - dx * t, f = py - dy * t, g = pz - dz * t, v = Math.sqrt(e * e + f * f + g * g) - (a[3] + (b[3] - a[3]) * t); if (v < q) q = v;
      }
      d = d > 1 ? q : smin(d, q, c.k);
    }
    if (kop) for (let i = 0; i < 4; i++) { const { a, b } = kopyto(i), dx = b[0] - a[0], dy = b[1] - a[1], px = x - a[0], py = y - a[1], pz = plaskie ? 0 : z - a[2]; let t = (px * dx + py * dy) / (dx * dx + dy * dy); t = t < 0 ? 0 : t > 1 ? 1 : t; const v = Math.hypot(px - dx * t, py - dy * t, pz) - (0.018 + 0.007 * t); d = smin(d, i < 2 ? Math.max(v, -y) : v, 0.006); }
    return d - gr;
  };
}

/** Kontury sylwetki [[x,y]...] (także osobno wg grup), do wycinanki, szyldu i tekstury. */
export const sylwetkaKozla = (opcje = {}, h = 0.006) => kontury(sdfKoziol({ ...opcje, plaskie: true }), -0.4, -0.02, 0.4, 1.04, h);
export const plytaKozla = (gr = 0.04, opcje = {}, h = 0.006) => sylwetkaKozla(opcje, h).map((k) => plyta(k, gr, { faza: gr * 0.25 }));

const _c = new Map();
/** Pełna rzeźba (albo relief, gdy splaszcz < 1) o wysokości 1. Części: cialo, rogi, kopyta. h: bok komórki siatki. */
export function rzezbaKozla({ h = 0.0085, splaszcz = 1 } = {}) {
  const kl = h + '/' + splaszcz; if (_c.has(kl)) return _c.get(kl);
  const mk = (o, lo, hi, hh) => { const f = sdfKoziol(o), g = siatkaSDF(splaszcz === 1 ? f : (x, y, z) => f(x, y, z / splaszcz) * Math.min(1, splaszcz * 1.5), lo, hi, hh); return g; };
  const z = 0.13 * splaszcz + 0.02;
  // sierść: drobne pasma liczone jako zaburzenie pola byłyby gubione przez siatkę, zostawiamy materiałowi
  const w = { cialo: mk({ bez: new Set(['rogi', 'kopyta']) }, [-0.36, -0.02, -z], [0.36, 0.92, z], h), rogi: mk({ tylko: new Set(['rogi']) }, [-0.12, 0.82, -z], [0.22, 1.03, z], h * 0.7), kopyta: mk({ tylko: new Set(['kopyta']) }, [-0.38, -0.02, -z], [0.32, 0.65, z], h * 0.7) };
  _c.set(kl, w); return w;
}
