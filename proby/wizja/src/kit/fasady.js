// Kompozycja elewacji: z szerokości, wysokości i stylu powstaje podział (kondygnacje, osie, otwory, gzymsy, pilastry, kotwice) i bryły.
import { losuj, sciezkaOtworu, TAU } from './geo.js';
import * as D from './detal.js';

const ZAM = { neorenesans: 'trojkat', secesja: 'przerwany', klasycyzm: 'gzymsik', lubelski: 'odcinek' };

/** Portal z półkolumnami, belkowaniem i miejscem na kartusz. c = oś, v0 = próg, h = wysokość otworu. */
function portal(B, R, c, sz, v0, h, kot, rola = 'kamien') {
  const x = sz / 2 + 0.42, ht = v0 + h + 0.42;
  for (const z of [-1, 1]) {
    const u = c + z * x;
    R.klocek(B, rola, u - 0.3, u + 0.3, v0 - 0.3, v0 + 0.72, 0, 0.42); R.klocek(B, rola, u - 0.34, u + 0.34, v0 + 0.72, v0 + 0.8, 0, 0.47); R.klocek(B, rola, u - 0.34, u + 0.34, v0 - 0.3, v0 - 0.02, 0, 0.47);
    R.klocek(B, rola, u - 0.27, u + 0.27, v0 + 0.8, ht, 0, 0.08);
    const hk = ht - v0 - 0.8, p = R.p(u, v0 + 0.8, 0.22);
    B.toczona(rola, p, [[0.2, 0], [0.21, 0.05], [0.17, 0.08], [0.165, 0.11], [0.185, 0.14], [0.15, 0.18], [0.155, hk * 0.4], [0.135, hk - 0.34], [0.16, hk - 0.31], [0.14, hk - 0.28], [0.15, hk - 0.2], [0.21, hk - 0.08], [0.21, hk - 0.06]], 16);
    for (const y of [hk * 0.33, hk * 0.38]) B.toczona(rola, [p[0], p[1] + y, p[2]], [[0.155, 0], [0.18, 0.015], [0.18, 0.045], [0.155, 0.06]], 16);
    R.klocek(B, rola, u - 0.24, u + 0.24, ht - 0.07, ht, 0, 0.46);
  }
  const a = c - x - 0.36, b = c + x + 0.36;
  R.klocek(B, rola, a, b, ht, ht + 0.32, 0, 0.42); R.listwa(B, rola, [[a, ht + 0.32], [b, ht + 0.32]], D.PROFIL.gzymsik.map(([p, q]) => [p * 0.95, q * 0.8 + (p === 0 && q === 0 ? 0 : 0.36)]).concat([[0.24, 0]]));
  kot.push({ typ: 'fryzPortalu', u: c, v: ht + 0.16, w: 0.425, szer: b - a - 0.7, wys: 0.24 });
  // przerwany naczółek: dwa łuki i środek na kartusz
  const y = ht + 0.32 + 0.22, L = (b - a) / 2;
  for (const z of [-1, 1]) {
    const l = Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [c + z * (L - t * L * 0.62), y + 0.62 * Math.sin(t * Math.PI / 2)]; }), k = l[l.length - 1];
    R.listwa(B, rola, z > 0 ? l.slice().reverse() : l, [[0, 0], [0, 0.34], [0.05, 0.37], [0.1, 0.46], [0.16, 0.48], [0.18, 0]]);
    R.relief(B, rola, Array.from({ length: 14 }, (_, i) => [k[0] - z * 0.02 + Math.cos(i / 14 * TAU) * 0.15, k[1] + 0.03 + Math.sin(i / 14 * TAU) * 0.15]), 0, 0.5);
    B.toczona(rola, R.p(c + z * (L - 0.24), y + 0.24, 0.24), [[0.13, 0], [0.13, 0.06], [0.05, 0.1], [0.13, 0.2], [0.17, 0.32], [0.13, 0.44], [0.04, 0.5], [0.02, 0.66], [0, 0.7]], 10);
  }
  R.relief(B, rola, [[c - 0.4, y - 0.02], [c + 0.4, y - 0.02], [c + 0.46, y + 0.3], [c + 0.4, y + 0.86], [c + 0.2, y + 1.0], [c, y + 1.12], [c - 0.2, y + 1.0], [c - 0.4, y + 0.86], [c - 0.46, y + 0.3]], 0, 0.2);
  kot.push({ typ: 'kartusz', u: c, v: y + 0.52, w: 0.21, szer: 0.74, wys: 0.9 });
  return y + 1.12;
}

/**
 * Buduje elewację frontową. s: { styl, kond, osie: liczba albo [u...], parter: [typ...] ('witryna'|'drzwi'|'portal'|'okno'|'brama'),
 * balkony: [[kondygnacja, oś od, oś do, 'kuty'|'tralki']...], attyka: 'renesans'|'tralki'|'szczyt'|'gladka'|'brak', szyldy: [...], ukos: [l, p], bud, ziarno }
 */
export function fasada(B, R, s) {
  const { W, H } = R, los = losuj(s.ziarno), kot = [], otwory = [], gzymsy = [], pilastry = [], szyldy = [], ukos = s.ukos ?? [0, 0], styl = s.styl;
  const n0 = Array.isArray(s.osie) ? s.osie.length : s.osie ?? Math.max(1, Math.round(W / 2.45)), osie = Array.isArray(s.osie) ? s.osie : Array.from({ length: n0 }, (_, i) => W / n0 * (i + 0.5));
  const k = Math.min(...osie.map((u, i) => (i ? u - osie[i - 1] : 99)), osie[0] * 2, (W - osie[n0 - 1]) * 2, 3.4), duzy = s.kond >= 3 && H > 9;
  const he = Math.min(1.25, H * 0.09), sg = he / 1.25, hp = s.hp ?? (s.kond < 2 ? H - he : Math.min(4.6, Math.max(3.5, (H - he) * (s.kond === 2 ? 0.52 : s.kond === 3 ? 0.385 : 0.335))));
  const pw = Array.from({ length: s.kond - 1 }, (_, i) => [1.14, 0.94, 0.8, 0.74][Math.min(3, i)]), sp = pw.reduce((a, b) => a + b, 0), kond = [{ nr: 0, v0: 0, v1: hp }]; let v = hp;
  pw.forEach((p, i) => { const h = (H - he - hp) * p / sp; kond.push({ nr: i + 1, v0: v, v1: v + h }); v += h; });
  const set = (nr, os) => B.dane(s.bud, los(), nr, os), dod = (l) => l && l.forEach((q) => kot.push(q));

  // ---------- parter ----------
  const gora = Math.min(hp - 1.14, 3.2), typy = s.parter ?? osie.map((_, i) => (i === (n0 >> 1) ? 'drzwi' : 'witryna')), par = [];
  osie.forEach((c, i) => {
    let t = typy[i % typy.length]; if (t === '-') return;
    let sz = t === 'witryna' ? Math.min(2.6, k - 0.62) : t === 'okno' ? Math.min(1.3, k * 0.5) : t === 'brama' ? Math.min(2.7, k - 0.4) : Math.min(1.62, k - 0.62), c1 = c;
    if (t === 'witryna' && s.szeroka && typy[i + 1] === '+') { c1 = (c + osie[i + 1]) / 2; sz = osie[i + 1] - c + Math.min(2, k - 0.62); }
    if (t === '+') return;
    const typ = s.lukiParteru ? 'pelny' : styl === 'secesja' ? 'odcinek' : 'prosty';
    par.push({ kond: 0, os: i, rodzaj: t, u0: c1 - sz / 2, u1: c1 + sz / 2, v0: t === 'okno' ? 1.05 : t === 'witryna' ? 0.06 : 0.02, v1: t === 'portal' ? Math.min(gora, 2.75) : gora, typ: t === 'okno' ? 'prosty' : typ });
  });
  set(0, 0);
  R.plyta(B, 'tynk', [[0, -1.2], [W, -1.2], [W, hp], [0, hp]], par.map((o) => sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, o.typ)));
  for (const o of par) {
    set(0, o.os); const l = losuj(s.ziarno + o.os * 7 + 3);
    if (o.rodzaj === 'witryna') D.witryna(B, R, o, { los: l, wnetrze: s.wnetrza !== false });
    else if (o.rodzaj === 'okno') dod(D.okno(B, R, o, { los: l, slemie: 0.66 }));
    else D.drzwi(B, R, o, { los: l, gl: o.rodzaj === 'brama' ? 0.9 : 0.5 });
    if (o.rodzaj === 'portal') { const g = portal(B, R, (o.u0 + o.u1) / 2, o.u1 - o.u0, o.v0, o.v1 - o.v0, kot); D.opaska(B, R, o, D.PROFIL.pasek, 'kamien'); o.szczytPortalu = g; }
    else if (s.bonie === false) D.opaska(B, R, o, D.PROFIL.opaska); else D.kliny(B, R, o, { h: 0.42 });
    otwory.push(o);
  }
  const cok = 0.58; set(0, 0);
  const luki = [...par].sort((a, b) => a.u0 - b.u0), brzeg = (o) => (o.rodzaj === 'portal' ? 0.76 : s.bonie === false ? 0.19 : 0); let u = 0;
  const filary = []; for (const o of luki) { filary.push([u, o.u0 - brzeg(o)]); u = o.u1 + brzeg(o); } filary.push([u, W]);
  const okienne = par.filter((o) => o.rodzaj === 'okno');
  for (const [a, b] of filary) if (b - a > 0.05) { R.klocek(B, 'cokol', a, b, -1.2, cok, 0, 0.09, { faza: 0.03 }); if (s.bonie !== false) D.bonie(B, R, a, b, cok, gora, { prze: Math.round(a) }); }
  for (const o of okienne) R.klocek(B, 'cokol', o.u0, o.u1, -1.2, cok, 0, 0.09, { faza: 0.03 });
  if (s.bonie !== false) { for (const [a, b] of filary) if (b - a > 0.3) { const q = 0.27; D.bonie(B, R, a + (a > 0 ? q : 0), b - (b < W ? q : 0), gora, gora + 0.42, { h: 0.42 }); } }
  const kordon = (vv, sk = 1) => { R.listwa(B, 'gzyms', [[0, vv], [W, vv]], D.PROFIL.kordon.map(([a, b]) => [a * sk, b * sk]), { ukos }); gzymsy.push({ v: vv, wys: 0.38 * sk, wysieg: 0.25 * sk, rodzaj: 'kordon' }); };
  const wyzszyPortal = par.find((o) => o.szczytPortalu > hp - 0.05);
  if (wyzszyPortal) { // gzyms przerwany portalem
    const c = (wyzszyPortal.u0 + wyzszyPortal.u1) / 2, q = 0.5; for (const [a, b] of [[0, c - q], [c + q, W]]) if (b > a) R.listwa(B, 'gzyms', [[a, hp], [b, hp]], D.PROFIL.kordon, { ukos: [a ? 0 : ukos[0], b < W ? 0 : ukos[1]] }); gzymsy.push({ v: hp, wys: 0.38, wysieg: 0.25, rodzaj: 'kordon' });
  } else if (s.kond > 1) kordon(hp, 1);

  // ---------- szyldy: puste miejsca ----------
  const wolne = hp - 0.06 - (gora + 0.44);
  for (const z of s.szyldy ?? []) {
    const a = (z.os ?? [0, n0 - 1]).map((i) => Math.min(i, n0 - 1)), uu = (osie[a[0]] + osie[a[1]]) / 2, szer = z.szer ?? Math.max(1.6, osie[a[1]] - osie[a[0]] + k * 0.72);
    if (z.typ === 'wysiegnik') szyldy.push({ nazwa: z.nazwa, typ: 'wysiegnik', u: z.u ?? uu, v: z.v ?? hp + 2.6, w: 0.85, szer: z.szer ?? 1.1, wys: z.wys ?? 4.2, gl: 0.18 });
    else szyldy.push({ nazwa: z.nazwa, typ: 'poziomy', u: z.u ?? uu, v: (z.v ?? gora + 0.44 + wolne / 2 - 0.02) + (z.dv ?? 0), w: z.w ?? 0.1, szer, wys: z.wys ?? Math.max(0.42, Math.min(0.72, wolne - 0.04)), gl: 0.08 });
  }

  // ---------- piętra ----------
  const balk = s.balkony ?? [], sz0 = s.sz ?? Math.min(1.24, k * 0.5), pil = s.pilastry ?? (styl === 'klasycyzm' || styl === 'neorenesans'), pilSz = Math.min(0.4, k * 0.17);
  kond.slice(1).forEach((f, fi) => {
    const h = f.v1 - f.v0, o0 = [], szczytowe = fi === kond.length - 2, rek = !fi;
    osie.forEach((c, i) => {
      const b = balk.find((q) => q[0] === fi + 1 && i >= q[1] && i <= q[2]), typ = styl === 'secesja' ? (rek ? 'pelny' : 'odcinek') : styl === 'neorenesans' && szczytowe && s.kond > 2 ? 'pelny' : styl === 'lubelski' && szczytowe && s.kond > 3 ? 'pelny' : 'prosty';
      const sz = sz0 * (szczytowe && s.kond > 3 ? 0.88 : 1), d = b ? 0.06 : Math.min(0.95, h * (rek ? 0.21 : 0.28)), g = h * (rek ? 0.69 : 0.8);
      o0.push({ kond: fi + 1, os: i, rodzaj: b ? 'balkonowe' : 'okno', u0: c - sz / 2, u1: c + sz / 2, v0: f.v0 + d, v1: f.v0 + Math.min(g, d + sz * (b ? 2.6 : 2.05)), typ });
    });
    set(fi + 1, 0); R.plyta(B, 'tynk', [[0, f.v0], [W, f.v0], [W, f.v1], [0, f.v1]], o0.map((o) => sciezkaOtworu(o.u0, o.u1, o.v0, o.v1, o.typ)));
    for (const o of o0) {
      set(fi + 1, o.os); const wol = f.v1 - o.v1, srodek = o.os === (n0 >> 1), max = k - (pil ? pilSz + 0.12 : 0.08), lubS = styl === 'lubelski';
      let nac = rek ? (styl === 'neorenesans' ? ((o.os + (n0 >> 1)) % 2 ? 'odcinek' : 'trojkat') : ZAM[styl]) : szczytowe ? (styl === 'lubelski' && s.kond === 3 ? 'gzymsik' : 'brak') : styl === 'secesja' ? 'brak' : 'gzymsik';
      if (wol < 0.62) nac = 'brak'; if (srodek && rek && styl === 'klasycyzm' && wol > 0.9) nac = 'trojkat';
      const szN = Math.min(o.u1 - o.u0 + 0.7, max), opas = lubS && rek ? D.PROFIL.opaskaGruba : styl === 'secesja' && rek ? D.PROFIL.opaskaGruba : D.PROFIL.opaska, gr = opas.at(-1)[0];
      const wN = nac === 'trojkat' ? 0.24 + szN * 0.24 + 0.24 : nac === 'odcinek' ? 0.24 + szN * 0.2 + 0.24 : nac === 'przerwany' ? 0.24 + szN * 0.4 : 0.26, sc = nac === 'brak' ? 1 : Math.min(1, Math.max(0.55, (wol - gr - 0.12) / (wN + 0.2)));
      const q = D.okno(B, R, o, { los: losuj(s.ziarno + fi * 31 + o.os), naczol: 'brak', opas, klucz: nac === 'brak' && wol > 0.55, plyc: o.rodzaj === 'okno' ? o.v0 - f.v0 - 0.06 : 0, slemie: styl === 'secesja' ? 0.64 : 0.7, szprosy: styl === 'lubelski' || styl === 'secesja' && szczytowe });
      dod(q);
      if (nac !== 'brak') { const t = D.naczolek(B, R, (o.u0 + o.u1) / 2, szN, o.v1 + gr + 0.06 + 0.2 * sc, wol < wN + gr + 0.1 && nac !== 'gzymsik' ? (wol > 0.95 ? 'odcinek' : 'gzymsik') : nac, { s: sc }); if (t) kot.push({ typ: 'tympanon', kond: fi + 1, os: o.os, ...t }); }
      otwory.push(o);
      // pole ściany po prawej stronie osi
      if (o.os < n0 - 1 && !pil) { const u1 = osie[o.os + 1] - sz0 / 2 - 0.28, u0 = o.u1 + 0.28; if (u1 - u0 > 0.3) kot.push({ typ: 'pole', kond: fi + 1, os: o.os, u: (u0 + u1) / 2, v: (o.v0 + o.v1) / 2, w: 0.01, szer: u1 - u0, wys: (o.v1 - o.v0) * 0.92 }); }
    }
    if (!szczytowe && (styl !== 'neorenesans' && styl !== 'klasycyzm' || !pil)) { set(fi + 1, 0); kordon(f.v1 - 0.02, 0.55); }
  });
  for (const [f, a, b, typ] of balk) { set(f, a); const c = (osie[a] + osie[b]) / 2, sz = osie[b] - osie[a] + sz0 + 1.05; D.balkon(B, R, c, Math.min(sz, W - 0.2), kond[f].v0 + 0.05, { L: s.kond > 3 && f > 1 ? 0.75 : 1.05, konsole: b - a + 2, typ }); kot.push({ typ: 'balkon', kond: f, u: c, v: kond[f].v0 + 0.05, w: 0, szer: Math.min(sz, W - 0.2), wys: 1 }); }

  // ---------- pilastry i boniowane naroża ----------
  set(1, 0);
  if (s.kond > 1) {
    const v0 = hp + 0.37, v1 = H - he + 0.02;
    if (pil && duzy) { const uu = [pilSz / 2 + 0.06, ...osie.slice(1).map((c, i) => (c + osie[i]) / 2), W - pilSz / 2 - 0.06]; uu.forEach((c, i) => { D.pilaster(B, R, c, pilSz, v0, v1, { glowica: styl === 'neorenesans' ? 'liscie' : 'jonska', kanele: styl === 'klasycyzm' }); pilastry.push({ nr: i, u: c, v0, v1, szer: pilSz, w: 0.11 }); }); }
    else for (const [a, b] of [[0, 0.55], [W - 0.55, W]]) { const m = Math.round((v1 - v0) / 0.42), h = (v1 - v0) / m; for (let j = 0; j < m; j++) { const d = j % 2 ? 0.16 : 0; R.klocek(B, 'bonie', a ? a + d : a, a ? b : b - d, v0 + h * j + 0.01, v0 + h * (j + 1) - 0.01, 0, 0.055, { faza: 0.022 }); } }
  }
  // ---------- belkowanie i attyka ----------
  const vf = H - he, vg = H - 0.72 * sg; R.listwa(B, 'gzyms', [[0, vf], [W, vf]], [[0, 0], [0, 0.07], [0.04, 0.1], [0.09, 0.1], [0.12, 0.04], [0.12, 0]], { ukos });
  R.plyta(B, 'tynk', [[0, vf], [W, vf], [W, H], [0, H]]);
  for (let i = 0, m = Math.max(1, Math.round(W / 2.4)); i < m; i++) kot.push({ typ: 'fryz', os: i, u: W * (i + 0.5) / m, v: (vf + 0.12 + vg) / 2, w: 0.012, szer: W / m - 0.1, wys: vg - vf - 0.16 });
  D.gzymsWienczacy(B, R, 0, W, vg, { skala: sg, ukos }); gzymsy.push({ v: vg, wys: 0.72 * sg, wysieg: 0.78 * sg, rodzaj: 'wieńczący' });
  let hA = 0; const at = s.attyka ?? 'gladka';
  if (at === 'renesans') { hA = D.attykaRenesans(B, R, 0, W, H, { h: Math.min(3.1, 2.2 + W * 0.08) }); kot.push({ typ: 'attyka', u: W / 2, v: H + hA * 0.24, w: 0.02, szer: W - 0.4, wys: hA * 0.4 }); }
  else if (at === 'tralki') { hA = 1.05; D.balustradaTralkowa(B, R, 0.02, W - 0.02, H, -0.22, 1.05, { slupy: Math.max(2, Math.round(W / 3)), rola: 'attyka' }); }
  else if (at === 'szczyt' || at === 'szczyty') {
    hA = 0.7; R.klocek(B, 'attyka', 0, W, H, H + 0.6, -0.4, 0, { tyl: true, dol: false }); R.listwa(B, 'attyka', [[0, H + 0.6], [W, H + 0.6]], [[0, -0.44], [0, 0.06], [0.05, 0.1], [0.1, 0.1], [0.12, -0.44]], {});
    const c = s.szczytOs !== undefined ? osie[s.szczytOs] : W / 2, sw = Math.min(W * 0.62, s.szczytSzer ?? 7.5); kot.push(D.szczyt(B, R, c, sw, H + 0.7, sw * 0.62, {})); hA = 0.7 + sw * 0.62;
    if (at === 'szczyty') for (const z of [-1, 1]) { const q = Math.min(3.4, (W - sw) / 2 - 0.3); if (q > 1.6) kot.push(D.szczyt(B, R, c + z * (W / 2 - q / 2 - 0.1), q, H + 0.7, q * 0.62, {})); }
    for (let i = 0, m = Math.round(W / 2.6); i <= m; i++) { const uu = 0.2 + (W - 0.4) * i / m; if (Math.abs(uu - c) > sw / 2 + 0.3) B.toczona('attyka', R.p(uu, H + 0.7, -0.2), [[0.16, 0], [0.16, 0.06], [0.07, 0.1], [0.15, 0.24], [0.16, 0.36], [0.1, 0.5], [0.03, 0.56], [0, 0.72]], 8); }
  } else if (at === 'gladka') { hA = 0.75; R.klocek(B, 'attyka', 0, W, H, H + 0.62, -0.3, 0, { tyl: true, dol: false }); R.listwa(B, 'attyka', [[0, H + 0.62], [W, H + 0.62]], [[0, -0.34], [0, 0.05], [0.05, 0.09], [0.11, 0.09], [0.13, -0.34]], {}); const m = Math.max(1, Math.round(W / 2.6)); for (let i = 0; i < m; i++) D.plycina(B, R, W * i / m + 0.25, W * (i + 1) / m - 0.25, H + 0.14, H + 0.5, 'attyka'); }

  const zMac = (q) => ({ ...q, macierz: R.macierz(q.u, q.v, q.w ?? 0), srodek: R.p(q.u, q.v, q.w ?? 0), normalna: R.n(0, 0, 1) });
  return {
    rama: R, szer: W, wys: H, wysAttyki: hA, styl, osie, rozstaw: k, kondygnacje: kond, otwory: otwory.map((o) => zMac({ ...o, u: (o.u0 + o.u1) / 2, v: (o.v0 + o.v1) / 2, w: 0, szer: o.u1 - o.u0, wys: o.v1 - o.v0 })),
    gzymsy, pilastry, kotwice: kot.map(zMac), szyldy: szyldy.map(zMac), macierz: (u1, v1, w1, sk) => R.macierz(u1, v1, w1, sk), punkt: (u1, v1, w1) => R.p(u1, v1, w1),
  };
}

/** Ściana drugorzędna: siatka okien z prawdziwym cofnięciem. poziom 2 = z opaską i podziałem, 1 = samo cofnięcie, 0 = szyba na licu (daleki plan). */
export function scianaZwykla(B, R, { bud, kond, ziarno, poziom = 1, okna = true, ukos = [0, 0], rola = 'tynk', gzyms = true, vOd = -9 }) {
  const { W, H } = R, los = losuj(ziarno), n = okna ? Math.floor(W / 2.7) : 0; B.dane(bud, los(), 0, 0);
  if (!n) { R.plyta(B, rola, [[0, -1.5], [W, -1.5], [W, H], [0, H]]); }
  else {
    const h = (H - 0.5) / kond, k = W / n, sz = h > 5 ? Math.min(1.7, k * 0.6) : Math.min(1.15, k * 0.45);
    for (let f = 0; f < kond; f++) {
      const v0 = f ? h * f : -1.5, v1 = f === kond - 1 ? H : h * (f + 1), o = [];
      for (let i = 0; i < n; i++) if (los() > (poziom > 1 ? 0.04 : 0.1) && h * f + h * 0.3 > vOd) { const c = k * (i + 0.5); o.push({ u0: c - sz / 2, u1: c + sz / 2, v0: h * f + h * 0.3, v1: h * f + h * 0.84, typ: h > 5 ? 'pelny' : 'prosty', os: i }); }
      B.dane(bud, los(), f, 0); if (poziom > 0) R.plyta(B, rola, [[0, v0], [W, v0], [W, v1], [0, v1]], o.map((q) => sciezkaOtworu(q.u0, q.u1, q.v0, q.v1, q.typ))); else if (!f) R.plyta(B, rola, [[0, -1.5], [W, -1.5], [W, H], [0, H]]);
      for (const q of o) {
        if (!poziom) { B.dane(bud, los(), f, q.os); R.quad(B, 'szyba', [[q.u0, q.v0, 0.02], [q.u1, q.v0, 0.02], [q.u1, q.v1, 0.02], [q.u0, q.v1, 0.02]], [(los() - 0.5) * 0.04, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); continue; }
        B.dane(bud, los(), f, q.os); const g = 0.17; R.oscieze(B, 'oscieze', sciezkaOtworu(q.u0, q.u1, q.v0, q.v1, q.typ), 0, -g, true);
        if (poziom > 1) { D.stolarka(B, R, q, { gl: g, slemie: 0.7, los }); D.podokiennik(B, R, q.u0, q.u1, q.v0); D.opaska(B, R, q, D.PROFIL.pasek); }
        else { R.quad(B, 'szyba', [[q.u0, q.v0, -g], [q.u1, q.v0, -g], [q.u1, q.v1, -g], [q.u0, q.v1, -g]], [(los() - 0.5) * 0.04, (los() - 0.5) * 0.03, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); const c = (q.u0 + q.u1) / 2; R.quad(B, 'stolarka', [[c - 0.05, q.v0, -g + 0.03], [c + 0.05, q.v0, -g + 0.03], [c + 0.05, q.v1, -g + 0.03], [c - 0.05, q.v1, -g + 0.03]], [0, 0, 1]); }
      }
    }
  }
  if (gzyms) { B.dane(bud, los(), kond, 0); R.listwa(B, 'gzyms', [[0, H - 0.42], [W, H - 0.42]], poziom > 1 ? D.PROFIL.kordon.map(([a, b]) => [a * 1.1, b * 1.3]) : [[0, 0], [0.1, 0.12], [0.3, 0.2], [0.4, 0.34], [0.42, 0]], { ukos, konce: true }); }
}
