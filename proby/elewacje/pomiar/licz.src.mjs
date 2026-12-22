import { nazwy, kat } from './lib.mjs';
import * as THREE from 'three';
import { buildPlac } from 'kit/plac.js';
import * as O from 'kit/ornament.js';
import { ozdoby } from 'pm/ozdoby.js';
for (const j of ['high', 'phone']) {
  const p = buildPlac(THREE, { jakosc: j, postacie: false }), T = {};
  for (const [g, r] of Object.entries(p.grupy)) for (const [ro, geo] of Object.entries(r)) if (geo.cat) for (const c of geo.cat) { const b = nazwy[c].split('|')[0]; (T[b] ??= {}); const k = kat(nazwy[c], ro); T[b][k] = (T[b][k] ?? 0) + 1; }
  console.log('=====', j);
  for (const b of [130, 129, 127, 131, 134, 95, 97, 96, 111, 87, 84, 126, 161]) {
    const e = p.elewacje.filter((q) => q.budynek === b), g = e.find((q) => q.glowna);
    const oz = {}; for (const typ of ['pole', 'fryzPortalu', 'kartusz']) { const kot = g.kotwice.filter((k) => k.typ === typ); if (kot.length) try { oz[typ + '×' + kot.length] = ozdoby({ THREE, O, p: { elewacje: [{ ...g, kotwice: kot }] }, mat: {}, scene: { add() {} }, hi: j === 'high', lampy: [] }).trojkaty; } catch (x) { oz[typ] = 'błąd ' + x.message; } }
    const t = T[b] ?? {}, s = Object.values(t).reduce((a, c) => a + c, 0);
    console.log(b, g.styl, `${g.szer.toFixed(1)}×${g.wys.toFixed(1)}+${g.wysAttyki.toFixed(1)} okien ${g.otwory.filter((o) => o.kond).length} parter ${g.otwory.filter((o) => !o.kond).length} razem ${s}`, Object.entries(t).sort((a, c) => c[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '), '| ozdoby', JSON.stringify(oz));
  }
}
