// Wielka tektura na elewacjach: dłoń kliniki i litery KOI wycięte z arkuszy, z prawdziwymi dziurami na okna i własnym cieniem na tynku.
import * as THREE from 'three';
import { ksztalty, kartka, sklejKartki, poleRysunku } from './arkusz.js';
import { wiel, obly, wstega, gwiazda } from './nozyczki.js';
import { PALCE, KOI_K, KOI_O, KOI_I, KOI_PLETWY } from './rysunki.js';

/** Dłoń: cztery palce, każdy z pionem okien, śródręcze i kciuk wystający poza kamienicę na sąsiada. */
export const DLON = (c) => {
  obly(c, [[2.0, 4.45, 1], [7.9, 4.45, 1], [8.9, 6.2], [9.1, 7.4], [8.9, 8.0, 1], [0.6, 8.0, 1], [0.7, 7.2], [1.3, 5.8]]);
  for (const u of PALCE) { const w = 0.84; wiel(c, [[u - w, 7.6], [u + w, 7.6], [u + w * 1.04, 10.2], [u + w * 0.9, 12.75], [u - w * 0.9, 12.75], [u - w * 1.04, 10.2]]); }
  obly(c, [[2.6, 4.7], [0.7, 5.3], [-0.9, 6.7], [-1.85, 8.5], [-2.0, 9.7], [-1.45, 10.15], [-0.75, 9.8], [-0.2, 8.6], [0.9, 7.9], [2.6, 8.2]]);
};
export function tektura({ p, quality, mat, K, mal }) {
  const tel = quality === 'phone', G = new THREE.Group(); G.name = 'tektura'; const el = (nr) => p.budynek(nr)?.elewacje.find((x) => x.glowna), k = tel ? 0.07 : 0.04;
  const okna = (c, dz, e, m = [0.04, 0.06, 0.12]) => { c.fillStyle = dz; for (const o of e.otwory) { const a = o.u0 - m[0], b = o.u1 + m[0], d = o.v0 - m[2], g = o.v1 + m[1]; wiel(c, [[a, d], [b, d], [b, g - 0.12], [b - 0.16, g], [a + 0.16, g], [a, g - 0.12]]); } };
  const arkusze = (nr, r, rys, { w, gr = 0.1, warstw = 2, krok = 0.16, z = true, tol = 0.03 }) => { const e = el(nr), pl = poleRysunku((c, dz) => { rys(c); if (z) okna(c, dz, e); }, r, k), M = e.macierz(0, 0, w); return Array.from({ length: warstw }, (_, i) => { const g = kartka(ksztalty(pl, -i * krok, tol, 0.05), { gr, z: i * gr, mapa: (x, y) => [x, y], tyl: i === 0 }); const d = g.attributes.dane; for (let q = 0; q < d.count; q++) d.setX(q, nr); return [g, M, [0, 0, 0]]; }); };
  const daj = (l, m) => { const s = new THREE.Mesh(sklejKartki(l), m); s.layers.enable(1); G.add(s); return s; };
  // klinika
  if (el(130)) { const r = [-2.3, 4.2, 9.5, 13]; daj(arkusze(130, r, DLON, { w: 0.42 }), mat({ k: K.cynober, faktura: 0.7 }));
    // zgięcia, paznokieć, pierścień, szew po operacji
    daj(arkusze(130, r, (c) => { for (const u of PALCE) wstega(c, [[u - 0.8, 10.12, 0.04], [u, 9.98, 0.2], [u + 0.8, 10.12, 0.04]]); obly(c, [[-1.8, 8.95], [-1.82, 9.7], [-1.45, 9.95], [-1.02, 9.6], [-1.12, 8.95]]); }, { w: 0.63, gr: 0.05, warstw: 1, z: false }), mat({ k: K.papier }));
    daj(arkusze(130, r, (c) => { const s = [[0.2, 7.2, 0.05], [2.2, 6.95, 0.17], [4.9, 7.2, 0.17], [7.2, 6.95, 0.17], [8.8, 7.25, 0.05]]; wstega(c, s); for (let i = 0; i < 11; i++) wiel(c, [[0.8 + i * 0.75, 6.72], [0.92 + i * 0.75, 6.72], [1.0 + i * 0.75, 7.44], [0.88 + i * 0.75, 7.44]]); }, { w: 0.63, gr: 0.05, warstw: 1, z: false }), mat({ k: K.tusz }));
    daj(arkusze(130, r, (c) => { const u = PALCE[2]; wiel(c, [[u - 1.02, 10.2], [u + 1.02, 10.2], [u + 1.0, 10.62], [u - 1.0, 10.62]]); gwiazda(c, u, 10.42, 0.62, 0.42, 9); }, { w: 0.64, gr: 0.09, warstw: 2, krok: 0.12, z: false }), mat({ k: K.musztarda })); }
  // KOI: kolory bierze z malowidła pod spodem, więc litera na tekturze i na tynku jest tą samą literą
  if (el(97)) { const r = [0.2, 2.2, 20.6, 18.1]; daj([...arkusze(97, r, KOI_PLETWY, { w: 0.34, warstw: 1 }), ...arkusze(97, r, KOI_K, { w: 0.42 }), ...arkusze(97, r, KOI_O, { w: 0.46, krok: 0.42 }), ...arkusze(97, r, KOI_I, { w: 0.42 })], mal); }
  return G;
}
