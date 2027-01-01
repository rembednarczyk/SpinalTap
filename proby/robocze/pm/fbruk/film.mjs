// Marsz po deptaku w deszczu: klatki od z do do, 10 na sekundę, 1,5 m/s.
import { writeFileSync } from 'node:fs';
const { openGame, shoot } = await import(process.env.ZDJECIA_LIB);
const [co, z, doo] = process.argv.slice(2);
const cam = (i) => ({ eye: { x: 302 + 0.15 * i, y: 1.7 + 0.02 * Math.sin(i * 1.1), z: -83.5 }, at: { x: 342 + 0.15 * i, y: 2.2, z: -85 }, fov: 58, shift: 0 });
const g = await openGame(co === 'po' ? process.env.DIST_PO : process.env.DIST_PRZED, 'weather=rain&quality=high&look=full,elewacje&crowd=off&traffic=off', 22, [800, 450]);
try {
  await shoot(g.page, cam(+z));
  await g.page.evaluate((n) => { const s = window.__seki; for (let i = 0; i < n; i++) s.step(6); }, +z);
  const t = Date.now();
  for (let i = +z; i < +doo && Date.now() - t < 960000; i++) {
    const png = await g.page.evaluate(async (c) => { const s = window.__seki; s.step(6); s.view(c.eye, c.at); const od = s.frames(); while (s.frames() <= od + 1) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); }, cam(i));
    writeFileSync(`${process.env.OUT}/${co}-${String(i).padStart(3, '0')}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    if (i % 10 === 0) console.log(i, ((Date.now() - t) / 1000).toFixed(0), 's');
  }
} finally { await g.stop(); }
