// Ruch: 3 kolejne klatki marszu i 3 obrotu, wejście i wyjście farby w tej samej klatce.
import { gra, gotowe, klatka, PO } from './h.mjs';
const { page, stop } = await gra(PO, 'weather=rain&look=full', {});
try {
  await page.evaluate(() => { const s = window.__seki; s.teleport(300, -84, Math.PI / 2); s.step(40, { moveZ: 1 }); });
  await gotowe(page);
  for (let k = 0; k < 3; k++) { await page.evaluate(() => window.__seki.step(1, { moveZ: 1 })); await klatka(page, `out/d-marsz${k}`, { capture: k === 0 }); }
  await page.evaluate(() => window.__seki.step(20, {}));
  for (let k = 0; k < 3; k++) { await page.evaluate(() => window.__seki.step(1, { lookYaw: 0.01 })); await klatka(page, `out/d-obrot${k}`, { capture: false }); }
} finally { await stop(); }
