// Koszt F3: wywołania, trójkąty i czas klatki przed/po/po/przed na jednej jakości.
import { writeFileSync } from 'node:fs';
const { openGame, shoot, cameraNamed } = await import(process.env.ZDJECIA_LIB);
const [q, tylko] = process.argv.slice(2);
const kam = (e, a, fov) => ({ eye: { x: e[0], y: e[1], z: e[2] }, at: { x: a[0], y: a[1], z: a[2] }, fov, shift: 0 });
const K = { mega: cameraNamed('mega'), 'ulica-wsch': kam([300, 1.7, -83], [345, 5, -84], 60), 'ulica-zach': kam([345, 1.7, -83], [300, 5, -83], 60) };
if (tylko) for (const n of Object.keys(K)) if (n !== tylko) delete K[n];
const W = {};
for (const co of ['przed', 'po', 'po', 'przed']) {
  const g = await openGame(co === 'po' ? process.env.DIST_PO : process.env.DIST_PRZED, `quality=${q}&weather=rain&crowd=off&traffic=off&look=full,elewacje`, 22, [640, 360]);
  try {
    for (const n of Object.keys(K)) {
      await shoot(g.page, K[n]);
      const r = await g.page.evaluate(async () => {
        const s = window.__seki, kl = () => new Promise((ok) => requestAnimationFrame(() => ok())), k = async (ile) => { const o = s.frames(); while (s.frames() < o + ile) await kl(); };
        await k(2); const ts = [];
        for (let i = 0; i < (q === 'high' ? 5 : 7); i++) { const a = performance.now(), f = s.frames(); await k(1); ts.push((performance.now() - a) / (s.frames() - f)); }
        const p = s.perf(); return { ts: ts.sort((a, b) => a - b), drawCalls: p.drawCalls, activeTriangles: p.activeTriangles };
      });
      (W[`${co}/${n}`] ??= []).push(r);
      console.log(q, co, n, `min ${r.ts[0].toFixed(0)} p50 ${r.ts[r.ts.length >> 1].toFixed(0)} ms; wywołania ${r.drawCalls}, trójkąty ${r.activeTriangles}`);
    }
  } finally { await g.stop(); }
}
writeFileSync(`${process.env.OUT}/${q}${tylko ? '-' + tylko : ''}.json`, JSON.stringify(W));
