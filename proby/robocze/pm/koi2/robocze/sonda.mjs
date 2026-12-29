// node sonda.mjs <dist> <look> <godz> <plik.json> <katalog-przed> : siatka przeszkód nad deptakiem i kadry „przed”
import { gra, kadr } from '../../p4/robocze/lib.mjs';
import { writeFileSync } from 'node:fs';
import { C } from './kam.mjs';
const [dist, look, godz, plik, kat, lista = ''] = process.argv.slice(2);
const g = await gra(dist, `weather=rain&look=${look}&crowd=off&traffic=off`, { godzina: +godz, w: 1280, h: 720 });
try {
  await g.page.evaluate(async () => { const s = window.__seki; s.teleport(315, -84, 0); s.step(1); for (let i = 0; i < 400 && !s.citySettled(); i++) await new Promise((r) => requestAnimationFrame(r)); });
  const r = await g.page.evaluate(() => {
    const lo = [280, 5, -97], hi = [350, 24, -68], q = .25, sc = globalThis.__cam.getScene(), o = {};
    for (const m of sc.meshes) {
      if (!m.isEnabled() || /^(p4|map-far|props-far|props-halo|sky|wet|moon|rain)/.test(m.name)) continue;
      const p = m.getVerticesData?.('position'), ix = m.getIndices?.(); if (!p || !ix || ix.length > 3e6) continue;
      m.computeWorldMatrix(true); const W = m.getWorldMatrix().m, nm = m.name.replace(/[-\d:.]+$/, '');
      const v = (i) => { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; return [x * W[0] + y * W[4] + z * W[8] + W[12], x * W[1] + y * W[5] + z * W[9] + W[13], x * W[2] + y * W[6] + z * W[10] + W[14]]; };
      for (let t = 0; t < ix.length; t += 3) {
        const a = [v(ix[t]), v(ix[t + 1]), v(ix[t + 2])]; let po = false;
        for (let k = 0; k < 3; k++) if (Math.min(a[0][k], a[1][k], a[2][k]) > hi[k] || Math.max(a[0][k], a[1][k], a[2][k]) < lo[k]) po = true;
        if (po) continue;
        const d = (i, j) => Math.hypot(a[i][0] - a[j][0], a[i][1] - a[j][1], a[i][2] - a[j][2]);
        const n = Math.min(400, Math.ceil(Math.max(d(0, 1), d(1, 2), d(0, 2)) / .2)) || 1;
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
          const x = [0, 1, 2].map((k) => a[0][k] + (a[1][k] - a[0][k]) * i / n + (a[2][k] - a[0][k]) * j / n);
          if (x.every((c, k) => c >= lo[k] && c <= hi[k])) { const k = x.map((c, k) => Math.floor((c - lo[k]) / q)).join(); (o[k] ??= nm); }
        }
      }
    }
    return { lo, q, o };
  });
  writeFileSync(plik, JSON.stringify(r)); console.log('woksele', Object.keys(r.o).length);
  for (const k of lista.split(',').filter(Boolean)) { await kadr(g.page, C[k], `${kat}/${k}-${godz}.png`); console.log(k); }
} finally { await g.stop(); }
