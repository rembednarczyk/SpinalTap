// node koszt.mjs <parametry> <w> <h> <kadry>: czas klatki przed i po, na przemian
import { readFileSync } from 'node:fs'; import { gra, kadr } from './lib.mjs';
const [par, w, h, lista] = process.argv.slice(2), K = JSON.parse(readFileSync('kadry.json'));
const m = {};
for (const d of ['przed', 'po', 'po', 'przed']) { const g = await gra('dist-' + d, par, { w: +w, h: +h, godzina: 22 });
  try { for (const k of lista.split(',')) { await kadr(g.page, K[k], `/tmp/p3a3w-k.png`);
    const t = await g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); const T = []; for (let i = 0; i < 14; i++) { const n = s.frames(), a = performance.now(); while (s.frames() < n + 1) await kl(); T.push(performance.now() - a); } return T.sort((a, b) => a - b)[4]; });
    ((m[k] ??= {})[d] ??= []).push(+t.toFixed(0)); } } finally { await g.stop(); } }
for (const k in m) { const a = Math.min(...m[k].przed), b = Math.min(...m[k].po); console.log(k, JSON.stringify(m[k]), ((b / a - 1) * 100).toFixed(1) + '%'); }
