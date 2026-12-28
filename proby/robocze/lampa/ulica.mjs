// node ulica.mjs <dist> <katalog> <parametry> <godzina> '<json: {nazwa:[okoX,okoZ,celX,celZ,wys,celWys]}>'  (najwyżej 6 kadrów)
import { gra } from './lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat, param, godz, lista] = process.argv.slice(2);
mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, param, { w: 1280, h: 720, godzina: Number(godz) });
for (const [n, k] of Object.entries(JSON.parse(lista))) {
  const png = await page.evaluate(async ([x, z, cx, cz, wys = 1.7, cw = 0]) => {
    const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    s.teleport(cx, cz, 0); s.step(1); const cy = s.state().player.y;
    s.teleport(x, z, 0); s.step(1); const y = s.state().player.y;
    const d = Math.hypot(cx - x, cz - z);
    s.teleport(x - (cx - x) / d * 3, z - (cz - z) / d * 3, 0); s.step(1);
    s.view({ x, y: y + wys, z }, { x: cx, y: cy + cw, z: cz });
    const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    return s.capture();
  }, k);
  writeFileSync(`${kat}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
  console.log(n);
}
await stop();
