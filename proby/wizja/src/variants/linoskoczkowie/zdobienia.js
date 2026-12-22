// Zdobienia elewacji: lubelska sieć w polach, fryzach i attykach, maszkarony trzymające liny w zębach, kartusz kliniki, medaliony.
export function zdobienia({ THREE, O, p, mat, hi, scene }) {
  // osobny zestaw na każdy odcinek pierzei: to, co za kamerą, nie jest rysowane
  const odcinki = new Map(); let z = null; const los = O.los(77), pam = new Map();
  const wklej = (klucz, rob, macierz, role) => { if (!pam.has(klucz)) { const q = new O.Zestaw(); rob(q); pam.set(klucz, q); } z.wstaw(pam.get(klucz), macierz, role); };
  const BLISKO = new Set(['w67499277', 'w66330644', 'w67498760', 'w67498732', 'w67499276', 'w67499278', 'w66330638']);
  const R2 = (x) => Math.round(x * 20) / 20;
  for (const e of p.elewacje) {
    if (!e.glowna) continue; const id = e.id.split('/')[0], bl = BLISKO.has(id), x = e.punkt(e.szer / 2, 0, 0)[0]; if (x < 268 || x > 440) continue; if (!hi && !bl) continue;
    { const k = `${e.normalna[2] > 0 ? 'N' : 'S'}${Math.floor((x - 268) / 30)}`; if (!odcinki.has(k)) odcinki.set(k, new O.Zestaw(`zdobienia-${k}`)); z = odcinki.get(k); }
    const kl = id === 'w67499277', J = kl && hi ? 'high' : 'phone', nr = e.budynek, zl = kl || id === 'w66330644' ? 'zloto' : 'stiuk';
    for (const k of e.kotwice) {
      const w = R2(k.szer), h = R2(k.wys), M = k.macierz;
      if (k.typ === 'pole') { const n = Math.max(1, Math.round(w / 0.80)), m = w * 0.86 / n, r = Math.max(1, Math.floor(h * 0.94 / m)); wklej(`p${w}|${h}|${J}|${zl}|${nr % 3}`, (q) => { q.dodaj('stiuk', O.przeciagnij([{ p: [[-w * 0.47, -h * 0.485], [w * 0.47, -h * 0.485], [w * 0.47, h * 0.485], [-w * 0.47, h * 0.485]], zamk: true }], { szer: 0.05, wys: 0.045 })); O.naloz(q, O.siec({ kol: n, rzad: r, modul: m, wzor: [['gwiazda', 'serca'], ['kolo', 'owal'], ['serca', 'romb']][nr % 3], ziarno: nr }), { szer: 0.052, wys: 0.062, jakosc: 'phone', rolaRozet: zl }); }, M); }
      else if (k.typ === 'fryz' && h > 0.12) { const n = Math.max(2, Math.round(w / h)), m = w / n; wklej(`f${w}|${h}|${nr % 3}`, (q) => O.naloz(q, O.siec({ kol: n, rzad: 1, modul: m, prop: h / m, wzor: [['gwiazda', 'serca'], ['kolo', 'serca'], ['serca', 'romb']][nr % 3], ramka: false }), { szer: 0.026, wys: 0.034, jakosc: 'phone', rolaRozet: zl }), M); }
      else if (k.typ === 'tympanon') wklej(`t${h}`, (q) => { q.dodaj('stiuk', O.muszla(h * 0.95, 9, 0.10, hi && bl), O.mac(0, -h * 0.45, 0)); for (const s of [-1, 1]) q.dodaj('stiuk', O.rozeta(1, 'phone'), O.mac(s * w * 0.33, -h * 0.2, 0.01, 0, 0, 0, h * 0.24)); }, M);
      else if (k.typ === 'klucz' && bl) wklej(`k${J}`, (q) => O.maszkaron({ r: 0.17, jakosc: 'phone', obiektyw: true, z: q }), M.clone().multiply(O.mac(0, 0, 0.03)));
      else if (k.typ === 'podokno' && bl && h > 0.2) wklej(`o${w}|${h}`, (q) => { const n = Math.max(2, Math.round(w / h)); O.naloz(q, O.siec({ kol: n, rzad: 1, modul: w * 0.94 / n, prop: Math.min(1.2, h * 0.82 / (w * 0.94 / n)), wzor: ['serca', 'kolo'], ramka: false }), { szer: 0.024, wys: 0.028, jakosc: 'phone' }); }, M);
      else if (k.typ === 'medalion') wklej(`m${w}`, (q) => { O.naloz(q, O.siecPromienista({ r: w * 0.47, ramion: 12 }), { szer: 0.04 * Math.max(1, w * 0.7), wys: 0.05, jakosc: 'phone', rolaRozet: 'zloto' }); if (w > 1) O.godlo({ h: w * 0.42, jakosc: 'phone', winna: false, z: q, m: O.mac(0, -w * 0.21, 0.05) }); }, M);
      else if (k.typ === 'attyka' && bl) { const n = Math.round(w / h) | 1, m = w / n; wklej(`a${w}`, (q) => O.naloz(q, O.siec({ kol: n, rzad: 1, modul: m, prop: h * 0.8 / m, wzor: ['gwiazda', 'serca', 'kolo'], ramka: false, ziarno: 5 }), { szer: 0.05, wys: 0.06, jakosc: 'phone', rolaRozet: 'zloto' }), M.clone().multiply(O.mac(0, 0, 0.02))); }
      else if (k.typ === 'fryzPortalu') O.naloz(z, O.siec({ kol: Math.round(w / h), rzad: 1, modul: w / Math.round(w / h), wzor: ['gwiazda', 'serca'], ramka: false }), { szer: 0.02, wys: 0.03, jakosc: J, rolaRozet: 'zloto', macierz: M });
      else if (k.typ === 'kartusz') O.kartusz({ h: h * 1.2, tresc: 'koziol', jakosc: J, z, m: M.clone().multiply(O.mac(0, 0.05, 0.04)) });
    }
    // winorośl z herbu na narożach bliskich kamienic: pnie się od cokołu do gzymsu
    if (kl || id === 'w67498760' || id === 'w67498732') for (const s of [0, 1]) { const u = s ? e.szer - 0.42 : 0.42, v0 = kl && s ? 5.3 : 1.1, H = e.wys - 0.5 - v0; O.winorosl({ p: [[0, 0], [0.05, H * 0.3], [-0.04, H * 0.65], [0, H]], skala: 0.62, fala: 0.24, gestosc: 1.9, grona: 0.3, ziarno: nr + s, jakosc: 'phone', z, m: e.macierz(u, v0, 0.13), role: { pedy: 'zelazo', liscie: 'zielen', grona: 'grona' } }); }
  }
  let trojkaty = 0; for (const q of odcinki.values()) { const g = q.gotowe({ ...mat, mur: mat.gzyms, zelazo: mat.kute, grona: mat.zloto, tarcza: mat.karmin, koziol: mat.zloto, oko: mat.zarnik, szklo: mat.zarnik, zielen: mat.brazLisc }); scene.add(g.group); trojkaty += g.trojkaty; } void THREE; void los;
  return { update() {}, trojkaty };
}
