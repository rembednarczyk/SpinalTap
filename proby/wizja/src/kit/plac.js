// Miejsce: deptak od Placu Litewskiego po Bramę Krakowską. buildPlac(THREE, opcje) zwraca opis i bryły pogrupowane według roli materiału.
// Układ: metry, X na wschód, Y w górę, Z na POŁUDNIE (północ = −Z). Pełny opis: KIT-PLAC.md.
import DANE from './data.json';
import { Sklad, Rama, losuj, ziarno } from './geo.js';
import { fasada, scianaZwykla } from './fasady.js';
import { ustawSzczegol } from './detal.js';
import { dach, komin, lukarna, nadbudowa, pole } from './dachy.js';
import { brama } from './brama.js';
import * as U from './ulica.js';
import { seki as sekiB, ume as umeB } from './postacie.js';

export { Sklad, Rama, losuj, ziarno } from './geo.js';
export * as detal from './detal.js';
export { fasada, scianaZwykla } from './fasady.js';
export { nadbudowa, maszt, dach } from './dachy.js';

export const KLINIKA = 'w67499277', KOI = 'w66330644';
export const MIEJSCA = { drzwiKliniki: [321.4, 73.1], drzwiKoi: [315, 93.5], wlaz: [312, 83], ume: [328.5, 76.8], seki: [320.1, 78.2], placLokietka: [412, 100], placLitewski: [85, 23], brama: [472, 91], /** proponowane miejsce megabudowli na osi za bramą */ mega: [1060, 95] };
const POMIN = new Set(['r7224409', 'w617597407', 'w617878341']), WIEZE = new Set(['w619138853', 'w619138854']);

/** Ręcznie ustawione kamienice; reszta dostaje styl z ziarna. */
const FRONTY = {
  [KLINIKA]: { styl: 'lubelski', kond: 4, osie: [1.42, 3.72, 6.0, 8.05], parter: ['okno', 'portal', 'witryna', 'witryna'], balkony: [[2, 1, 2, 'kuty']], attyka: 'renesans', szyldy: [{ nazwa: 'KLINIKA', typ: 'poziomy', os: [2, 3] }], nad: [{ u0: 3.2, u1: 8.9, typy: ['skrzynia', 'oranzeria'], z1: -3.4, wysun: -3.2, wieza: 1.6 }] },
  [KOI]: { styl: 'secesja', kond: 3, osie: 9, parter: ['witryna', 'witryna', 'witryna', 'witryna', 'drzwi', 'witryna', 'witryna', 'witryna', 'witryna'], balkony: [[1, 3, 5, 'kuty'], [2, 4, 4, 'kuty'], [1, 0, 0, 'kuty'], [1, 8, 8, 'kuty']], attyka: 'szczyty', szczytSzer: 8, szyldy: [{ nazwa: 'NEON KOI', typ: 'poziomy', os: [3, 5], w: 1.12, dv: 0.05, wys: 0.95, szer: 6.2 }, { nazwa: 'KOI', typ: 'wysiegnik', u: 0.7, v: 7.4 }], nad: [{ u0: 14, u1: 20.4, typy: ['skrzynia', 'skrzynia', 'oranzeria'], z1: -2.6, wysun: -2 }, { u0: 0.9, u1: 7, typy: ['oranzeria'], z1: -2.6, wysun: -2, wieza: null }] },
  w67499276: { styl: 'secesja', kond: 4, parter: ['witryna', 'drzwi', 'witryna'], balkony: [[1, 1, 1, 'kuty']], attyka: 'szczyt', szyldy: [{ nazwa: 'RAMEN', typ: 'poziomy' }, { nazwa: 'RAMEN', typ: 'wysiegnik', u: 0.4 }], nad: [{ typy: ['taras'], z1: -3 }] },
  w67499274: { styl: 'neorenesans', kond: 4, parter: ['witryna', 'witryna', 'drzwi'], attyka: 'tralki', szyldy: [{ nazwa: 'PACHINKO', typ: 'poziomy' }], nad: [{ typy: ['skrzynia', 'oranzeria'], wysun: 0.7 }] },
  w67499283: { styl: 'klasycyzm', kond: 3, attyka: 'gladka', szyldy: [{ nazwa: 'KAWA I SADZA', typ: 'poziomy' }], nad: [{ pietra: 2 }] },
  w67499278: { styl: 'neorenesans', kond: 3, parter: ['witryna', 'witryna', 'drzwi', 'witryna', 'witryna', 'witryna'], balkony: [[1, 2, 2, 'kuty']], attyka: 'tralki', szyldy: [{ nazwa: 'CHLEB POWSZEDNI', typ: 'poziomy', os: [0, 1] }, { nazwa: 'ZEGARMISTRZ', typ: 'poziomy', os: [3, 4] }], nad: [{ u0: 0.8, u1: 7.6, typy: ['skrzynia', 'skrzynia', 'taras'], wysun: 0.8, wieza: 9.2 }] },
  w66330642: { styl: 'klasycyzm', kond: 3, balkony: [[1, 2, 3, 'tralki']], attyka: 'gladka', szyldy: [{ nazwa: 'KUSURI', typ: 'wysiegnik', u: 7 }, { nazwa: 'APTEKA KUSURI', typ: 'poziomy' }], nad: [{ typy: ['skrzynia', 'oranzeria'], u0: 1.4, u1: 8.8, z1: -1.4, wysun: 0.2 }] },
  w66330638: { styl: 'neorenesans', kond: 4, parter: ['witryna', 'brama', 'witryna'], balkony: [[1, 1, 1, 'tralki'], [2, 1, 1, 'kuty']], attyka: 'renesans', szyldy: [{ nazwa: 'LOMBARD', typ: 'poziomy', os: [0, 0] }], nad: [{ pietra: 2, z1: -3.4, wysun: -2.8 }] },
  w67498760: { styl: 'lubelski', kond: 3, balkony: [[1, 3, 3, 'kuty']], attyka: 'renesans', szyldy: [{ nazwa: 'PRZEPISYWANIE WSPOMNIEŃ', typ: 'poziomy', os: [0, 3] }, { nazwa: 'SZEWC', typ: 'poziomy', os: [5, 6] }], nad: [{ u0: 9, u1: 17, typy: ['skrzynia', 'oranzeria'], z1: -3.2, wysun: -2.4, wieza: 3 }] },
  r1156579: { styl: 'neorenesans', kond: 3, attyka: 'szczyt', szczytSzer: 6, nad: [{ u0: 0.5, u1: 5, pietra: 2, z1: -3 }] },
  w67498759: { styl: 'klasycyzm', kond: 4, balkony: [[1, 2, 4, 'tralki']], attyka: 'tralki', nad: [{ u0: 6.5, u1: 14.4, typy: ['skrzynia', 'oranzeria'], z1: -1.8, wysun: 0.3 }] },
  w67498732: { styl: 'lubelski', kond: 2, attyka: 'renesans', szyldy: [{ nazwa: 'PIWO I LINY', typ: 'poziomy' }], nad: [{ typy: ['skrzynia', 'taras'], z1: -2.6, wysun: -2 }] },
  w67499280: { styl: 'neorenesans', kond: 3, balkony: [[1, 3, 4, 'kuty']], attyka: 'gladka', nad: [{ pietra: 2, u0: 2, u1: 12 }] },
  w66264126: { styl: 'neorenesans', kond: 2, hp: 8.2, sz: 1.7, osie: 3, parter: ['okno', 'portal', 'okno'], bonie: false, attyka: 'szczyt', szczytSzer: 11, nad: [] },
  w66264120: { styl: 'klasycyzm', kond: 3, parter: ['okno', 'okno', 'okno', 'okno', 'okno', 'okno', 'portal', 'okno', 'okno', 'okno', 'okno', 'okno', 'okno'], osie: 13, balkony: [[1, 5, 7, 'tralki']], attyka: 'tralki', nad: [] },
  w66286400: { attyka: 'tralki', nad: [] }, w66286384: { attyka: 'gladka', nad: [] },
};
const STYLE = ['neorenesans', 'klasycyzm', 'secesja', 'lubelski'], ATTYKI = { neorenesans: 'tralki', klasycyzm: 'gladka', secesja: 'szczyt', lubelski: 'renesans' };
const PLAC_L = ['w66286400', 'w66286401', 'w66286402', 'w66286386', 'w66286384', 'w67498757', 'w67498758'];

const wewn = (p, x, z) => { let w = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) w = !w; return w; };
const wypukly = (p) => { let z = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length], k = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(k) < 0.4) continue; if (z && Math.sign(k) !== z) return false; z = Math.sign(k); } return true; };
const uprosc = (p) => { let q = p.map((v, i) => [v, i]); for (;;) { if (q.length <= 4) break; let m = Infinity, j = -1; for (let i = 0; i < q.length; i++) { const a = q[(i - 1 + q.length) % q.length][0], b = q[i][0], c = q[(i + 1) % q.length][0], s = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; if (s < m) { m = s; j = i; } } if (m > 5) break; q.splice(j, 1); } return q.map((v) => v[0]); };

export function buildPlac(THREE, opcje = {}) {
  const { jakosc = 'high', nadbudowy = true, postacie = true, zasieg = null, liscie = 1 } = opcje, tel = jakosc === 'phone';
  const t = DANE.teren, y = (x, z) => { const a = Math.max(0, Math.min(t.kol - 1.001, (x - t.x0) / t.krok)), b = Math.max(0, Math.min(t.wier - 1.001, (z - t.z0) / t.krok)), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, H = (p, q) => t.y[q * t.kol + p]; return (H(i, j) * (1 - f) + H(i + 1, j) * f) * (1 - g) + (H(i, j + 1) * (1 - f) + H(i + 1, j + 1) * f) * g; };
  const S = { ulica: new Sklad(), klinika: new Sklad(), koi: new Sklad(), front: new Sklad(), brama: new Sklad(), nadbudowa: new Sklad(), reszta: new Sklad(), dal: new Sklad() };
  const bud = DANE.budynki.map((d, i) => ({ ...d, numer: i + 1, bb: [Math.min(...d.obrys.map((p) => p[0])), Math.min(...d.obrys.map((p) => p[1])), Math.max(...d.obrys.map((p) => p[0])), Math.max(...d.obrys.map((p) => p[1]))] })).filter((b) => !POMIN.has(b.id) && (!zasieg || b.bb[2] > zasieg[0] && b.bb[0] < zasieg[2] && b.bb[3] > zasieg[1] && b.bb[1] < zasieg[3]));
  const wB = (x, z, bez) => bud.find((b) => b !== bez && !WIEZE.has(b.id) && x > b.bb[0] && x < b.bb[2] && z > b.bb[1] && z < b.bb[3] && wewn(b.obrys, x, z));
  const os = U.osDeptaka(), osPkt = Array.from({ length: Math.floor(os.dl / 2) }, (_, i) => os.punkt(i * 2)), odOsi = (x, z) => { let m = 1e9, k = 0; osPkt.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m) { m = d; k = i; } }); return [m, k * 2]; };
  const opisy = [], elewacje = [];

  for (const b of bud) {
    const n = b.obrys.length, los = losuj(ziarno(b.id)), krance = b.obrys.map((a, i) => {
      const c = b.obrys[(i + 1) % n], d = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...d), Ud = [d[0] / l, d[1] / l], N = [-Ud[1], Ud[0]], sr = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      const sasiad = [0.12, 0.35, 0.65, 0.88].map((f) => wB(a[0] + d[0] * f + N[0] * 0.5, a[1] + d[1] * f + N[1] * 0.5, b)).filter(Boolean), wolna = sasiad.length < 2;
      let front = false, waga = l; if (wolna && l > 3) { const [od, s] = odOsi(...sr), no = os.normalna(s), zw = N[0] * no[0] + N[1] * no[1], p = os.punkt(s), kuO = (p[0] - sr[0]) * N[0] + (p[1] - sr[1]) * N[1]; if (sr[0] > 238 && sr[0] < 436 && od < 17 && kuO > 0 && (Math.abs(zw) > 0.75 || l > 4.2 && od < 16 && FRONTY[b.id])) front = true; if (Math.abs(zw) <= 0.75 && !PLAC_L.includes(b.id)) waga = l * 0.01; if (!front && FRONTY[b.id] && l > 4.2 && sr[0] > 250 && sr[0] < 432 && Math.min(odOsi(...a)[0], odOsi(...c)[0]) < 14) front = true; if (PLAC_L.includes(b.id) && (438 - sr[0]) * N[0] + (104 - sr[1]) * N[1] > 6 && Math.hypot(438 - sr[0], 104 - sr[1]) < 45 && l > 5) front = true; }
      if (tel && (sr[0] < 283 || sr[0] > 425) && !PLAC_L.includes(b.id)) front = false;
      return { a, c, l, U: Ud, N, sr, wolna, front, sasiad, waga };
    });
    const maFront = krance.some((k) => k.front), Bs = b.id === KLINIKA ? S.klinika : b.id === KOI ? S.koi : maFront ? S.front : S.reszta, spec = FRONTY[b.id] ?? {}, okap = b.y + b.h, pp = losuj(ziarno(b.id) + 9);
    const styl = spec.styl ?? STYLE[Math.floor(los() * 4)], glowny = krance.reduce((m, k) => (k.front && (!m || k.waga > m.waga) ? k : m), null), blisko = b.bb[2] > 262 && b.bb[0] < 480 && b.bb[3] > 55 && b.bb[1] < 122;
    const o = { id: b.id, nazwa: b.nazwa ?? null, numer: b.numer, uzycie: b.uz, obrys: b.obrys, podstawa: b.y, okap, kalenica: okap + (b.dach ?? 0), kondygnacje: b.p, front: maFront, pierzeja: glowny ? (glowny.N[1] > 0.5 ? 'N' : glowny.N[1] < -0.5 ? 'S' : 'W') : null, sciany: krance.map((k) => ({ od: k.a, do: k.c, dlugosc: k.l, normalna: k.N, wolna: k.wolna, front: k.front })), elewacje: [], styl: maFront ? styl : null };
    const attykaH = new Map(); const szcz = !tel && b.bb[2] > 285 && b.bb[0] < 372;
    krance.forEach((k, i) => {
      if (k.l < 0.05) return;
      const y0 = k.front ? y(...k.sr) : Math.min(b.y, y(...k.sr)), H = okap - y0, R = new Rama(k.a, k.U, y0, k.l, H), pop = krance[(i - 1 + n) % n], nast = krance[(i + 1) % n], uk = (p, q, z) => { if (!z.wolna || !k.wolna) return 0; const s = p.U[0] * q.U[1] - p.U[1] * q.U[0], c = p.U[0] * q.U[0] + p.U[1] * q.U[1]; return Math.max(-0.5, Math.min(1.2, -s / (1 + c || 1e-3))); }, ukos = [uk(pop, k, pop), uk(k, nast, nast)];
      if (k.front && k.l > 4.2) {
        const kond = spec.kond ?? Math.max(H > 9.2 ? 3 : 2, Math.min(4, b.p)), gl = k === glowny, s = { styl, kond: Math.min(kond, Math.max(1, Math.floor(H / 3.1))), attyka: spec.attyka ?? ATTYKI[styl], ...spec, bud: b.numer, ziarno: ziarno(b.id) + i, ukos };
        ustawSzczegol(szcz && gl ? 1 : 0); if (!gl) { s.wnetrza = false; s.osie = undefined; s.balkony = []; s.szyldy = []; s.parter = undefined; if (s.attyka.startsWith('szczyt')) s.attyka = 'gladka'; }
        const e = fasada(Bs, R, s); e.id = `${b.id}/${i}`; e.budynek = b.numer; e.glowna = gl; e.normalna = [k.N[0], 0, k.N[1]]; elewacje.push(e); o.elewacje.push(e); attykaH.set(i, s.attyka === 'renesans' ? 0.45 : s.attyka === 'brak' ? -0.25 : 0.4);
      } else {
        const w = WIEZE.has(b.id), nizszy = !k.wolna && k.sasiad.length ? Math.max(...k.sasiad.map((q) => q.y + q.h)) - y0 + 1 : -9, okna = (k.wolna || w || nizszy < H - 3) && k.l > 2.6 && b.h > 3; Bs.dane(b.numer);
        scianaZwykla(Bs, R, { bud: b.numer, vOd: w ? -9 : nizszy, kond: b.id === 'w66264126' ? 2 : w ? Math.round(H / 4) : Math.max(1, Math.min(b.p, Math.floor(H / 2.6))), ziarno: ziarno(b.id) + i, poziom: b.bb[0] > 540 || b.bb[2] < 190 || b.bb[3] < 20 || b.bb[1] > 170 ? 0 : tel ? 0 : blisko && (k.wolna || w) ? 2 : 1, okna, ukos, rola: okna || k.wolna || pp() < 0.5 ? 'tynk' : 'cegla', gzyms: (k.wolna || w) && k.l > 1 });
      }
    });
    // dach
    ustawSzczegol(szcz && maFront ? 1 : 0); Bs.dane(b.numer, los(), 9, 0); const rob = (p, okapy, wys) => dach(Bs, { obrys: p, okap: okapy, y: okap + 0.02, wys, mansarda: b.ksztalt === 'mansard' }), wezKr = (a, c) => { const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; let j = -1, mi = 0.9; krance.forEach((k, i) => { const f = (m[0] - k.a[0]) * k.U[0] + (m[1] - k.a[1]) * k.U[1], q = Math.abs((m[0] - k.a[0]) * k.N[0] + (m[1] - k.a[1]) * k.N[1]); const zg = Math.abs(((c[0] - a[0]) * k.N[0] + (c[1] - a[1]) * k.N[1]) / (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1)); if (f > -0.3 && f < k.l + 0.3 && q + zg * 2 < mi) { mi = q + zg * 2; j = i; } }); return j; };
    const okapDla = (p) => p.map((a, i) => { const j = wezKr(a, p[(i + 1) % p.length]); if (j < 0) return 'w'; const k = krance[j]; if (attykaH.has(j)) return -attykaH.get(j); return k.wolna ? 0.3 : null; });
    const plaski = !b.dach && !maFront && (b.ksztalt === 'flat' || b.h < 4.5 || los() < 0.35), wys = b.dach ?? (maFront ? 2.6 + los() * 1.2 : 1.6 + los() * 1.6); let h = () => okap, dNad = 0;
    if (plaski) {
      Bs.wielokat('dach', b.obrys.map((p) => [p[0], okap - 0.1, p[1]]), [0, 1, 0]); for (const k of krance) { const R = new Rama(k.a, k.U, okap - 0.12, k.l, 1); R.klocek(Bs, 'attyka', 0, k.l, 0, 0.6, -0.3, 0.02, { tyl: true, dol: false }); }
      if (b.h > 6) for (let i = 0; i < 3; i++) { const p = b.obrys[Math.floor(los() * n)], c = b.obrys.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n], [0, 0]), f = 0.3 + los() * 0.4, q = [p[0] + (c[0] - p[0]) * f, p[1] + (c[1] - p[1]) * f]; if (wewn(b.obrys, ...q)) Bs.pudlo('nadbudowa', [q[0], okap - 0.1, q[1]], 1 + los() * 2, 0.8 + los() * 1.4, 1 + los(), Math.atan2(krance[0].U[1], krance[0].U[0])); }
    } else {
      const up = uprosc(b.obrys), czesci = wypukly(up) && Math.abs(Math.abs(pole(up)) / Math.abs(pole(b.obrys)) - 1) < 0.06 ? [up] : b.czesci ?? [b.obrys]; const wyn = czesci.map((p) => { if (Math.abs(pole(p)) < 1) return null; const ok = okapDla(p), q = pole(p) * pole(b.obrys) < 0 ? p.slice().reverse() : p; return rob(q, q === p ? ok : okapDla(q), Math.min(wys, 1 + Math.sqrt(Math.abs(pole(p))) * 0.32)); }).filter(Boolean);
      dNad = Math.max(0, ...wyn.map((w) => w.szczyt - okap)); h = (x, z) => { const i = czesci.findIndex((p) => wewn(p, x, z)); return i < 0 || !wyn[i] ? okap : wyn[i].h(x, z); };
    }
    o.kalenica = okap + dNad; o.wysokoscDachu = h;
    // kominy przy ścianach sąsiednich i w głębi
    if (b.h > 5) krance.forEach((k, i) => { if (k.l < 6 || (k.wolna && los() < 0.6) || k.front) return; const m = Math.min(3, Math.round(k.l / 7)); for (let j = 0; j < m; j++) { const f = (j + 0.35 + los() * 0.3) / m, p = [k.a[0] + k.U[0] * k.l * f - k.N[0] * 0.75, k.a[1] + k.U[1] * k.l * f - k.N[1] * 0.75]; if (!wewn(b.obrys, ...p)) continue; const yh = h(...p); komin(Bs, p[0], p[1], yh - 0.6, Math.max(yh + 1.3, o.kalenica + 0.5 + los() * 0.6), k.U, los, undefined, blisko && !tel ? 1 : 0); } });
    // front: rynny, lukarny, nadbudowa
    for (const e of o.elewacje) {
      const R = e.rama, W = e.szer, H = e.wys; Bs.dane(b.numer, 0.5, 9, 0);
      if (e.glowna && !tel || e.glowna) { const u = W - 0.2, v = H - 0.9; Bs.rura('rynna', [R.p(u, H - 0.05, 0.42), R.p(u, v + 0.25, 0.4), R.p(u, v - 0.25, 0.17), R.p(u, 0.35, 0.17), R.p(u, 0.12, 0.34)], 0.06, 8); for (let q = 1.2; q < H - 1.5; q += 2.1) Bs.toczona('rynna', R.p(u, q, 0.17), [[0.06, 0], [0.078, 0.01], [0.078, 0.05], [0.06, 0.06]], 8); Bs.toczona('rynna', R.p(u, H - 0.25, 0.42), [[0.06, 0], [0.09, 0.04], [0.17, 0.2], [0.17, 0.26], [0.1, 0.26]], 8); }
      const nd = spec.nad ?? (los() < 0.6 ? [{ pietra: 1 + Math.floor(los() * 2.6), u0: 0.7, u1: Math.min(W - 0.7, 9), z1: -1.4 - los() * 2, wysun: 0.4 }] : []), zaj = nadbudowy ? nd.map((q) => [q.u0 ?? 0.6, q.u1 ?? W - 0.6]) : [];
      if (e.glowna) for (const c of e.osie) if (dNad > 1.6 && H > 8 && !zaj.some(([a, z]) => c > a - 1 && c < z + 1)) { const w = -1.9, p = R.p(c, 0, w - 0.3), v = h(p[0], p[2]) - R.y0; if (v > H + 0.2) { Bs.dane(b.numer, los(), 9, 0); lukarna(Bs, R, c, v, w, 2.2, los); } }
      if (nadbudowy && e.glowna && W > 5) for (const q of nd) { S.nadbudowa.dane(b.numer, los(), 10, 0); (o.nadbudowa ??= []).push({ rama: R, ...nadbudowa(S.nadbudowa, R, H + Math.min(1.9, dNad * 0.45 + 0.8), Math.abs(pole(b.obrys)) / W, los, { vd: H - 0.2, ...q }) }); }
    }
    opisy.push(o);
  }

  // szyldy: płyty z ramką w roli „szyld” (uv 0..1) i lista z macierzami
  const szyldy = [];
  for (const e of elewacje) for (const s of e.szyldy) {
    const G = e.budynek === opisy.find((q) => q.id === KLINIKA)?.numer ? S.klinika : e.budynek === opisy.find((q) => q.id === KOI)?.numer ? S.koi : S.front, R = e.rama, i = szyldy.length; G.dane(e.budynek, 0.5, 0, i);
    if (s.typ === 'poziomy') { const a = s.u - s.szer / 2, b = s.u + s.szer / 2, c = s.v - s.wys / 2, d = s.v + s.wys / 2; R.klocek(G, 'szyldRama', a - 0.05, b + 0.05, c - 0.05, d + 0.05, s.w > 0.5 ? s.w - 0.1 : 0, s.w + 0.03, { faza: 0.02, tyl: true }); R.quad(G, 'szyld', [[a, c, s.w + 0.034], [b, c, s.w + 0.034], [b, d, s.w + 0.034], [a, d, s.w + 0.034]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); s.w += 0.034; s.macierz = R.macierz(s.u, s.v, s.w); szyldy.push({ ...s, id: i, budynek: e.budynek }); }
    else { const w0 = 0.3, w1 = w0 + s.szer, c = s.v - s.wys / 2, d = s.v + s.wys / 2; R.klocek(G, 'szyldRama', s.u - s.gl / 2, s.u + s.gl / 2, c, d, w0, w1, { tyl: true }); for (const z of [0.12, 0.88]) R.klocek(G, 'stal', s.u - 0.03, s.u + 0.03, c + s.wys * z, c + s.wys * z + 0.06, 0, w0);
      for (const z of [-1, 1]) { const u = s.u + z * (s.gl / 2 + 0.004), pa = z < 0 ? w0 : w1, pb = z < 0 ? w1 : w0; R.quad(G, 'szyld', [[u, c + 0.05, pa + (z < 0 ? 0.05 : -0.05)], [u, c + 0.05, pb + (z < 0 ? -0.05 : 0.05)], [u, d - 0.05, pb + (z < 0 ? -0.05 : 0.05)], [u, d - 0.05, pa + (z < 0 ? 0.05 : -0.05)]], [z, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
        const n = R.n(z, 0, 0), p = R.p(u, s.v, (w0 + w1) / 2), X = new THREE.Vector3(0, 1, 0).cross(new THREE.Vector3(...n)); szyldy.push({ ...s, id: i, strona: z, budynek: e.budynek, srodek: p, normalna: n, macierz: new THREE.Matrix4().makeBasis(X, new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n)).setPosition(...p) }); } }
  }

  // ulica
  const G = S.ulica, losU = losuj(99), wolno = (x, z) => !wB(x, z), swiatla = []; U.teren(G, DANE, y); const plyt = U.chodnik(G, os, y, wB, { gestosc: tel ? 0.55 : 1 });
  const naTle = (x, z) => x > 296 && x < 460 && Math.abs(z - (x < 344 ? 92.2 + (x - 300) * 0.075 : 95.5 - (x - 344) * 0.036)) < 5.2 || x > 338 && x < 385 && z > 87 && z < 93; // korytarz widoku na bramę zostaje pusty
  const lawki = [], latarnie = [], drzewa = [], donice = [];
  for (const [x, , z, r] of DANE.meble.lawki) if (x > 238 && x < 462 && z > 58 && z < 125 && wolno(x, z) && Math.hypot(x - 321, z - 77) > 4.5 && Math.hypot(x - 328.5, z - 76.8) > 2.6 && Math.hypot(x - 308, z - 90.5) > 7 && Math.hypot(x - 314.6, z - 79) > 1 && !(x > 343 && x < 372 && naTle(x, z))) { U.lawka(G, x, z, y(x, z), r); lawki.push([x, y(x, z), z, r]); }
  for (const [x, , z] of DANE.meble.latarnie) if (x > 238 && x < 470 && z > 55 && z < 130 && wolno(x, z) && Math.hypot(x - 320, z - 80.8) > 3 && !(naTle(x, z) && x > 315)) { const s = odOsi(x, z)[1], p = os.punkt(s), k = Math.atan2(p[1] - z, p[0] - x); const L = U.pastoral(G, x, z, y(x, z), k); latarnie.push([x, y(x, z), z]); swiatla.push(...L); }
  for (const [x, , z] of DANE.meble.donice) if (x > 238 && x < 420 && !naTle(x, z) && Math.hypot(x - 316.3, z - 84.6) > 1) { U.donica(G, x, z, y(x, z), losU); donice.push([x, y(x, z), z]); }
  const [wx, wz] = MIEJSCA.wlaz; U.wlaz(G, wx, wz, y(wx, wz));
  for (const [x, , z] of DANE.meble.drzewa) { const ul = x > 238 && x < 470 && z > 55 && z < 130; if (!wolno(x, z) || naTle(x, z) || Math.hypot(x - 316, z - 79.9) < 1 || tel && !ul && losU() < 0.6) continue; U.drzewo(G, x, z, y(x, z), Math.round(x * 91 + z * 17), { h: ul ? 6.5 : 8 + losU() * 4, liscie: liscie * (ul ? 1 : 1.6), szczegol: ul && !tel ? 1 : 0 }); drzewa.push([x, y(x, z), z]); }
  for (const [x, , z] of DANE.meble.slupki) if (x > 238 && x < 470 && z > 55 && z < 130 && wolno(x, z)) U.slupek(G, x, z, y(x, z));
  U.dal(S.dal, tel ? 450 : 900); ustawSzczegol(tel ? 0 : 1); const opisBramy = brama(S.brama, y);

  const grupy = Object.fromEntries(Object.entries(S).map(([k, s]) => [k, s.geometrie()]));
  const lud = {}; if (postacie) for (const [k, f, p, kat] of [['seki', sekiB, MIEJSCA.seki, Math.PI * 0.06], ['ume', umeB, MIEJSCA.ume, -Math.PI * 0.62]]) { const B = f({ h: tel ? 0.019 : 0.0125 }); lud[k] = { geometrie: B.geometrie(), pozycja: [p[0], y(...p) + 0.005, p[1]], kat, wzrost: k === 'seki' ? 1.7 : 1.5 }; }
  const trojkaty = Object.fromEntries(Object.entries(S).map(([k, s]) => [k, Object.values(s.trojkaty()).reduce((a, b) => a + b, 0)])); for (const k in lud) trojkaty[k] = Object.values(lud[k].geometrie).reduce((a, g) => a + g.index.count / 3, 0); trojkaty.razem = Object.values(trojkaty).reduce((a, b) => a + b, 0);
  const znajdz = (id) => opisy.find((b) => b.id === id || b.numer === id);
  return {
    budynki: opisy, budynek: znajdz, elewacje, klinika: znajdz(KLINIKA), koi: znajdz(KOI), brama: opisBramy, szyldy, grupy, postacie: lud, trojkaty, plyt,
    teren: y, wBudynku: (x, z) => !!wB(x, z), os, miejsca: MIEJSCA, swiatla, lawki, latarnie, drzewa, donice, ulice: DANE.ulice, atrybucja: DANE.atrybucja,
    /** Gotowe siatki: materialy = { rola: Material, domyslny: Material } albo funkcja (rola, grupa) => Material | null. */
    siatki(materialy, { grupy: ktore = Object.keys(grupy), cien = true, zPostaciami = true } = {}) {
      const mat = typeof materialy === 'function' ? materialy : (r) => (r in materialy ? materialy[r] : materialy.domyslny), W = new THREE.Group(); W.name = 'plac';
      const daj = (gr, geo, cel) => { for (const [r, g] of Object.entries(geo)) { const m = mat(r, gr); if (!m) continue; const s = new THREE.Mesh(g, m); s.name = `${gr}/${r}`; s.userData = { rola: r, grupa: gr }; s.castShadow = cien && gr !== 'ulica' || r === 'kora' || r === 'zeliwo' || r === 'drewno' || r === 'liscie'; s.receiveShadow = cien; cel.add(s); } };
      for (const k of ktore) if (grupy[k]) daj(k, grupy[k], W);
      if (zPostaciami) for (const [k, p] of Object.entries(lud)) { const q = new THREE.Group(); q.name = k; q.position.set(...p.pozycja); q.rotation.y = p.kat; daj(k, p.geometrie, q); W.add(q); }
      return W;
    },
  };
}
