// node v-kadry.mjs <dist> <out> <parametry> <godzina> <kadry.json> <lista>
import { readFileSync } from 'node:fs';
import { KADRY, gra, kadr } from '../pm/p3b2/lib0.mjs';
const [dist, out, par, godz, plik, lista] = process.argv.slice(2), W = { ...KADRY, ...JSON.parse(readFileSync(plik, 'utf8')) };
const n = lista.split(','); if (n.length > 6) process.exit(2);
const g = await gra(dist, par, { godzina: +godz });
try { for (const k of n) { await kadr(g.page, W[k], `${out}/${k}-${godz}.png`);
  const t = await g.page.evaluate(async () => { const s = window.__seki, P = WebGL2RenderingContext.prototype, kl = () => new Promise((r) => requestAnimationFrame(() => r())), w = async (n) => { const od = s.frames(); while (s.frames() < od + n) await kl(); };
    let draws = 0, tri = 0; const st = {}; for (const m of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) { st[m] = P[m]; P[m] = function (...a) { draws++; const c = m.startsWith('drawElements') ? a[1] : a[2]; tri += c / 3 * (m.endsWith('Instanced') ? a[a.length - 1] : 1); return st[m].apply(this, a); }; }
    await w(1); draws = 0; tri = 0; const f0 = s.frames(); await w(2); const f = s.frames() - f0; for (const m in st) P[m] = st[m]; return { draws: draws / f, tri: Math.round(tri / f) }; });
  console.log(k, JSON.stringify(t)); } } finally { await g.stop(); }
