// Skąd koszt low: pełny wygląd, bez farby, farba bez malunku ściany. Bez zapisu klatek.
import { gra, ustaw, start, gotowe, PO, PRZED } from './h.mjs';
const V = { pelny: [PO, 'full', ''], bezfarby: [PO, 'kreska,okna,wieze,mrok', ''], bezmalunku: [PO, 'full', 'sciana'], main: [PRZED, 'full', ''] };
for (const n of process.argv[2].split(',')) {
  const [d, look, cut] = V[n];
  const { page, stop } = await gra(d, 'weather=rain&look=' + look, {});
  try {
    if (cut) await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype, o = P.shaderSource; globalThis.__ciete = 0; P.shaderSource = function (s, t) { for (const [a, r] of [['vec3 wallPaint(vec3 albedo, vec2 q0, vec2 meta, vec3 n, vec3 p, float night) {', 'albedo'], ['vec3 wallShade(vec3 color) {', 'color'], ['float dabAt(vec2 q) {', '1.0']]) if (t.includes(a)) { globalThis.__ciete++; t = t.replace(a, a + '\n return ' + r + ';'); } return o.call(this, s, t); }; });
    await ustaw(page, 'low'); await start(page, 22);
    await page.evaluate(() => { const s = window.__seki; s.view(null); s.teleport(300, -84, Math.PI / 2); s.step(40, { moveZ: 1 }); }); await gotowe(page);
    const t = await page.evaluate(async () => { const s = window.__seki, G = globalThis.__g, kl = () => new Promise((f) => requestAnimationFrame(() => f())), n = async (k) => { const od = s.frames(); while (s.frames() < od + k) await kl(); }; await n(3); const w = []; for (let i = 0; i < 10; i++) { const t0 = performance.now(), a = s.frames(); await n(1); w.push(Math.round((performance.now() - t0) / (s.frames() - a))); } G.time = true; G.times = []; await n(4); G.time = false; return { klatki: w, med: w.slice().sort((a, b) => a - b)[5], farba: G.times.map(Math.round), ciete: globalThis.__ciete ?? null }; });
    console.log(n, JSON.stringify(t));
  } finally { await stop(); }
}
