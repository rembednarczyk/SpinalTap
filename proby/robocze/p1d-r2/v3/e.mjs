import { gra, gotowe, klatka, PO } from './h.mjs';
const { page, stop } = await gra(PO, 'weather=rain&look=full', {});
const V = JSON.parse(process.argv[2]);
try {
  // Seki w parze: kamera 3,5 m z tyłu, para między nią a kamerą.
  await page.evaluate(({ x, z }) => { const s = window.__seki; s.teleport(x, z - 0.8, 0); s.step(30, {}); const y = s.state().player.y; s.view({ x: x + 0.3, y: y + 1.6, z: z + 3.2 }, { x, y: y + 1, z: z - 0.8 }); }, V);
  await gotowe(page); await page.waitForTimeout(9000);
  await klatka(page, 'out/e-para');
} finally { await stop(); }
