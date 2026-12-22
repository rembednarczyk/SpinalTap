// Pracownia: składa malowidła w atlasy i przypina je do wierzchołków kitu (atrybut aMal: u, v, 1).
import { Plotno } from './pedzel.js';
import { malujElewacje, gwiazdy, wic, romby, plecionka, ramka, gwiazda } from './elewacje.js';
import { patron, PATRONI, glowa, nimb, lisc } from './patroni.js';
import { K, ciem, mix } from './paleta.js';
import r1 from './fonty/ruslan-display-latin-400-normal.woff2';
import r2 from './fonty/ruslan-display-latin-ext-400-normal.woff2';

export async function czcionki() { for (const [f, u] of [[r1, 'U+0000-00FF,U+2000-206F'], [r2, 'U+0100-02FF']]) { const q = new FontFace('Ruslan', `url(${f})`, { unicodeRange: u }); await q.load(); document.fonts.add(q); } }
const tek = (THREE, c, srgb, an) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = an; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.onUpdate = () => { c.width = c.height = 1; }; return t; };
export const tekstury = (THREE, P, an = 8) => ({ mur: tek(THREE, P.k, true, an), murM: tek(THREE, P.m, false, an) });

/** Prostokąty elewacji na atlasie, układane półkami. */
function uloz(l, S) { l.sort((a, b) => b.h - a.h); let x = 0, y = 0, r = 0; for (const q of l) { if (x + q.w > S) { x = 0; y += r + 4; r = 0; } q.x = x; q.y = y; x += q.w + 4; r = Math.max(r, q.h); } return y + r; }
export function atlasElewacji(THREE, p, O, { rozm = 4096, waga, ktore, boki = [] }) {
  const l = [...p.elewacje, ...boki].map((e, i) => ({ e, i, id: p.budynek(e.budynek).id })).filter(ktore).map((q) => ({ ...q, k: waga(q), W: q.e.szer + 0.6, H: q.e.wys + Math.max(1, q.e.wysAttyki) + 1.3 + 0.3 })); let sk = 1; for (let n = 0; n < 40; n++) { for (const q of l) { q.w = Math.ceil(q.W * q.k * sk); q.h = Math.ceil(q.H * q.k * sk); } if (Math.max(...l.map((q) => q.w)) <= rozm && uloz(l, rozm) <= rozm) break; sk *= 0.95; }
  const P = new Plotno(rozm, rozm, { ziarno: 5 }); for (const q of l) { const k = q.k * sk; P.przytnij([[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]], () => P.uk(q.x + 0.3 * k, q.y + (q.H - 1.3) * k, k, 0, () => malujElewacje(P, q.e, q.id, O, q.i))); q.map = (u, v) => [(q.x + (0.3 + u) * k) / rozm, 1 - (q.y + (q.H - 1.3 - v) * k) / rozm]; q.ppm = k; }
  return { ...tekstury(THREE, P), lista: l };
}
/** Przypina atlas do geometrii: wierzchołek szuka swojej elewacji po numerze budynku i odległości od lica. */
export function przypnij(THREE, geo, lista) {
  const pos = geo.attributes.position, dan = geo.attributes.dane, nor = geo.attributes.normal, a = new Float32Array(pos.count * 3), wg = new Map(); for (const q of lista) { if (!wg.has(q.e.budynek)) wg.set(q.e.budynek, []); wg.get(q.e.budynek).push(q); }
  for (let i = 0; i < pos.count; i++) { const L = wg.get(dan.getX(i)); if (!L) continue; const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const plas = geo.userData.plaskie; let naj = null, m = 1.0; for (const q of L) { const R = q.e.rama, dx = x - R.P0[0], dz = z - R.P0[1], u = dx * R.U[0] + dz * R.U[1], w = Math.abs(dx * R.N[0] + dz * R.N[1]); if (u < -0.4 || u > R.W + 0.4 || y < R.y0 - 2) continue; const zg = nor.getX(i) * R.N[0] + nor.getZ(i) * R.N[1], k = w + (zg < 0.3 ? (plas ? 9 : 0.5) : 0); if (k < m) { m = k; naj = [q, u, y - R.y0]; } } if (naj) { const [s, t] = naj[0].map(naj[1], naj[2]); a[i * 3] = s; a[i * 3 + 1] = t; a[i * 3 + 2] = 1; } }
  geo.setAttribute('aMal', new THREE.BufferAttribute(a, 3)); return geo;
}

/** Szyldy: malowane na desce, litery złotem. */
const SZ = { KLINIKA: [K.lapisC, K.cynober], 'NEON KOI': [K.cynoberC, K.malachit], KOI: [K.cynober, K.kosc], RAMEN: [K.cynober, K.ochra], PACHINKO: [K.malachitC, K.cynober], KUSURI: [K.malachit, K.kosc], 'APTEKA KUSURI': [K.malachitC, K.ochra], 'CHLEB POWSZEDNI': ['#5a2f14', K.kosc], ZEGARMISTRZ: [K.lapis, K.kosc], 'PRZEPISYWANIE WSPOMNIEŃ': [K.lapisC, K.roz], SZEWC: [K.cynoberC, K.kosc], LOMBARD: [K.sadza, K.cynober], 'PIWO I LINY': ['#5a3a14', K.cynober], 'KAWA I SADZA': [K.sadza, K.kosc] };
export function atlasSzyldow(THREE, p, geos, S = 2048) {
  const l = [...new Map(p.szyldy.map((s) => [s.id, s])).values()].map((s) => ({ s, w: s.typ === 'poziomy' ? s.szer : s.szer, h: s.wys })), P = new Plotno(S, S, { ziarno: 8, maska: 1 }); let k = 190; for (;;) { for (const q of l) { q.pw = Math.ceil(q.w * k); q.ph = Math.ceil(q.h * k); } const t = l.map((q) => ({ w: q.pw, h: q.ph, q })); if (Math.max(...t.map((q) => q.w)) <= S && uloz(t, S) <= S) { t.forEach((x) => { x.q.x = x.x; x.q.y = x.y; }); break; } k *= 0.95; }
  for (const q of l) { const [a, b] = SZ[q.s.nazwa] ?? [K.lapisC, K.cynober]; P.przytnij([[q.x, q.y], [q.x + q.pw, q.y], [q.x + q.pw, q.y + q.ph], [q.x, q.y + q.ph]], () => P.uk(q.x, q.y, k, 0, () => {
    const { w, h } = q; P.prost(0, 0, w, h, a); for (let i = 0; i < 12; i++) P.plama(P.los() * w, P.los() * h, 0.3 + P.los() * 0.5, P.los() < 0.5 ? '#000000' : b, 0.16); P.obrys([[0.05, 0.05], [w - 0.05, 0.05], [w - 0.05, h - 0.05], [0.05, h - 0.05]], 0.05, K.zloto, { zl: 1 }); P.obrys([[0.1, 0.1], [w - 0.1, 0.1], [w - 0.1, h - 0.1], [0.1, h - 0.1]], 0.018, b);
    if (q.s.typ === 'poziomy') { const n = q.s.nazwa, hh = h * 0.60, sz = P.szer(n, hh), mx = w - h * 1.7, s = Math.min(1, mx / sz); P.tekst(n, w / 2 + 0.02, h / 2 + 0.025, hh, '#120a06', { max: mx }); P.tekst(n, w / 2, h / 2, hh, K.zlotoJ, { zl: 0.35, sw: 0.62, max: mx }); for (const g of [-1, 1]) { const x = w / 2 + g * (sz * s / 2 + h * 0.42); if (x > h * 0.3 && x < w - h * 0.3) gwiazda(P, x, h / 2, h * 0.2, K.zlotoJ, 1); if (sz * s / 2 + h < w / 2 - 0.3) wic(P, g < 0 ? 0.2 : w / 2 + sz * s / 2 + h * 0.75, g < 0 ? w / 2 - sz * s / 2 - h * 0.75 : w - 0.2, h / 2, h * 0.55, b, null, { kolG: K.zlotoJ }); } }
    else { const n = [...q.s.nazwa], d = Math.min((h - 1.1) / n.length, w * 1.05); n.forEach((c, i) => { const y = 0.75 + (h - 1.35) * (i + 0.5) / n.length; P.tekst(c, w / 2 + 0.03, y + 0.03, d * 0.86, '#120a06', { max: w * 0.78 }); P.tekst(c, w / 2, y, d * 0.86, K.zlotoJ, { zl: 0.3, sw: 0.7, max: w * 0.78 }); }); P.uk(w / 2, 0.42, 0.055, 0, () => lisc(P)); P.uk(w / 2, h - 0.36, 0.05, Math.PI, () => lisc(P)); }
  })); }
  const wg = new Map(l.map((q) => [q.s.id, q])); for (const g of geos) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = wg.get(g.attributes.dane.getW(i)); if (!q) continue; a[i * 3] = (q.x + g.attributes.uv.getX(i) * q.pw) / S; a[i * 3 + 1] = 1 - (q.y + (1 - g.attributes.uv.getY(i)) * q.ph) / S; a[i * 3 + 2] = 1; } g.setAttribute('aMal', new THREE.BufferAttribute(a, 3)); }
  return tekstury(THREE, P);
}

/** Atlas fresków do nisz ikonostasu i na chorągwie: 8 × 6 pól po 3:4. */
export function atlasNisz(THREE, nisze, geo, { szer = 3072 } = {}) {
  const kl = 8, rz = 6, cw = szer / kl, ch = cw * 4 / 3, P = new Plotno(szer, ch * rz, { ziarno: 21 }), kto = Object.keys(PATRONI), tla = [K.zloto, K.zloto, K.lapis, K.zloto, K.cynoberC], pola = [];
  const ile = Math.min(48, nisze.length + 4); for (let i = 0; i < ile; i++) { const n = nisze[i], x = i % kl * cw, y = Math.floor(i / kl) * ch, t = n ? n.rodzaj : 'nisza', k = kto[n ? (Math.abs(n.kolumna) * 3 + n.rzad * 5 + (n.kolumna < 0 ? 4 : 0)) % 8 : [0, 2, 5, 3][i - nisze.length]], zl = n ? (n.rzad + Math.abs(n.kolumna)) % 3 !== 1 : i % 2 === 0; pola.push([x, y]);
    P.przytnij([[x, y], [x + cw, y], [x + cw, y + ch], [x, y + ch]], () => P.uk(x + cw / 2, y + ch, ch / 100, 0, () => { // pole 75 × 100
      P.prost(-40, -101, 80, 102, zl ? K.zloto : K.lapisC, { zl: zl ? 1 : 0 }); if (!zl) gwiazdy(P, -38, -98, 38, -2, 8, 2); else for (let q = 0; q < 46; q++) { const a = q / 46 * Math.PI * 2; P.kreska([[Math.cos(a) * 14, -62 + Math.sin(a) * 14], [Math.cos(a) * 60, -62 + Math.sin(a) * 60]], 0.5, K.zlotoC, { lamana: true, zl: 0.7 }); }
      if (t === 'tondo') P.uk(0, -34, 1.02, 0, () => { P.w(0, 88, 1.38); patron(P, PATRONI[k]); });
      else { P.prost(-40, -13, 80, 14, K.malachitC); for (let q = 0; q < 9; q++) P.uk(-34 + q * 8.5, -12, 0.9, (q % 3 - 1) * 0.3, () => lisc(P)); P.uk(0, -4, 0.80, 0, () => patron(P, PATRONI[k])); P.tekst(PATRONI[k].imie, 0, -4.2, 5, K.zlotoJ, { zl: 1, max: 60 }); }
    })); }
  if (geo) { const pos = geo.attributes.position, id = geo.attributes.aId, n = pos.count, a = new Float32Array(n * 3), b = new Float32Array(n * 2), inv = nisze.map((q) => q.macierz.clone().invert()), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const j = Math.round(id.getX(i)), q = nisze[j]; v.fromBufferAttribute(pos, i).applyMatrix4(inv[j]); const to = q.rodzaj === 'tondo', s = to ? v.x / (q.promien * 2) * cw + cw / 2 : v.x / q.wys * ch + cw / 2, h = to ? 0.5 + v.y / (q.promien * 2) * 0.75 : v.y / q.wys; const [x, y] = pola[j]; a[i * 3] = (x + Math.max(2, Math.min(cw - 2, s))) / szer; a[i * 3 + 1] = 1 - (y + ch * (1 - Math.max(0.005, Math.min(0.995, h)))) / (ch * rz); a[i * 3 + 2] = 1; b[i * 2] = Math.exp(-Math.max(0, h) * 3); b[i * 2 + 1] = h; } geo.setAttribute('aMal', new THREE.BufferAttribute(a, 3)); geo.setAttribute('uv1', new THREE.BufferAttribute(b, 2)); }
  return { ...tekstury(THREE, P), pole: (i) => { const [x, y] = pola[nisze.length + i]; return [x / szer, 1 - (y + ch) / (ch * rz), cw / szer, 1 / rz]; } };
}
