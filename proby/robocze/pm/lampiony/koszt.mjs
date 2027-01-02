// koszt.mjs <jakość> [obrót]: czas klatki w SwiftShaderze, jedna gra naraz (dwie nie mieszczą się w pamięci), przed/po/po/przed
import { KADRY, gra, kadr } from '../lib.mjs';
const K = { mega: KADRY.mega, t22: JSON.parse((await import('node:fs')).readFileSync('/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/pochyl.json', 'utf8')).kadry.t22 };
const [q] = process.argv.slice(2), M = import.meta.dirname, par = `quality=${q}&weather=rain&crowd=off&traffic=off&look=full,elewacje`, T = { przed: {}, po: {} };
for (const co of (process.argv[3] ?? 'przed,po').split(',')) {
  const g = await gra(`${M}/dist-${co}`, co === 'po' ? `${par}` : par);
  try {
    for (const n of ['mega', 't22']) {
      await kadr(g.page, K[n], `${M}/koszt-${q}.png`);
      const t = await g.page.evaluate(async () => {
        const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())), k = async (n) => { const o = s.frames(); while (s.frames() < o + n) await kl(); };
        await k(3); const ts = []; for (let i = 0; i < 30; i++) { const a = performance.now(), f = s.frames(); await k(1); ts.push((performance.now() - a) / (s.frames() - f)); } return ts;
      });
      (T[co][n] ??= []).push(t.sort((a, b) => a - b));
    }
  } finally { await g.stop(); }
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(T).map(([c, v]) => [c, Object.fromEntries(Object.entries(v).map(([n, t]) => [n, t.map((x) => [x[3], x[15]].map(Math.round))]))]))));
for (const n of ['mega', 't22']) { const w = (co, p) => T[co][n].map((t) => t[Math.floor(t.length * p)]); const sr = (a) => a.reduce((x, y) => x + y) / a.length;
  for (const p of [0.1, 0.5]) console.log(q, n, `centyl ${p * 100}: przed ${w('przed', p).map((x) => x.toFixed(0))} ms, po ${w('po', p).map((x) => x.toFixed(0))} ms, ${(100 * (sr(w('po', p)) / sr(w('przed', p)) - 1)).toFixed(1)} %`); }
