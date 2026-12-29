import { gra, kadr } from '../lib.mjs'; import { readFileSync } from 'node:fs';
const K = JSON.parse(readFileSync('patronka/kadry.json', 'utf8')), W = {};
for (const d of ['przed', 'koniec', 'przed', 'koniec']) {
  const g = await gra(`patronka/dist-${d}`, 'weather=clear&look=full,elewacje&crowd=off&traffic=off', {});
  try { for (const k of ['m10', 'twarz']) { await kadr(g.page, K[k], `patronka/n/koszt/${d}-${k}.png`);
    const t = await g.page.evaluate(async () => { const s = window.__seki, r = []; for (let i = 0; i < 16; i++) { const f = s.frames(), a = performance.now(); while (s.frames() === f) await new Promise((q) => requestAnimationFrame(q)); if (i > 3) r.push(performance.now() - a); } return r.sort((x, y) => x - y); });
    (W[`${k} ${d}`] ??= []).push(...t); } } finally { await g.stop(); }
}
for (const [k, v] of Object.entries(W)) { v.sort((a, b) => a - b); console.log(k, 'mediana', v[v.length >> 1].toFixed(0), 'ms, najmniej', v[0].toFixed(0), 'n', v.length); }
