import { gra, gotowe, klatka, PO } from './h.mjs';
const { page, stop } = await gra(PO, 'weather=rain&look=full', {});
const V = JSON.parse(process.argv[2]);
try {
  // Seki w parze: kamera 3,5 m z tyłu, para między nią a kamerą.
  await page.evaluate(({ x, z }) => { const s = window.__seki; s.teleport(x, z - 0.8, 0); s.step(30, {}); const y = s.state().player.y; s.view({ x: x + 0.3, y: y + 1.6, z: z + 3.2 }, { x, y: y + 1, z: z - 0.8 }); }, V);
  await gotowe(page); await page.waitForTimeout(9000);
  await klatka(page, 'out/e-para');
  // Auto z ruchu z kierowcą, z 4 m z boku.
  const c = await page.evaluate(() => { const s = window.__seki; s.view(null); const p = s.state().player; return s.cars().map((c) => ({ ...c, d: Math.hypot(c.x - p.x, c.z - p.z) })).sort((a, b) => a.d - b.d).slice(0, 4); });
  console.log(JSON.stringify(c).slice(0, 500));
  const k = await page.evaluate(({ x, z }) => { const s = window.__seki; s.teleport(x + 12, z + 12, 0); s.step(3, {}); const c = s.cars().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; const sx = Math.cos(c.yaw), sz = -Math.sin(c.yaw); s.view({ x: c.x - sx * 2.6 + Math.sin(c.yaw) * 1.4, y: c.y + 1.4, z: c.z - sz * 2.6 + Math.cos(c.yaw) * 1.4 }, { x: c.x, y: c.y + 0.95, z: c.z }); return c; }, c[0]);
  console.log(JSON.stringify(k));
  await klatka(page, 'out/e-auto');
} finally { await stop(); }
