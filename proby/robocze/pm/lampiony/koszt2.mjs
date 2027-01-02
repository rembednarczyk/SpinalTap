// koszt2.mjs <jakość> <distA> <distB>: czas procesora procesu GPU na klatkę (SwiftShader), kolejność A B B A; odporne na obciążenie maszyny
import { KADRY, gra, kadr } from '../lib.mjs';
import { readFileSync, readdirSync } from 'node:fs';
const M = import.meta.dirname, [q, A, B] = process.argv.slice(2), K = { mega: KADRY.mega, t22: JSON.parse(readFileSync(`${M}/pochyl.json`, 'utf8')).kadry.t22 };
const par = `quality=${q}&weather=rain&crowd=off&traffic=off&look=full,elewacje`;
const dzieci = (root) => { const par = {}; for (const p of readdirSync('/proc')) if (/^\d+$/.test(p)) try { const s = readFileSync(`/proc/${p}/stat`, 'utf8').split(') ')[1].split(' '); par[p] = s[1]; } catch {} ; const moje = (p) => p && p !== '0' && (p === String(root) || moje(par[p])); return Object.keys(par).filter(moje); };
const gpu = () => dzieci(process.pid).find((p) => { try { return readFileSync(`/proc/${p}/cmdline`, 'utf8').includes('--type=gpu-process'); } catch { return false; } });
const cpu = (p) => { const s = readFileSync(`/proc/${p}/stat`, 'utf8').split(') ')[1].split(' '); return (Number(s[11]) + Number(s[12])) * 10; };
const W = { mega: [[], []], t22: [[], []] };
for (const i of [0, 1, 1, 0]) {
  const g = await gra([A, B][i], par, { godzina: 22 });
  try {
    const p = gpu();
    for (const n of ['mega', 't22']) {
      await kadr(g.page, K[n], `${M}/_koszt.png`);
      const kl = (n) => g.page.evaluate(async (n) => { const s = window.__seki, o = s.frames(); while (s.frames() < o + n) await new Promise((r) => requestAnimationFrame(() => r())); return s.frames() - o; }, n);
      await kl(4); const a = cpu(p), f = await kl(16); W[n][i].push((cpu(p) - a) / f); console.log(i ? 'po' : 'przed', n, W[n][i].at(-1).toFixed(0), 'ms CPU/klatkę');
    }
  } finally { await g.stop(); }
}
for (const [n, [a, b]] of Object.entries(W)) { const s = (x) => x.reduce((u, v) => u + v) / x.length; console.log(q, n, `przed ${s(a).toFixed(0)}, po ${s(b).toFixed(0)}, ${(100 * (s(b) / s(a) - 1)).toFixed(1)} %`); }
console.log('koniec');
