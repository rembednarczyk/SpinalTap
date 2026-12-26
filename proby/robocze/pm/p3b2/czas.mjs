// node czas.mjs <dist…>: czas klatki i wywołania rysowania, jakość high, 2 kadry, na zmianę
import { KADRY, gra, kadr } from '../lib.mjs';
import { readFileSync } from 'node:fs';
const W = JSON.parse(readFileSync('p3b2/kadry.json', 'utf8'));
for (const dist of process.argv.slice(2)) {
  const g = await gra(dist, 'weather=clear&look=full,elewacje&quality=high', { godzina: 22 });
  try {
    for (const [n, k] of [['gora', W.gora], ['mega', KADRY.mega]]) {
      await kadr(g.page, k, 'p3b2/czas.png');
      const t = await g.page.evaluate(async () => {
        const s = window.__seki, P = WebGL2RenderingContext.prototype, kl = () => new Promise((r) => requestAnimationFrame(() => r())), k = async (n) => { const od = s.frames(); while (s.frames() < od + n) await kl(); };
        let draws = 0, tri = 0; const st = {};
        for (const m of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) { st[m] = P[m]; P[m] = function (...a) { draws++; const c = m.startsWith('drawElements') ? a[1] : a[2]; tri += c / 3 * (m.endsWith('Instanced') ? a[a.length - 1] : 1); return st[m].apply(this, a); }; }
        await k(1); draws = 0; tri = 0; const f0 = s.frames(); await k(2); const d = draws / (s.frames() - f0), tr = tri / (s.frames() - f0);
        for (const m in st) P[m] = st[m];
        const ts = []; for (let i = 0; i < 12; i++) { const a = performance.now(), f = s.frames(); await k(1); ts.push((performance.now() - a) / (s.frames() - f)); }
        ts.sort((x, y) => x - y); return { draws: d, tri: Math.round(tr), min: Math.round(ts[0]), med: Math.round(ts[6]) };
      });
      console.log(dist, n, JSON.stringify(t));
    }
  } finally { await g.stop(); }
}
