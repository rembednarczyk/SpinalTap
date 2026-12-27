import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('analiza.mjs', 'utf8'); s = s.slice(0, s.indexOf("const i = R.indexOf"));
s += `
const kat = [['wypiek mebli', /bakeDue@/], ['bliskie komórki', /streamCells@/], ['komórki/grunt', /map-city.ts:258/], ['setProps', /setProps@.*map-city/], ['auta', /vehicle-fleet|vehicle-views/], ['programy+klatka rozgrz.', /start-prep.ts/], ['modele/ubrania', /model-|garment|arm-room|body-room|babylonjs.loaders|character/], ['nowa gra', /startNewGame@/], ['UI', /react|ui\\/src/], ['texImage2D', /^texImage2D/], ['scene.render', /scene.pure.js/], ['reszta klatki', /main.tsx:292/], ['GC', /garbage/], ['natywne/czekanie', /^\\(program\\)|^\\(idle\\)/], ['inne', /./]];
const KROK = +R[0] || 1000, tab = {};
for (const [k, d, s] of X) { if (k < 0 || k > D.pok - D.start + 6000) continue; const a = st(s); const c = kat.find(([, re]) => a.some((x) => re.test(x)))[0]; const b = Math.floor(k / KROK); ((tab[b] ??= {})[c]) = (tab[b][c] ?? 0) + d; }
for (const [b, t] of Object.entries(tab)) console.log(String(b * KROK).padStart(6), Object.entries(t).sort((x, y) => y[1] - x[1]).filter((x) => x[1] > KROK / 60).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', '));
`;
writeFileSync('bins-run.mjs', s);
