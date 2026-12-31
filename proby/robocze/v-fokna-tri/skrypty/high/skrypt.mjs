import { writeFileSync } from 'node:fs';
const { openGame } = await import(process.env.ZDJECIA_LIB);
const [q] = process.argv.slice(2); const W = {};
for (const [d, dist] of [['przed', process.env.DIST_PRZED], ['po', process.env.DIST_PO]]) for (const look of ['', '&look=full,elewacje']) {
  const g = await openGame(dist, (q === 'low' ? 'models=off&quality=low&touch' : 'models=off&quality=high') + look, 22, q === 'low' ? [800, 370] : [640, 360]);
  try {
    for (const [n, x, z, yaw, walk] of [['deptak', 270, -81, Math.PI / 2, 71], ['ulica', 330, -84, -Math.PI / 2, 0], ['rynek', 531, -53, Math.PI / 2, 0]]) {
      const r = await g.page.evaluate(async ({ x, z, yaw, walk }) => {
        const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
        s.teleport(x, z, yaw); if (walk) s.step(walk, { moveZ: 1 }); else s.step(1);
        const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled())) await kl();
        const p = s.perf(); return [p.drawCalls, p.activeTriangles];
      }, { x, z, yaw, walk });
      W[`${q}${look} ${n} ${d}`] = r; console.log(q, look, n, d, r.join(' '));
    }
  } finally { await g.stop(); }
}
writeFileSync(`${process.env.OUT}/tri.json`, JSON.stringify(W));
