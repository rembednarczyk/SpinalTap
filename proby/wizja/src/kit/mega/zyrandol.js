// ŻYRANDOL: dzielnica zawieszona na linach między trzema masztami. Obręcze z lubelskiej sieci, esownice, wiszące kamienice, sznury lamp.
import * as THREE from 'three';
import { Zestaw, los, lerp, mac, macOsie, przeciagnij, PROFILE, mapy, rura, klocek, zwoj, klamra } from '../ornament/baza.js';
import { siec, siecPromienista, uproscSiec, rozeta, ramkaMapy, serce, gwiazdaL } from '../ornament/siec.js';
import { lisWinny } from '../ornament/detale.js';
import { V, jak, drzewo, domek, zwis, Okna, Ruch, pasMotywow } from './wspolne.js';
import { rurka } from './ikonostas.js';

const T = Math.PI * 2;
const obrot = (p, n, a0 = 0, a = T) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(Math.max(0.01, q[0]), q[1])), n, a0, a);
/** Pierścień o przekroju prostokątnym: promienie r0..r1, y..y+h. */
const pierscien = (r0, r1, y, h, n) => obrot([[r0, y], [r1, y], [r1, y], [r1, y + h], [r1, y + h], [r0, y + h], [r0, y + h], [r0, y]], n).toNonIndexed();
const ostre = (g) => { g.computeVertexNormals(); return g; };

/**
 * opcje: wys 900 (maszty), srednica 550 (największa obręcz), maszty [[x,z],...] w układzie bryły (domyślnie trójkąt o promieniu 430), spod 285 (wysokość dolnego kolca),
 * ziarno, jakosc, trolejbusy, ptaki, girlandy, kryształy (gęstość 0..1), materialy
 */
export function zyrandol({ wys = 900, srednica = 550, maszty = null, spod = 285, ziarno = 1, jakosc = 'high', trolejbusy = true, ptaki = true, girlandy = true, krysztaly = 1, materialy = {} } = {}) {
  const j = jak(jakosc), hi = j.detal > 1, RJ = hi ? 'phone' : 'dal', z = new Zestaw('zyrandol'), rnd = los(ziarno), ok = new Okna(j, ziarno, 0.5), ruch = new Ruch(ziarno), N = hi ? 72 : 36, k = srednica / 470, lampy = [], kul = [], dom = [], dach = [], drz = [], kr = [];
  const M = maszty || [0, 1, 2].map((i) => { const a = -Math.PI / 2 + i * T / 3 + 0.36; return [Math.cos(a) * 430, Math.sin(a) * 430]; });
  const Y = (y) => spod + y; // układ lokalny żyrandola: 0 = czubek kolca, ok. 400 = korona
  const O = [{ y: 128, r: 214 * k, h: 19, ram: 12 }, { y: 228, r: 150 * k, h: 16, ram: 12 }, { y: 312, r: 82 * k, h: 13, ram: 6 }];
  /* trzon: toczona tralka z kondygnacjami */
  const tr = [[0, 0], [2, 8], [7, 18], [9, 26], [5, 34], [4, 38], [16, 46], [27, 58], [31, 70], [27, 82], [15, 92], [12, 98], [20, 104], [20, 112], [13, 118], [12, 150], [14, 176], [22, 190], [27, 202], [24, 214], [14, 224], [11, 232], [17, 238], [17, 244], [10, 250], [9, 282], [13, 296], [16, 306], [13, 316], [7, 324], [7, 330], [12, 336], [12, 342], [6, 348], [5, 372]].map(([r, y]) => [r * k, Y(y)]);
  z.dodaj('korpus', obrot(tr.slice(4), hi ? 40 : 20)); z.dodaj('zloto', obrot(tr.slice(0, 5), hi ? 24 : 12));
  const Rt = (y) => { for (let i = 0; i < tr.length - 1; i++) if (y >= tr[i][1] && y <= tr[i + 1][1]) return lerp(tr[i][0], tr[i + 1][0], (y - tr[i][1]) / (tr[i + 1][1] - tr[i][1] || 1)); return 0; };
  for (let y = Y(42); y < Y(370); y += hi ? 5.2 : 9) { const r = Rt(y); z.dodaj('stropy', pierscien(r * 0.9, r + 1.3, y, 1, hi ? 28 : 12)); const n = Math.max(6, Math.round(r * T / (hi ? 5 : 8))); for (let i = 0; i < n; i++) { const a = i / n * T; ok.dodaj(mac(Math.sin(a) * r, y + 1.6, Math.cos(a) * r, 0, a, 0, 2.2, 2.6, 1), 1); } }
  /* obręcze */
  O.forEach((o, q) => {
    const obw = T * o.r, W = mapy.walec(o.r), y0 = Y(o.y), mo = o.h, kol = Math.round(obw / mo / 2) * 2, S = uproscSiec(siec({ kol, rzad: 1, modul: obw / kol, prop: o.h / (obw / kol), wzor: [['serca', 'gwiazda'], ['kolo', 'serca'], ['gwiazda', 'romb']][q], ramka: false, symetria: false }), mo * j.tol * 1.4, true);
    for (const [s, w] of [[1, 1], ...(hi ? [[-1, 1]] : [])]) z.dodaj('listwy', przeciagnij(S.linie, { szer: mo * 0.1, wys: 1.7, profil: hi && s > 0 ? PROFILE.prosta : PROFILE.daszek, czapki: false, krok: hi ? 6 : 10, mapa: s > 0 ? (u, v, h, p) => W(u, v + y0 + o.h / 2, h, p) : (u, v, h, p) => W(-u, v + y0 + o.h / 2, -h - 1, p) }));
    for (const r of S.wezly) z.dodaj('zloto', rozeta(r.typ, RJ), ramkaMapy(W, r.x, r.y + y0 + o.h / 2, 0.9, r.r, 0.5));
    // pokłady: dolny i górny, gzymsy
    for (const [y, a, b, h] of [[y0 - 3.4, 13, 4.2, 2.2], [y0 - 1.4, 11, 2.6, 1.4], [y0 + o.h, 13, 2.6, 1.6], [y0 + o.h + 1.6, 14, 4.4, 2.2]]) z.dodaj('stropy', ostre(pierscien(o.r - a, o.r + b, y, h, N)));
    // zabudowa na obręczy: domy na przemian z drzewami, okna od wewnątrz i na zewnątrz
    const n = Math.round(obw / 9.5), yt = y0 + o.h + 3.8; for (let i = 0; i < n; i++) { const a = i / n * T, c = i % Math.round(n / o.ram); if (c === 0) continue; if (rnd() < 0.74) { const w = rnd.od(6.5, 9), h = rnd.od(9, 19) * (q ? 0.85 : 1), m = mac(Math.sin(a) * (o.r - 4.4), yt, Math.cos(a) * (o.r - 4.4), 0, a, 0); dom.push(m.clone().multiply(mac(0, 0, 0, 0, 0, 0, w, h, 9))); for (let y = 1.2; y < h * 0.7; y += 3.4) for (const u of [-0.27, 0.27]) for (const s of [1, -1]) ok.dodaj(m.clone().multiply(mac(u * w, y, 4.9 * s, 0, s > 0 ? 0 : Math.PI, 0, 1.5, 2, 0.7)), 0.9); } else drz.push(mac(Math.sin(a) * o.r, yt, Math.cos(a) * o.r, 0, rnd() * 6, 0, rnd.od(6, 9))); }
    for (let i = 0, m = Math.round(obw / (hi ? 7 : 12)); i < m; i++) { const a = i / m * T; lampy.push(mac(Math.sin(a) * (o.r + 3.6), y0 - 4.6, Math.cos(a) * (o.r + 3.6), 0, a, 0, 1.15)); }
    const konce = [];
    // ramiona: esownice od trzonu do obręczy, na końcu wieża-świeca z kloszem
    for (let i = 0; i < o.ram; i++) {
      const a = (i + (q === 1 ? 0.5 : 0)) / o.ram * T, F = mac(0, 0, 0, 0, a - Math.PI / 2, 0), yb = y0 + 2, r1 = Rt(Y(o.y - 24)) + 1; // płaszczyzna ramienia: x promień, y wysokość
      const wy = [34, 27, 20][q], L = o.r - r1, rs = o.r + wy, s = zwoj([r1 + L * 0.1, y0 - 34 + (q ? 9 : 0)], [rs + 2, y0 - 9], { rodzaj: 'S', obrA: 1.2, obrB: 1.3, ostr: 0.5, lustro: false, cien: 0.45, krokKat: hi ? 0.32 : 0.75 }), gr = 5 * (1 - q * 0.16);
      for (const st of [1, -1]) z.dodaj('listwy', przeciagnij([s], { szer: gr * 1.6, wys: gr * 0.75, profil: PROFILE.prosta }), F.clone().multiply(st > 0 ? mac() : new THREE.Matrix4().makeScale(1, 1, -1)));
      const e0 = s.p[0], e1 = s.p.at(-1); for (const e of [e0, e1]) for (const st of [1, -1]) z.dodaj('zloto', rozeta(0, RJ), F.clone().multiply(mac(e[0], e[1], st * gr * 0.5, 0, st > 0 ? 0 : Math.PI, 0, gr * 0.75)));
      if (hi) { const s2 = zwoj([lerp(e0[0], e1[0], 0.42), y0 - 4], [lerp(e0[0], e1[0], 0.74), y0 - 7], { rodzaj: 'C', obrA: 1.2, obrB: 1.2, ostr: 0.45, lustro: true, krokKat: 0.4 }); for (const st of [1, -1]) z.dodaj('listwy', przeciagnij([s2], { szer: gr * 0.8, wys: gr * 0.4, profil: PROFILE.prosta }), F.clone().multiply(st > 0 ? mac() : new THREE.Matrix4().makeScale(1, 1, -1))); }
      z.dodaj('stropy', klocek(r1 - 4, yb - 6, -2.6, L, 2.2, 5.2), F); // pomost nad esownicą, z latarniami
      for (let t = 0.12; t < 0.95; t += hi ? 0.09 : 0.18) for (const st of [1, -1]) lampy.push(F.clone().multiply(mac(r1 + L * t, yb - 1.6, st * 2.6, 0, 0, 0, 0.8)));
      const sw = F.clone().multiply(mac(rs - 2, y0 + 1, 0)), H = [58, 47, 36][q]; konce.push(V(Math.sin(a) * (rs + 1), y0 + 3, Math.cos(a) * (rs + 1))); // świeca
      z.dodaj('listwy', obrot([[1, -7], [4, -4], [10.5, -1], [12, 1], [10.5, 1.4]], hi ? 16 : 8), sw); z.dodaj('korpus', obrot([[7, 0], [8.4, 2], [8.4, 4], [4.8, 7], [4.2, H * 0.55], [5.6, H * 0.6], [7.2, H * 0.66], [7.2, H * 0.7], [3, H * 0.71]], hi ? 14 : 8), sw); for (let y = 8; y < H * 0.54; y += 4) for (let b = 0; b < 8; b++) ok.dodaj(sw.clone().multiply(mac(Math.sin(b / 8 * T) * 4.6, y, Math.cos(b / 8 * T) * 4.6, 0, b / 8 * T, 0, 1.6, 2.5, 0.8)), 1.2);
      z.dodaj('szklo', obrot([[4.2, 0], [6.4, 4], [6.6, 8], [4.4, 14], [1.4, 19], [0.05, 22]], hi ? 14 : 8), sw.clone().multiply(mac(0, H * 0.7, 0))); for (let b = 0; b < 6; b++) z.dodaj('zloto', rura(Array.from({ length: 6 }, (_, i2) => { const t = i2 / 5, r = [4.6, 6.9, 7, 4.8, 1.8, 0.3][i2]; return V(Math.sin(b / 6 * T) * r, H * 0.7 + t * 22, Math.cos(b / 6 * T) * r); }), 0.28, 3), sw); }
    // festony kryształów między końcami ramion
    if (girlandy) konce.forEach((a, i) => { const b = konce[(i + 1) % konce.length]; for (const [f, d] of [[a.distanceTo(b) * 0.24, 0], [a.distanceTo(b) * 0.38, 1]]) { const p = zwis(a, b, f, hi ? 16 : 9); z.dodaj('liny', rurka(p, 0.3)); const n = Math.round(a.distanceTo(b) / (hi ? 3.4 : 7)); for (let c = 1; c < n; c++) { const t = c / n * (p.length - 1), u = Math.floor(t), v = p[u].clone().lerp(p[u + 1], t - u); kr.push(mac(v.x, v.y - 1.4, v.z, 0, c, 0, d ? 1.25 : 1)); } } });
    // wiszące kamienice i ogrody pod obręczą
    const nw = [22, 14, 8][q]; for (let i = 0; i < nw; i++) { const a = (i + 0.5) / nw * T + 0.02, dl = rnd.od(12, 50) * (q ? 0.62 : 1), w = rnd.od(12, 19), h = rnd.od(20, 38) * (q ? 0.8 : 1), d = rnd.od(11, 14), F = mac(Math.sin(a) * (o.r - 3), y0 - 4 - dl - h * 1.12, Math.cos(a) * (o.r - 3), 0, a, 0); dom.push(F.clone().multiply(mac(0, 0, 0, 0, 0, 0, w, h, d)));
      z.dodaj('stropy', klocek(-w * 0.62, -1.6, -d * 0.62, w * 1.24, 1.6, d * 1.24), F); z.dodaj('stropy', klocek(-w * 0.54, h * 0.4, -d * 0.55, w * 1.08, 0.9, d * 1.1), F); z.dodaj('zloto', obrot([[0.05, -13], [1.6, -9], [0.9, -7], [3.4, -4.4], [w * 0.4, -1.6]], hi ? 12 : 6), F);
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) z.dodaj('liny', rurka([V(x * w * 0.56, 0, y * d * 0.56), V(x * w * 0.56, h * 1.12 + dl * 0.4, y * d * 0.5), V(x * w * 0.25, h * 1.12 + dl, y * d * 0.2)], 0.24), F);
      for (let y = 1.6; y < h * 0.72; y += 4) for (let u = -w * 0.36; u <= w * 0.37; u += w * 0.24) { ok.dodaj(F.clone().multiply(mac(u, y, d * 0.545, 0, 0, 0, w * 0.12, 2.5, 0.8)), 1.1); ok.dodaj(F.clone().multiply(mac(u, y, -d * 0.52, 0, Math.PI, 0, w * 0.12, 2.5, 0.8)), 1.1); } for (const x of [-1, 1]) { drz.push(F.clone().multiply(mac(x * w * 0.56, 0, d * 0.5, 0, 0, 0, rnd.od(4, 6)))); for (let y = 1.6; y < h * 0.66; y += 4) for (const u of [-0.25, 0.25]) ok.dodaj(F.clone().multiply(mac(x * w * 0.5, y, u * d, 0, x * Math.PI / 2, 0, 1.8, 2.5, 0.8)), 1.1); }
      const nk = Math.round((hi ? 8 : 4) * krysztaly); for (let c = 0; c < nk; c++) kr.push(F.clone().multiply(mac(0, -14 - c * 2.6, 0, 0, c, 0, 1.3 * (1 - c / nk * 0.6))));
    }
    // pionowe sznury kryształów między kamienicami
    const ns = Math.round((hi ? 96 : 26) * krysztaly * o.r / O[0].r); for (let i = 0; i < ns; i++) { const a = i / ns * T, dl = (10 + 13 * Math.pow(Math.abs(Math.sin(a * o.ram / 2)), 2)); for (let c = 0; c < dl / 2.7; c++) kr.push(mac(Math.sin(a) * (o.r + 1.4), y0 - 7 - c * 2.7, Math.cos(a) * (o.r + 1.4), 0, a + c, 0, c > dl / 2.7 - 1.2 ? 1.5 : 0.85)); }
  });
  /* girlandy lamp między obręczami i do korony: klasyczna sylwetka żyrandola */
  const kor = Y(372); if (girlandy) { const g = (r0, y0, r1, y1, n, f, lm) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * T, p = zwis(V(Math.sin(a) * r0, y0, Math.cos(a) * r0), V(Math.sin(a) * r1, y1, Math.cos(a) * r1), f, hi ? 14 : 8); z.dodaj('liny', rurka(p, 0.26)); for (let c = 1; c < lm; c++) { const t = c / lm * (p.length - 1), q = Math.floor(t), v = p[q].clone().lerp(p[Math.min(p.length - 1, q + 1)], t - q); kr.push(mac(v.x, v.y - 1.2, v.z, 0, a + c, 0, 1.05)); } } }; const y = O.map((o) => Y(o.y + o.h + 4)); g(O[0].r - 12, Y(O[0].y - 4), 9, Y(33), hi ? 40 : 20, 34, hi ? 46 : 22); g(O[0].r - 6, y[0], O[1].r, Y(O[1].y - 3), hi ? 48 : 24, 22, hi ? 26 : 12); g(O[1].r - 6, y[1], O[2].r, Y(O[2].y - 3), hi ? 36 : 18, 16, hi ? 20 : 10); g(O[2].r - 5, y[2], 7, kor - 6, hi ? 24 : 12, 10, hi ? 24 : 10); }
  // plafon w największej obręczy: rozeta widoczna z ulicy od spodu
  { const S = uproscSiec(siecPromienista({ r: O[1].r - 13, ramion: 12, r0: 0.2 }), 2.2 * (hi ? 1 : 2), true), D = mac(0, Y(O[1].y - 1), 0, Math.PI / 2, 0, 0); z.dodaj('listwy', przeciagnij(S.linie, { szer: 5, wys: 3, profil: hi ? PROFILE.prosta : PROFILE.daszek, czapki: false }), D); z.dodaj('listwy', przeciagnij(S.linie, { szer: 5, wys: 2, profil: PROFILE.daszek, czapki: false }), D.clone().multiply(new THREE.Matrix4().makeScale(1, 1, -1))); for (const q of S.wezly.slice(1)) z.dodaj('zloto', rozeta(q.typ, RJ), D.clone().multiply(mac(q.x, q.y, 1.6, 0, 0, 0, q.r * 1.2))); }
  // korona
  z.dodaj('zloto', obrot([[5, 0], [14, 3], [16, 6], [12, 9], [7, 12], [10, 18], [12, 26], [8, 36], [3, 44], [0.05, 52]].map(([r, y]) => [r * k, kor + y]), hi ? 24 : 12)); for (let i = 0; i < 8; i++) z.dodaj('zloto', lisWinny('phone'), mac(0, kor + 8, 0, 0, i / 8 * T, 0).multiply(mac(0, 0, 13 * k, -0.5, 0, 0, 12)));
  /* maszty: ażurowe wieże z siecią, zwieńczone barokowym hełmem jak Brama Krakowska */
  const hw = (t) => lerp(22, 7.6, Math.pow(t, 0.7)), Hm = wys - 96, naM = (m, y, dx = 0, dz = 0) => V(m[0] + dx, y, m[1] + dz);
  const maszt = new Zestaw(); {
    const pie = hi ? 13 : 9, ys = [70]; { let y = 70; for (let i = 0; i < pie; i++) ys.push(0); let s = 0; const w = Array.from({ length: pie }, (_, i) => Math.pow(0.93, i)); w.forEach((q) => { s += q; }); w.forEach((q, i) => { y += (Hm - 70) * q / s; ys[i + 1] = y; }); }
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) maszt.dodaj('stropy', rura(ys.map((y) => { const q = hw(y / Hm); return V(a * q, y, b * q); }), (t) => lerp(3.4, 1.5, t), hi ? 8 : 5));
    for (let i = 0; i < pie; i++) { const y0 = ys[i], y1 = ys[i + 1], w0 = hw(y0 / Hm), w1 = hw(y1 / Hm); const pr = (y1 - y0) / (w0 + w1), rz = pr > 1.5 ? 2 : 1, S = uproscSiec(siec({ kol: 1, rzad: rz, modul: 2, prop: 1 / rz, wzor: [['gwiazda', 'serca'], ['kolo', 'owal'], ['serca', 'romb']][i % 3], ramka: false, symetria: false }), 2 * j.tol * 1.3, true);
      const st = (u, v, h, o) => { const t = (v + 1) / 2; return o.set(u * lerp(w0, w1, t), lerp(y0, y1, t), lerp(w0, w1, t) + h); }; const g = przeciagnij(S.linie, { szer: 0.12, wys: 1.4, profil: PROFILE.daszek, mapa: st, czapki: false }); for (let b = 0; b < 4; b++) maszt.dodaj('listwy', g, mac(0, 0, 0, 0, b * Math.PI / 2, 0)); for (const q of S.wezly) for (let b = 0; b < 4; b++) maszt.dodaj('zloto', rozeta(q.typ, RJ), mac(0, 0, 0, 0, b * Math.PI / 2, 0).multiply(ramkaMapy(st, q.x, q.y, 1, 1, 0.01)).multiply(mac(0, 0, 0, 0, 0, 0, q.r * (w0 + w1) / 2)));
      maszt.dodaj('stropy', klocek(-w1 - 3, y1 - 1, -w1 - 3, 2 * w1 + 6, 2.2, 2 * w1 + 6)); }
    // trzon mieszkalny w środku ażuru i piętra
    maszt.dodaj('korpus', (() => { const g = new THREE.CylinderGeometry(hw(1) * 0.6, hw(0.08) * 0.52, Hm - 40, 8).toNonIndexed(); g.translate(0, (Hm - 40) / 2 + 40, 0); return ostre(g); })());
    // cokół z arkadą
    for (const [y, h, w] of [[0, 9, 46], [9, 34, 38], [43, 27, 27]]) { maszt.dodaj('korpus', klocek(-w, y, -w, 2 * w, h, 2 * w)); maszt.dodaj('stropy', klocek(-w - 2.4, y + h - 2.4, -w - 2.4, 2 * w + 4.8, 2.4, 2 * w + 4.8)); }
    for (let b = 0; b < 4; b++) { const F = mac(0, 0, 0, 0, b * Math.PI / 2, 0); maszt.dodaj('listwy', przeciagnij(pasMotywow(70, 11, j), { szer: 1.3, wys: 1.4, profil: PROFILE.daszek }), F.clone().multiply(mac(0, 33, 38))); maszt.dodaj('listwy', przeciagnij([0, 1, 2].map((i) => ({ p: [[-24 + i * 24 - 8, 9], [-24 + i * 24 - 8, 17], ...Array.from({ length: 9 }, (_, q) => { const t = Math.PI - q / 8 * Math.PI; return [-24 + i * 24 + Math.cos(t) * 8, 17 + Math.sin(t) * 8]; }), [-24 + i * 24 + 8, 9]] })), { szer: 2.2, wys: 1.8, profil: PROFILE.prosta }), F.clone().multiply(mac(0, 0, 38))); }
    // hełm: ośmiobok, cebula, latarnia, iglica
    const w = hw(1); maszt.dodaj('korpus', ostre(obrot([[w * 1.5, Hm], [w * 1.5, Hm + 24]], 8).toNonIndexed())); maszt.dodaj('stropy', ostre(obrot([[w * 1.4, Hm + 22], [w * 1.95, Hm + 25], [w * 1.95, Hm + 28], [w * 1.2, Hm + 28]], 8).toNonIndexed())); maszt.dodaj('stropy', ostre(obrot([[w * 1.4, Hm - 2], [w * 1.85, Hm], [w * 1.85, Hm + 2], [w * 1.2, Hm + 2]], 8).toNonIndexed()));
    maszt.dodaj('dachy', ostre(obrot([[1.85, 28], [1.8, 31], [1.15, 36], [1.3, 41], [1.42, 46], [1.25, 51], [0.8, 55], [0.5, 57]].map(([r, y]) => [r * w, Hm + y]), 8).toNonIndexed())); maszt.dodaj('szklo', ostre(obrot([[0.48, 57], [0.48, 67]].map(([r, y]) => [r * w, Hm + y]), 8).toNonIndexed())); maszt.dodaj('dachy', ostre(obrot([[0.72, 67], [0.7, 69], [0.4, 72], [0.55, 76], [0.42, 80], [0.12, 84], [0.07, 92]].map(([r, y]) => [r * w, Hm + y]), 8).toNonIndexed())); maszt.dodaj('zloto', new THREE.SphereGeometry(1.9, 10, 8), mac(0, Hm + 90, 0)); maszt.dodaj('zloto', new THREE.ConeGeometry(0.6, 12, 5), mac(0, Hm + 96, 0));
    M.forEach((m, i) => { const a = Math.atan2(-m[0], -m[1]), F = mac(m[0], 0, m[1], 0, a, 0); z.wstaw(maszt, F); for (let y = 46; y < Hm - 8; y += hi ? 5 : 9) { const r = lerp(hw(0.08) * 0.52, hw(1) * 0.6, (y - 40) / (Hm - 40)) * 0.93; for (let b = 0; b < 8; b++) { const t = (b + 0.5) / 8 * T; ok.dodaj(F.clone().multiply(mac(Math.sin(t) * r, y, Math.cos(t) * r, 0, t, 0, r * 0.4, 2.8, 1)), 1); } } for (let y = 12; y < 40; y += 5) for (let b = 0; b < 4; b++) for (let u = -33; u <= 33; u += 5.4) ok.dodaj(F.clone().multiply(mac(0, 0, 0, 0, b * Math.PI / 2, 0)).multiply(mac(u, y, 38, 0, 0, 0, 2.3, 3, 1)), Math.abs(((u + 36) % 24) - 12) < 8 && y < 24 ? 0 : 0.9); for (let b = 0; b < 8; b++) { const t = b / 8 * T + T / 16; ok.dodaj(F.clone().multiply(mac(Math.sin(t) * w * 1.39, Hm + 8, Math.cos(t) * w * 1.39, 0, t, 0, 4, 9, 1)), 2); } kul.push(mac(m[0], Hm + 90, m[1], 0, 0, 0, 4)); });
  }
  /* liny nośne i tory trolejbusów */
  const g = (a, b, f, r = 0.8, n = 30) => { const p = zwis(a, b, f, n); z.dodaj('liny', rurka(p, r)); return p; };
  M.forEach((m, i) => {
    const kat = Math.atan2(m[0], m[1]), gora = Hm - 8, L = Math.hypot(m[0], m[1]); g(naM(m, gora), V(Math.sin(kat) * 8, kor + 14, Math.cos(kat) * 8), 34, 1.5);
    for (const d of [-0.62, -0.3, 0.3, 0.62]) { const a = kat + d, o = O[0]; g(naM(m, gora - 26), V(Math.sin(a) * o.r, Y(o.y + o.h + 4), Math.cos(a) * o.r), 12, 0.95); } for (const d of [-0.45, 0.45]) { const a = kat + d, o = O[1]; g(naM(m, gora - 12), V(Math.sin(a) * o.r, Y(o.y + o.h + 4), Math.cos(a) * o.r), 16, 0.9); } for (const d of [0]) { const o = O[2]; g(naM(m, gora - 4), V(Math.sin(kat) * o.r, Y(o.y + o.h + 4), Math.cos(kat) * o.r), 20, 0.9); }
    const n = M[(i + 1) % M.length]; g(naM(m, gora), naM(n, gora), 60, 1.1, 40); // lina wierzchołkowa między masztami
    if (trolejbusy) for (const d of [-0.14, 0.14]) { const a = kat + d, u = V(-Math.cos(kat), 0, Math.sin(kat)).multiplyScalar(d * 60), p = g(naM(m, 178).add(u), V(Math.sin(a) * (O[0].r + 5), Y(O[0].y + 2), Math.cos(a) * (O[0].r + 5)), 13, 0.55, 24); z.dodaj('liny', rurka(p.map((q) => q.clone().add(V(0, 0.2, 0)).add(V(Math.cos(kat) * 1.6, 0, -Math.sin(kat) * 1.6))), 0.4)); ruch.tor(p, 3, 16, 0.012 * Math.sign(d)); p.filter((_, q) => q % 2 && q < 23).forEach((q) => lampy.push(mac(q.x, q.y + 1.2, q.z, 0, 0, 0, 0.8))); }
  });
  if (trolejbusy) { const p = Array.from({ length: 73 }, (_, i) => { const a = i / 72 * T; return V(Math.sin(a) * (O[0].r + 7), Y(O[0].y + 1), Math.cos(a) * (O[0].r + 7)); }); z.dodaj('liny', rurka(p, 0.4)); ruch.tor(p, 9, 15, 0.004); }
  z.egz('domy', domek(hi).mur, dom, { aLos: new Float32Array(dom.map(() => rnd())) }, 'kamienice'); z.egz('dachy', domek(hi).dach, dom, {}, 'dachyKamienic'); if (j.drzewa) z.egz('drzewa', drzewo(hi), drz.filter(() => rnd() < j.drzewa), {}, 'drzewa');
  z.egz('szklo', new THREE.OctahedronGeometry(1, 0), kr, { aLos: new Float32Array(kr.map(() => rnd())) }, 'krysztaly'); z.egz('swiatla', new THREE.OctahedronGeometry(1, 0), [...lampy, ...kul], {}, 'lampy'); ok.gotowe(z);
  if (ptaki) { ruch.stado(V(-90, Y(330), 230), 120, 26, 5); ruch.stado(V(210, Y(60), 150), 100, 18, 5); } ruch.wstaw(z);
  Object.assign(z.kotwice, { obrecze: O.map((o) => ({ y: Y(o.y), r: o.r, h: o.h })), korona: V(0, kor + 52, 0), maszty: M.map((m) => V(m[0], Hm, m[1])), srodekSwiatla: V(0, Y(170), 0) });
  const w = z.gotowe(materialy); w.update = (t = 0) => ruch.krok(w.czesci, t); w.update(0); return w;
}
