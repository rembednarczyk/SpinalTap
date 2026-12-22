// IKONOSTAS: ściana-miasto za Bramą Krakowską. Rzędy nisz wielkości kamienic, między nimi ulice, na górze attyka i gloria.
import * as THREE from 'three';
import { Zestaw, los, lerp, mac, macOsie, przeciagnij, PROFILE, mapy, plyta, klocek, gzyms, profilGzymsu, zwoj, wytlocz } from '../ornament/baza.js';
import { siec, siecPromienista, uproscSiec, przytnij, naloz, okrag, serce, lukL, gwiazdaL, ramkaMapy, rozeta, wielokat, przesun } from '../ornament/siec.js';
import { sterczyna, lisWinny, muszla } from '../ornament/detale.js';
import { plytaKozla } from '../ornament/koziol.js';
import { V, jak, pasMotywow, drzewo, domek, zwis, Okna, Ruch, patron, PATRONI } from './wspolne.js';

const T = Math.PI * 2;
/** Wnętrze niszy: półwalec z konchą. a: promień, hs: wysokość ściany, d: głębokość. uv: 0..1 po łuku i po wysokości. */
function wnetrze(a, hs, d, n, m, zeber = 9) {
  const P = [], U = [], I = [], H = hs + a, rz = []; rz.push(0, hs); for (let i = 1; i <= m; i++) rz.push(hs + a * i / m);
  for (let j = 0; j < rz.length; j++) for (let i = 0; i <= n; i++) { const t = i / n * Math.PI, y = rz[j], f = y > hs ? Math.asin(Math.min(1, (y - hs) / a)) : 0, c = Math.cos(f), zb = y > hs ? 1 - 0.05 * Math.pow(Math.abs(Math.cos(t * zeber)), 2) * c : 1; P.push(-Math.cos(t) * a * c * (i === 0 || i === n ? 1 : zb), y, -Math.sin(t) * d * c * zb); U.push(i / n, y / H); }
  for (let j = 0; j < rz.length - 1; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i, q = p + n + 1; I.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const polKolo = (a, d, y, n = 12) => { const g = plyta([[-a, 0], ...Array.from({ length: n - 1 }, (_, i) => { const t = (i + 1) / n * Math.PI; return [-Math.cos(t) * a, -Math.sin(t) * d]; }), [a, 0]], 1); g.rotateX(-Math.PI / 2); g.applyMatrix4(mac(0, y, 0, 0, 0, 0, 1, -1, -1)); return g; };

/**
 * opcje: szer 804, wys 600 (skalują całość), promien wklęsłości 1000, gleb 58, ziarno, jakosc 'high'|'phone'|'dal',
 * postacie (true), godlo (true), kolejka (true), lampy (true), cele: Vector3[] w układzie bryły (liny do miasta), ptaki (true), materialy
 */
export function ikonostas({ szer = 804, wys = 600, promien = 1000, gleb = 58, ziarno = 1, jakosc = 'high', postacie = true, godlo = true, kolejka = true, lampy = true, galerie = true, domy = true, ptaki = true, cele = [], materialy = {} } = {}) {
  const j = jak(jakosc), hi = j.detal > 1, RJ = hi ? 'phone' : 'dal', z = new Zestaw('ikonostas'), rnd = los(ziarno), R = promien, mp = mapy.wklesla(R), ok = new Okna(j, ziarno, 0.6), ruch = new Ruch(ziarno);
  const Fr = (u, v, h = 0) => ramkaMapy(mp, u, v, h, 1, 0.5), kolW = [112, 86, 77, 68, 61, 54], kolR = [5, 5, 4, 4, 3, 2], rzH = [104, 92, 80, 80, 62], ulH = 14, rodz = ['nisza', 'nisza', 'tondo', 'nisza', 'tondo'];
  const y0 = [], yg = []; { let y = 8; for (let r = 0; r < 5; r++) { y0[r] = y; y += rzH[r]; yg[r] = y; y += ulH; } }
  const kol = []; { for (let i = -5; i <= 5; i++) { const k = Math.abs(i); let x = 0; for (let q = 0; q < k; q++) x += (kolW[q] + kolW[q + 1]) / 2; kol.push({ i, x: Math.sign(i) * x, w: kolW[k], rz: kolR[k], w0: [0, 7, 0, 6, 0, 5][k] }); } }
  const szc = (k) => yg[k.rz - 1] + ulH, okW = hi ? 3.6 : 5.2, pietro = hi ? 4 : 6, profil = PROFILE.daszek, lista = [], pil = 15;
  const listwa = (l, o, m) => z.dodaj('listwy', przeciagnij(l, { profil: hi ? PROFILE.prosta : profil, czapki: false, ...o }), m);
  // cokół
  for (const k of kol) z.dodaj('korpus', klocek(-k.w / 2 - 0.6, 0, -gleb, k.w + 1.2, 8, gleb + 7), Fr(k.x, 0, k.w0));
  let nr = 0;
  for (const k of kol) {
    const F0 = Fr(k.x, 0, k.w0), top = szc(k);
    // korpus z tyłu z oknami bocznymi i tylnymi
    if (k.i === 0) { z.dodaj('korpus', klocek(-k.w / 2, yg[1] + ulH, -gleb, k.w, top - yg[1] - ulH, gleb - 34), F0); } else z.dodaj('korpus', klocek(-k.w / 2 - 0.5, 0, -gleb, k.w + 1, top, gleb - 34), F0);
    for (let r = 0; r < k.rz; r++) {
      if (k.i === 0 && r < 2) continue; // brama
      const w = k.w - pil, h = rzH[r], F = Fr(k.x, y0[r], k.w0);
      if (rodz[r] === 'nisza') {
        const a = Math.min(w / 2 - 5.5, h * 0.36), hs = h - a - 9, d = Math.min(a * 0.95, 30), id = nr++; const ar = [[-a, 0.01], ...lukL(0, hs, a, Math.PI, 0, j.luki).p, [a, 0.01]];
        z.dodaj('korpus', plyta([[-k.w / 2, 0], [-a, 0], ...lukL(0, hs, a, Math.PI, 0, j.luki).p, [a, 0], [k.w / 2, 0], [k.w / 2, h], [-k.w / 2, h]].reverse(), 5, { z: -5 }), F);
        z.dodaj('nisze', wnetrze(a, hs, d, hi ? 36 : 14, hi ? 9 : 4), F.clone().multiply(mac(0, 0, -2)), id); z.dodaj('stropy', polKolo(a, d, 0), F);
        lista.push({ id, rzad: r, kolumna: k.i, rodzaj: 'nisza', promien: a, szer: a * 2, wys: hs + a, gleb: d, macierz: F.clone() });
        listwa([{ p: ar }], { szer: 4.4, wys: 3 }, F); if (hi) listwa([{ p: [[-a - 4.2, 0.01], ...lukL(0, hs, a + 4.2, Math.PI, 0, j.luki).p, [a + 4.2, 0.01]] }], { szer: 1.3, wys: 1.4 }, F);
        // pachwiny: sieć lubelska
        const mo = Math.max(11, a * 0.55), wn = (u, v) => Math.abs(u) < k.w / 2 - pil / 2 - 0.6 && v < h - 1 && v > hs + 2 && Math.hypot(u, v - hs) > a + 5.4;
        const s = uproscSiec(przytnij(przesun(siec({ kol: 2 * Math.ceil(w / mo / 2), rzad: Math.ceil((a + 9) / mo) + 1, modul: mo, wzor: ['gwiazda', 'kolo'], ramka: false }), 0, h - mo * (Math.ceil((a + 9) / mo) + 1) / 2 - 0.5), wn), mo * j.tol * 1.6, true); listwa(s.linie, { szer: mo * 0.09, wys: 1.3 }, F); for (const q of s.wezly) z.dodaj('zloto', rozeta(q.typ, RJ), F.clone().multiply(mac(q.x, q.y, 0.6, 0, 0, 0, q.r)));
        // okna w węgarach
        for (let y = 3; y < hs - 4; y += pietro) for (const l of [-1, 1]) for (let q = 0; q < 2; q++) { const x = a + 5.6 + q * okW; if (x > k.w / 2 - pil / 2 - 1.2) break; ok.dodaj(F.clone().multiply(mac(l * (x + okW * 0.3), y, 0.1, 0, 0, 0, okW * 0.55, pietro * 0.62, 1)), 1); }
        if (galerie) for (let y = 9; y < hs + a * 0.25; y += hi ? 9.5 : 19) { // galerie w głębi: skala wnętrza
          const q = y > hs ? Math.cos(Math.asin((y - hs) / a)) : 1; z.dodaj('stropy', wstega(a * q, d * q, 2.6, 0.9, hi ? 16 : 8), F.clone().multiply(mac(0, y, -2))); const no = hi ? 14 : 8; for (let b = 1; b < no; b++) { const t = b / no * Math.PI; ok.dodaj(F.clone().multiply(mac(-Math.cos(t) * a * q * 0.985, y + 1.6, -2 - Math.sin(t) * d * q * 0.985, 0, -(t - Math.PI / 2), 0, a * 0.1, 4.4, 1)), 0.8); } }
        // cokół postaci: trzy kondygnacje i taras z drzewami
        const ph = Math.min(14, hs * 0.2), pr = d * 0.72; z.dodaj('korpus', polWalec(a * 0.78, pr, ph, hi ? 18 : 8), F); z.dodaj('stropy', polWalec(a * 0.82, pr * 1.05, 1.2, hi ? 18 : 8), F.clone().multiply(mac(0, ph, 0)));
        for (let y = 1.6; y < ph - 2; y += pietro) for (let q = 1; q < 14; q++) { const t = q / 14 * Math.PI; ok.dodaj(F.clone().multiply(mac(-Math.cos(t) * a * 0.78, y, Math.sin(t) * pr, 0, t - Math.PI / 2, 0, a * 0.075, pietro * 0.58, 1)), 1); }
        if (postacie) { const fig = z.f ||= []; fig.push([F.clone().multiply(mac(0, ph + 1, -d * 0.12, 0, 0, 0, (hs + a - ph) * 0.8)), id, (hs + a - ph) * 0.8, a]); }
        z.b ||= []; for (let q = 0; q < 6; q++) z.b.push(F.clone().multiply(mac((q / 5 * 2 - 1) * a * 0.72, ph + 1, Math.sqrt(1 - (q / 5 * 2 - 1) ** 2 * 0.5) * pr * 0.2, 0, rnd() * 6, 0, rnd.od(5, 8))));
      } else {
        const a = Math.min(w / 2 - 7, h * 0.33), cy = h * 0.5, id = nr++, n = j.luki * 2; // tondo w gwieździe i sercach
        z.dodaj('korpus', plyta([[-k.w / 2, 0], [k.w / 2, 0], [k.w / 2, h], [-k.w / 2, h]], 5, { z: -5, otwory: [okrag(0, cy, a, n).p.slice().reverse()] }), F);
        z.dodaj('nisze', misa(a, a * 0.42, hi ? 40 : 18, hi ? 5 : 3), F.clone().multiply(mac(0, cy, -2)), id); lista.push({ id, rzad: r, kolumna: k.i, rodzaj: 'tondo', promien: a, szer: 2 * a, wys: 2 * a, gleb: a * 0.42, macierz: F.clone().multiply(mac(0, cy, 0)) });
        listwa([okrag(0, cy, a + 0.8, n)], { szer: 4.4, wys: 3.6 }, F);
        const Rg = Math.min(h * 0.49, w * 0.49); listwa([gwiazdaL(0, cy, Rg + 1.5, a + 3.6, 8), { p: [[-w / 2, 1.6], [w / 2, 1.6], [w / 2, h - 1.6], [-w / 2, h - 1.6]], zamk: true }], { szer: 2.4, wys: 2.2 }, F);
        for (const l of [-1, 1]) for (const v of [-1, 1]) { const hx = w / 2 - 2.5, hy = h / 2 - 2.5, dl = Math.max(9, Math.hypot(hx, hy) - a - 7), ang = Math.atan2(v * hy, l * hx); listwa([serce(l * hx, cy + v * hy, dl * 0.98, dl * 0.86, ang + Math.PI, hi ? 26 : 12)], { szer: 2, wys: 1.8 }, F); z.dodaj('zloto', rozeta(1, RJ), F.clone().multiply(mac(l * hx - Math.cos(ang) * dl * 0.62, cy + v * hy - Math.sin(ang) * dl * 0.62, 0.5, 0, 0, 0, dl * 0.17))); }
        z.dodaj('stropy', klocek(-w / 2, 0.2, 0, w, 1.2, 3.4), F);
        for (let y = 3; y < h - 4; y += pietro) for (const l of [-1, 1]) for (let q = 0; q < 6; q++) { const x = w / 2 - 2.2 - q * okW; if (Math.hypot(x, y + 2 - cy) < a + 7 || Math.hypot(x, y + 2 - cy) > a + 22) continue; ok.dodaj(F.clone().multiply(mac(l * x, y, 0.1, 0, 0, 0, okW * 0.5, pietro * 0.6, 1)), 0.55); }
        if (postacie) { (z.f ||= []).push([F.clone().multiply(mac(0, cy - a * 0.92, -a * 0.2, 0, 0, 0, a * 1.5)), id, a * 1.5, a]); }
      }
    }
  }
  /* brama królewska: przejazd na wylot, w podniebieniu pełna lubelska kolebka */
  {
    const k = kol[5], h = yg[1] + ulH, a = 41, hs = h - a - 13, F = Fr(0, 0), ar = [[-a, 0.01], ...lukL(0, hs, a, Math.PI, 0, j.luki * 2).p, [a, 0.01]], ks = [[-k.w / 2, 0], [-a, 0], ...lukL(0, hs, a, Math.PI, 0, j.luki * 2).p, [a, 0], [k.w / 2, 0], [k.w / 2, h], [-k.w / 2, h]].reverse();
    z.dodaj('korpus', plyta(ks, gleb + 5, { z: -gleb }), F); listwa([{ p: ar }], { szer: 6.5, wys: 5 }, F); listwa([{ p: [[-a - 6.2, 0.01], ...lukL(0, hs, a + 6.2, Math.PI, 0, j.luki * 2).p, [a + 6.2, 0.01]] }], { szer: 1.8, wys: 2.4 }, F.clone().multiply(mac(0, 0, 4)));
    const dl = Math.PI * a, mo = dl / 6, S = uproscSiec(siec({ kol: 2, rzad: 6, modul: mo, wzor: ['serca', 'gwiazda', 'kolo'], prop: 1 }), mo * j.tol, !hi), sk = (gleb + 5) / (2 * mo);
    const kolebka = (u, v, q, o) => { const t = v / a; return o.set(Math.sin(t) * (a - q), hs + Math.cos(t) * (a - q), 5 - (gleb + 5) / 2 - u * sk); }; z.dodaj('listwy', przeciagnij(S.linie, { szer: mo * 0.085, wys: 1.8, profil: hi ? PROFILE.prosta : profil, mapa: kolebka, krok: hi ? 4 : 7, czapki: false }), F);
    for (const q of S.wezly) z.dodaj('zloto', rozeta(q.typ, RJ), F.clone().multiply(ramkaMapy(kolebka, q.x, q.y, 1, q.r, 0.3)));
    // piony bramy: okna w ościeżach i w murze
    for (let y = 9; y < hs - 6; y += pietro) { for (const l of [-1, 1]) { for (let q = 0; q < (hi ? 11 : 5); q++) if (!hi || (q % 4 !== 3 && Math.round((y - 9) / pietro) % 6 !== 5)) ok.dodaj(F.clone().multiply(mac(l * a, y, -3 - q * gleb / (hi ? 11 : 5), 0, -l * Math.PI / 2, 0, 3, pietro * 0.62, 1)), 0.8); } }
    const mo2 = 15, s = uproscSiec(przytnij(przesun(siec({ kol: 8, rzad: 5, modul: mo2, wzor: ['kwadrat', 'serca', 'gwiazda'], ramka: false }), 0, h - 5 * mo2 / 2 - 1), (u, v) => Math.abs(u) < k.w / 2 - pil / 2 - 1 && v < h - 1.5 && v > hs + 3 && Math.hypot(u, v - hs) > a + 9), mo2 * j.tol, true); listwa(s.linie, { szer: 1.5, wys: 1.6 }, F.clone().multiply(mac(0, 0, 5))); for (const q of s.wezly) z.dodaj('zloto', rozeta(q.typ, RJ), F.clone().multiply(mac(q.x, q.y, 5.6, 0, 0, 0, q.r)));
    z.dodaj('stropy', klocek(-a, 7, -gleb, 2 * a, 1.4, gleb + 6), F); z.kotwice.brama = { macierz: F.clone(), szer: 2 * a, wys: hs + a };
  }
  /* ulice między rzędami: fryz z sieci, galeria, gzyms, latarnie, drzewa */
  for (let r = 0; r < 5; r++) for (const k of kol) {
    if (k.rz <= r || (k.i === 0 && r < 2 && r === 0)) continue; const F = Fr(k.x, yg[r], k.w0), w = k.w + 1.2, wys2 = k.i === 0 && r === 1 ? 5 : 0, sz = 8, W2 = k.w / 2 + 0.6;
    z.dodaj('stropy', klocek(-W2, 0, -30, w, 1.4, 38 + wys2), F); z.dodaj('stropy', klocek(-W2, ulH - 1.6, -34, w, 1.6, 42.5 + sz + wys2), F); z.dodaj('stropy', klocek(-W2, ulH - 3, -34, w, 1.4, 40 + sz * 0.7 + wys2), F); z.dodaj('korpus', klocek(-W2, 6.6, -34, w, ulH - 9.6, 40 + wys2), F); z.dodaj('korpus', klocek(-W2, 0, -30, w, 7, 31), F);
    const zf = 6 + wys2, pas = pasMotywow(k.w - 2, 5.6, j); listwa(pas.map((l) => ({ ...l, p: l.p.map(([x, y]) => [x, y + 9.1]) })), { szer: 0.62, wys: 0.8, profil }, F.clone().multiply(mac(0, 0, zf)));
    const np = Math.round(k.w / (hi ? 6 : 10)); z.p ||= []; z.l ||= []; for (let q = 0; q <= np; q++) { const x = -k.w / 2 + q * k.w / np; z.p.push(F.clone().multiply(mac(x, 1.4, zf - 0.8, 0, 0, 0, 1, 5.3, 1))); if (q < np) z.l.push(F.clone().multiply(mac(x + k.w / np / 2, 5.4, zf - 2.4, 0, 0, 0, 0.8))); }
    // zielona krawędź i drzewa na dachu ulicy (podstawa następnego rzędu)
    z.b ||= []; const nd = Math.round(k.w / 9), ost = r === k.rz - 1; for (let q = 0; q < nd; q++) z.b.push(F.clone().multiply(mac(-k.w / 2 + (q + 0.5) * k.w / nd + rnd.od(-2, 2), ulH, zf + sz - 1.4, 0, rnd() * 6, 0, rnd.od(3, 5.4))));
    if (domy && !ost) { let x = -k.w / 2 + 9.5; z.d ||= []; const lu = k.w * 0.13; while (x < k.w / 2 - 10) { const a = rnd.od(5, 8), H = rnd.od(8, 14.5); if (Math.abs(x + a / 2) > lu * (0.6 + rnd() * 0.5) && x + a < k.w / 2 - 8.5) { const M = F.clone().multiply(mac(x + a / 2, ulH - 0.1, zf + 2.4, 0, 0, 0, a * 0.96, H, 6.4)); z.d.push(M); for (let y = 1; y < H * 0.72; y += 3.2) for (const u of a > 6.2 ? [-0.3, 0, 0.3] : [-0.22, 0.22]) ok.dodaj(F.clone().multiply(mac(x + a / 2 + u * a, ulH + y, zf + 5.95, 0, 0, 0, 1.1, 1.8, 0.6)), 1); } x += a + (rnd() < 0.18 ? 3 : 0.1); } }
  }
  /* kolumny: wieże mieszkalne owinięte winoroślą */
  const kc = [], str = [], lis = [];
  for (let i = 0; i < 12; i++) {
    const L = kol[i - 1], P = kol[i], x = P ? P.x - P.w / 2 : L.x + L.w / 2, rzN = Math.max(L?.rz ?? 0, P?.rz ?? 0), br = L?.i === 0 || P?.i === 0, r0 = 7.4;
    for (let r = 0; r < rzN; r++) {
      const F = Fr(x, y0[r]), h = rzH[r], q = r0 - r * 0.45, zp = (br && r < 2 ? 6 : 1) + Math.max(L && L.rz > r ? L.w0 : 0, P && P.rz > r ? P.w0 : 0); const M = F.clone().multiply(mac(0, 0, zp)); kc.push([M, q, h, r]);
      z.dodaj('korpus', polWalec(q, q, h, hi ? 14 : 8), M); z.dodaj('stropy', polWalec(q * 1.3, q * 1.3, 5, 8), M); z.dodaj('stropy', polWalec(q * 1.2, q * 1.2, 2.2, 8), M.clone().multiply(mac(0, h - 9, 0))); z.dodaj('stropy', kapitel(q, 7, hi ? 14 : 8), M.clone().multiply(mac(0, h - 7, 0)));
      for (let y = 6; y < h - 10; y += pietro) { str.push(M.clone().multiply(mac(0, y + pietro * 0.8, 0, 0, 0, 0, q * 1.07, 0.7, q * 1.07))); const n = hi ? 6 : 4, na = Math.floor(y / pietro) % 7 === 3; if (!na) for (let b = 0; b < n; b++) { const t = ((b + 0.5) / n + (b % 2 ? -0.022 : 0.022)) * Math.PI - Math.PI / 2; ok.dodaj(M.clone().multiply(mac(Math.sin(t) * q, y + 0.7, Math.cos(t) * q, 0, t, 0, q * 0.2, pietro * 0.55, 1)), 0.92); } }
      // winorośl: wstęga ogrodów po linii śrubowej
      const W = mapy.walec(q * 1.05), sn = i < 6 ? 1 : -1, pts = Array.from({ length: hi ? 34 : 16 }, (_, b, n = hi ? 33 : 15) => { const t = b / n; return [t, sn * Math.sin(t * Math.PI * 3 + r) * q * 1.25, 6 + t * (h - 16)]; }); z.dodaj('zielen', przeciagnij([{ p: pts.map((p) => [p[1], p[2]]) }], { szer: 2, wys: 1.3, profil, mapa: W }), M);
      const nl = hi ? 9 : 4; for (let b = 0; b < nl; b++) { const p = pts[Math.round((b + 0.5) / nl * (pts.length - 1))]; lis.push(M.clone().multiply(ramkaMapy(W, p[1] + (b % 2 ? 2.4 : -2.4), p[2], 1.2, 1, 0.2)).multiply(mac(0, 0, 0, rnd.od(-0.3, 0.3), 0, (b % 2 ? -1 : 1) * 1.1, rnd.od(4, 5.4)))); }
    }
  }
  z.egz('stropy', polWalec(1, 1, 1, hi ? 14 : 6), str, {}, 'stropyKolumn'); z.egz('zielen', lisWinny('phone'), lis, {}, 'liscie');
  /* zwieńczenia: attyka schodkowa, woluty między stopniami, sterczyny na osiach kolumn */
  for (let i = 0; i < 12; i++) { const L = kol[i - 1], P = kol[i], x = P ? P.x - P.w / 2 : L.x + L.w / 2, y = Math.max(L ? szc(L) : 0, P ? szc(P) : 0), sr = Math.min(Math.abs(L?.i ?? 9), Math.abs(P?.i ?? 9)); const H = 46 - sr * 3.4, wp = Math.max(L && szc(L) === y ? L.w0 : 0, P && szc(P) === y ? P.w0 : 0); z.dodaj('korpus', klocek(-7, 0, -13, 14, H * 0.2, 20), Fr(x, y, wp)); sterczyna({ h: H, rodzaj: i % 2 ? 'wazon' : 'obelisk', jakosc: 'phone', z, m: Fr(x, y + H * 0.18, -3 + wp) }); for (let q = 0; q < 3; q++) ok.dodaj(Fr(x, y + 2 + q * 2.4, wp).multiply(mac((q - 1) * 3.6, 0, 7, 0, 0, 0, 2, 2.6, 1)), 1); }
  for (const k of kol) {
    if (k.i === 0) continue; const y = szc(k), F = Fr(k.x, y, k.w0), w = k.w - 14, H = 19, sg = Math.sign(k.i), sas = kol.find((q) => q.i === k.i - sg), dy = szc(sas) - y;
    if (dy < 1) szczyt(z, F, w, H * 1.25, j, listwa); else { // woluta-przypora do wyższego stopnia
      const s = zwoj([-sg * w * 0.5 + sg * 8, dy * 0.86], [sg * w * 0.34, 9], { rodzaj: 'S', obrA: 1.35, obrB: 1.6, ostr: 0.35, lustro: sg > 0, krokKat: hi ? 0.35 : 0.6 }); listwa([{ ...s }], { szer: 11, wys: 5 }, F.clone().multiply(mac(0, 0, 2))); listwa([{ ...s }], { szer: 11, wys: 14, profil: PROFILE.plaska }, F.clone().multiply(mac(0, 0, -12)));
      z.dodaj('zloto', rozeta(0, RJ), F.clone().multiply(mac(s.p.at(-1)[0], s.p.at(-1)[1], 6, 0, 0, 0, 5))); z.dodaj('zloto', rozeta(0, RJ), F.clone().multiply(mac(s.p[0][0], s.p[0][1], 6, 0, 0, 0, 4)));
      const m = s.p.length >> 1; z.dodaj('korpus', wytlocz([[-sg * w * 0.56, 0], [sg * w * 0.3, 0], ...s.p.slice(Math.round(m * 0.62), Math.round(m * 1.35)).reverse(), [-sg * w * 0.56, dy * 0.72]].map((p) => (sg > 0 ? p : p)).sort(() => 0).map((p) => p)[0] ? wielokatDodatni([[-sg * w * 0.56, 0], [sg * w * 0.3, 0], ...s.p.slice(Math.round(m * 0.62), Math.round(m * 1.35)).reverse(), [-sg * w * 0.56, dy * 0.72]]) : [], 9), F.clone().multiply(mac(0, 0, -4)));
      for (let q = 0; q < 3; q++) z.b.push(F.clone().multiply(mac(sg * w * (0.1 + q * 0.16), 0, 5, 0, 0, 0, 7)));
    }
  }
  for (const sg of [-1, 1]) { // skrzydła: wielka woluta schodzi z drugiej ulicy do ziemi
    const xk = sg * (kol[10].x + kol[10].w / 2 + 6), H = szc(kol[10]) - 12, F = Fr(xk, 0, 0), s = zwoj([sg * 10, H * 0.86], [sg * 62, 24], { rodzaj: 'S', obrA: 1.4, obrB: 1.7, ostr: 0.4, lustro: sg < 0, krokKat: hi ? 0.3 : 0.6 }), m = s.p.length; listwa([s], { szer: 17, wys: 7 }, F.clone().multiply(mac(0, 0, 4))); listwa([s], { szer: 17, wys: 30, profil: PROFILE.plaska }, F.clone().multiply(mac(0, 0, -26)));
    z.dodaj('korpus', wytlocz(wielokatDodatni([[-sg * 8, 0], [sg * 62, 0], ...s.p.slice(Math.round(m * 0.3), Math.round(m * 0.72)).reverse(), [-sg * 8, H * 0.8]]), 22), F.clone().multiply(mac(0, 0, -11))); for (const q of [s.p[0], s.p.at(-1)]) z.dodaj('zloto', rozeta(0, RJ), F.clone().multiply(mac(q[0], q[1], 9, 0, 0, 0, 8)));
    z.dodaj('korpus', klocek(sg > 0 ? -8 : -86, 0, -30, 94, 9, 38), F); for (let q = 0; q < 26; q++) for (let y = 13; y < H * 0.75; y += pietro) { const x = q * 3.6 - 6; if (x > 52 - y * 0.42 || y > H * 0.7) continue; ok.dodaj(F.clone().multiply(mac(sg * x, y, 0.1, 0, 0, 0, 1.6, pietro * 0.6, 1)), Math.floor(q / 3) % 3 === 2 ? 0 : 1); } }
  for (const sg of [-1, 1]) { const xk = sg * (kol[10].x + kol[10].w / 2 + 6), F = Fr(xk, 0, 0); for (let y = 12; y < 150; y += pietro * 3) { const b = Math.min(58, 60 - y * 0.42); z.dodaj('stropy', klocek(sg > 0 ? -8 : 8 - b - 8, y, -12, b + 8, 1, 13.4), F); } }
  /* gloria: ażurowa rozeta z kozłem, korona ściany */
  {
    const Rg = 58, yc = yg[4] + ulH + Rg + 9, F = Fr(0, yc, -4), S = uproscSiec(siecPromienista({ r: Rg, ramion: 16, r0: 0.56 }), Rg * j.tol * 0.35, false), M = F.clone();
    for (const st of [1, -1]) { const MM = M.clone().multiply(mac(0, 0, 0, 0, st > 0 ? 0 : Math.PI, 0)); listwa(S.linie.slice(2 * 0), { szer: 2.5, wys: 3 }, MM); if (st > 0) for (const q of S.wezly.slice(1)) z.dodaj('zloto', rozeta(q.typ, RJ), MM.clone().multiply(mac(q.x, q.y, 1.6, 0, 0, 0, q.r))); }
    listwa([okrag(0, 0, Rg + 1.5, j.luki * 4)], { szer: 7, wys: 6 }, M.clone().multiply(mac(0, 0, -2))); listwa([okrag(0, 0, Rg + 1.5, j.luki * 4)], { szer: 7, wys: 6 }, M.clone().multiply(mac(0, 0, -2, 0, Math.PI, 0)));
    for (let i = 0; i < 16; i++) { const t = (i + 0.5) / 16 * T; if (Math.sin(t) < -0.6) continue; const dl = i % 2 ? 13 : 19; z.dodaj('zloto', promyk(dl), M.clone().multiply(mac(Math.cos(t) * (Rg + 4), Math.sin(t) * (Rg + 4), 0, 0, 0, t - Math.PI / 2))); }
    for (let i = 0; i < 64; i++) { const t = i / 64 * T; ok.dodaj(M.clone().multiply(mac(Math.cos(t) * (Rg + 1.5), Math.sin(t) * (Rg + 1.5) - 0.9, 3.2, 0, 0, 0, 1.7, 1.8, 1)), 1); }
    if (godlo) { for (const g of plytaKozla(0.075, { gr: 0.004 }, hi ? 0.006 : 0.014)) z.dodaj('koziol', g, M.clone().multiply(mac(1.5, -29, -2.2, 0, 0, 0, 58))); } z.dodaj('stropy', klocek(-30, -Rg - 9, -8, 60, 12, 16), M); for (const l of [-1, 1]) { const s = zwoj([l * 17, -Rg + 16], [l * 48, -Rg + 1], { rodzaj: 'S', obrA: 1.3, obrB: 1.5, lustro: l < 0, ostr: 0.35 }); listwa([s], { szer: 8, wys: 4 }, M.clone().multiply(mac(0, 0, 2))); listwa([s], { szer: 8, wys: 10, profil: PROFILE.plaska }, M.clone().multiply(mac(0, 0, -7))); }
    z.kotwice.gloria = { macierz: M.clone(), promien: Rg };
  }
  /* postacie z nimbami */
  if (z.f && postacie) {
    const nim = new Zestaw(), S = uproscSiec(siecPromienista({ r: 1, ramion: 12, r0: 0.62, serca: false }), 0.03, true); nim.dodaj('a', przeciagnij([S.linie[0], S.linie[2], ...Array.from({ length: hi ? 24 : 8 }, (_, i, A, k = hi ? 24 : 8) => ({ p: [[Math.cos(i / k * T) * 0.64, Math.sin(i / k * T) * 0.64], [Math.cos(i / k * T) * 0.98, Math.sin(i / k * T) * 0.98]], w: 0.6 }))], { szer: 0.075, wys: 0.06, profil })); const ng = nim.geometria('a'), dysk = new THREE.CircleGeometry(0.99, hi ? 32 : 16);
    PATRONI.forEach((p, q) => { const f = z.f.filter((_, i) => (z.f[i][1] * 5 + 2) % PATRONI.length === q); if (!f.length) return; z.egz('postacie', patron(p, hi ? 0.034 : 0.06), f.map((x) => x[0]), { aId: new Float32Array(f.map((x) => x[1])) }, 'patron_' + p); });
    z.egz('zloto', ng, z.f.map((x) => x[0].clone().multiply(mac(0, 0.905, -0.06, 0, 0, 0, 0.17))), { aId: new Float32Array(z.f.map((x) => x[1])) }, 'nimby'); z.egz('zloto', dysk, z.f.map((x) => x[0].clone().multiply(mac(0, 0.905, -0.065, 0, 0, 0, 0.17))), { aId: new Float32Array(z.f.map((x) => x[1])) }, 'nimbyTarcze');
  }
  if (z.d) { z.egz('domy', domek(hi).mur, z.d, { aLos: new Float32Array(z.d.map(() => rnd())) }, 'domy'); z.egz('dachy', domek(hi).dach, z.d, { aLos: new Float32Array(z.d.map(() => rnd())) }, 'dachy'); }
  z.egz('stropy', slupek(), z.p, {}, 'arkady'); if (lampy) z.egz('swiatla', new THREE.OctahedronGeometry(1, 0), z.l, {}, 'latarnie'); if (j.drzewa) z.egz('drzewa', drzewo(hi), z.b.filter(() => rnd() < j.drzewa), {}, 'drzewa');
  ok.gotowe(z);
  /* kolejka linowa: cięciwy między skrzydłami i liny do miasta */
  if (kolejka) {
    const pt = (u, v, h) => mp(u, v, h, V()), tory = [[pt(-330, yg[2] + 20, 14), pt(60, yg[1] + 40, 12), 26], [pt(330, yg[1] + 22, 14), pt(-120, yg[3] + 6, 12), 34], [pt(-230, yg[3] + 26, 12), pt(230, yg[3] + 26, 12), 40], ...cele.map((c, i) => [pt((i % 2 ? 1 : -1) * (60 + i * 40), yg[2] + 14, 14), c, 24])];
    for (const [a, b, f] of tory) { const p = zwis(a, b, f, 40); z.dodaj('liny', rurka(p, 0.32)); z.dodaj('liny', rurka(p.map((q) => q.clone().add(V(0, -1.4, 0))), 0.2)); ruch.tor(p, 3, 13, 0.006); }
  }
  if (ptaki) { ruch.stado(V(-60, 455, 190), 130, 26, 4.5); ruch.stado(V(210, 250, 230), 90, 18, 4.5); } ruch.wstaw(z);
  z.kotwice.nisze = lista; z.kotwice.rzedy = y0.map((y, i) => ({ y, h: rzH[i], ulica: yg[i] })); const w = z.gotowe(materialy); w.group.scale.set(szer / 804, wys / 606, szer / 804); w.update = (t = 0) => ruch.krok(w.czesci, t); w.update(0); return w;
}
const rurka = (p, r) => { const n = p.length, P = [], N = [], I = []; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = k / 3 * T + 0.5; P.push(p[i].x, p[i].y + Math.sin(a) * r, p[i].z + Math.cos(a) * r); N.push(0, Math.sin(a), Math.cos(a)); } for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = i * 3 + (k + 1) % 3; I.push(a, b, a + 3, b, b + 3, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 6), 2)); g.setIndex(I); return g; };
export { rurka };
const wielokatDodatni = (p) => { let s = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; s += a[0] * b[1] - a[1] * b[0]; }); return s < 0 ? p.reverse() : p; };
const promyk = (d) => { const g = new THREE.ConeGeometry(1.5, d, 4); g.translate(0, d / 2, 0); return g.index ? g.toNonIndexed() : g; };
/** Balkon-wstęga po wewnętrznym łuku niszy, wysięg s do środka, grubość g. */
function wstega(a, d, s, g, n) { const P = [], N = [], I = []; for (let i = 0; i < n; i++) { const p = [i, i + 1].map((k) => { const t = k / n * Math.PI; return [[-Math.cos(t) * a, -Math.sin(t) * d], [-Math.cos(t) * (a - s), -Math.sin(t) * (d - s)], [Math.cos(t), Math.sin(t)]]; }), q = (v, nn, o) => { const b = P.length / 3; v.forEach((x, k) => { P.push(...x); N.push(...nn[k % nn.length]); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }; const [A, B] = p; q([[A[0][0], g, A[0][1]], [A[1][0], g, A[1][1]], [B[1][0], g, B[1][1]], [B[0][0], g, B[0][1]]], [[0, 1, 0]]); q([[A[0][0], 0, A[0][1]], [B[0][0], 0, B[0][1]], [B[1][0], 0, B[1][1]], [A[1][0], 0, A[1][1]]], [[0, -1, 0]]); const na = [A[2][0], 0, A[2][1]], nb = [B[2][0], 0, B[2][1]]; q([[A[1][0], g, A[1][1]], [A[1][0], 0, A[1][1]], [B[1][0], 0, B[1][1]], [B[1][0], g, B[1][1]]], [na, na, nb, nb]); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); G.setIndex(I); return G; }
const slupek = () => { const g = new THREE.CylinderGeometry(0.34, 0.42, 1, 6, 1, true); g.translate(0, 0.5, 0); return g; };
/** Półwalec (przód ku +z) z dachem i dnem. */
export function polWalec(a, d, h, n = 12) { const p = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * Math.PI; return [Math.cos(t) * a, Math.sin(t) * d]; }), P = [], N = [], U = [], I = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI, x = Math.cos(t) / a, y = Math.sin(t) / d, l = Math.hypot(x, y) || 1; for (const v of [0, h]) { P.push(p[i][0], v, p[i][1]); N.push(x / l, 0, y / l); U.push(t * a, v); } } for (let i = 0; i < n; i++) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } for (const [v, s] of [[0, -1], [h, 1]]) { const o = P.length / 3; for (const q of p) { P.push(q[0], v, q[1]); N.push(0, s, 0); U.push(q[0], q[1]); } for (let i = 1; i < n; i++) s < 0 ? I.push(o, o + i, o + i + 1) : I.push(o, o + i + 1, o + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
function kapitel(r, h, n) { const p = [[r, 0], [r * 1.05, h * 0.2], [r * 1.25, h * 0.55], [r * 1.55, h * 0.8], [r * 1.55, h]]; const g = new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), n, -Math.PI / 2, Math.PI); return g; }
/** Płytka misa (tondo) w głąb −z, uv jak kwadrat opisany na kole. */
function misa(a, d, n, m) { const P = [], U = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const q = 1 - j / m, t = i / n * T; P.push(Math.cos(t) * a * q, Math.sin(t) * a * q, -d * Math.sqrt(1 - q * q)); U.push(0.5 + Math.cos(t) * q / 2, 0.5 + Math.sin(t) * q / 2); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i, q = p + n + 1; I.push(p, p + 1, q, p + 1, q + 1, q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
/** Szczyt przęsła: dwie woluty, muszla, kula. */
function szczyt(z, F, w, H, j, listwa) {
  const RJ = j.detal > 1 ? 'phone' : 'dal';
  const a = w * 0.44, N = j.luki, p = [[-a, 0], [a, 0]]; for (let k = 1; k < N; k++) { const t = k / N * Math.PI; p.push([Math.cos(t) * a * (0.98 - 0.52 * Math.pow(Math.sin(t), 1.3)), H * 0.72 * Math.pow(Math.sin(t), 0.7)]); } z.dodaj('korpus', wytlocz(p, 6), F.clone().multiply(mac(0, 0, -2)));
  for (const l of [-1, 1]) listwa([zwoj([l * a * 0.38, H * 0.6], [l * a * 0.86, H * 0.17], { rodzaj: 'S', obrA: 1.35, obrB: 1.6, lustro: l < 0, ostr: 0.35, krokKat: j.detal > 1 ? 0.35 : 0.6 })], { szer: 4.6, wys: 3 }, F.clone().multiply(mac(0, 0, 1)));
  z.dodaj('stropy', muszla(H * 0.34, 9, 0.4, j.detal > 1), F.clone().multiply(mac(0, H * 0.62, 0))); z.dodaj('zloto', rozeta(2, RJ), F.clone().multiply(mac(0, H * 1.0, 0, 0, 0, 0, 2.4)));
}
