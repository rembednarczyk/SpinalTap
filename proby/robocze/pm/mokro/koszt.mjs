// koszt.mjs <jakość>: czas klatki przed i po, na zmianę w dwóch otwartych grach (druga stoi), SwiftShader
import { KADRY, gra, kadr } from '../lib.mjs';
const [q] = process.argv.slice(2), M = import.meta.dirname, par = `quality=${q}&weather=rain&crowd=off&traffic=off&look=full`;
const G = [await gra(`${M}/dist-przed`, par), await gra(`${M}/dist-po`, `${par},mokro`)];
const stoi = (g, on) => g.page.evaluate((on) => {
  if (!globalThis.__raf) { const raf = window.requestAnimationFrame.bind(window), q = []; globalThis.__raf = { on: false, q, raf }; window.requestAnimationFrame = (f) => (globalThis.__raf.on ? (q.push(f), 0) : raf(f)); }
  const R = globalThis.__raf; R.on = on; if (!on) for (const f of R.q.splice(0)) R.raf(f);
}, on);
const mierz = (g) => g.page.evaluate(async () => {
  const s = window.__seki, kl = () => new Promise((r) => globalThis.__raf.raf(() => r())), gl = document.querySelector('canvas').getContext('webgl2'), px = new Uint8Array(4);
  const n = async (k) => { const o = s.frames(); while (s.frames() < o + k) await kl(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return s.frames() - o; };
  await n(2); const a = performance.now(), k = await n(4); return (performance.now() - a) / k;
});
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
try {
  for (const n of ['mega', 'prog']) {
    for (const i of [0, 1]) { await stoi(G[1 - i], true); await stoi(G[i], false); await kadr(G[i].page, KADRY[n], `${M}/koszt-${q}.png`); }
    const t = [[], []];
    for (let r = 0; r < 9; r++) for (const i of r % 2 ? [1, 0] : [0, 1]) { await stoi(G[1 - i], true); await stoi(G[i], false); t[i].push(await mierz(G[i])); }
    const par2 = t[0].map((a, r) => t[1][r] / a - 1);
    console.log(q, n, `przed ${med(t[0]).toFixed(0)} ms, po ${med(t[1]).toFixed(0)} ms, mediana ilorazów ${(100 * med(par2)).toFixed(1)} % (${par2.map((x) => (100 * x).toFixed(0)).join(' ')}), min ${Math.min(...t[0]).toFixed(0)}/${Math.min(...t[1]).toFixed(0)}`);
  }
} finally { for (const g of G) { await stoi(g, false); await g.stop(); } }
