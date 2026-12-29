// node film.mjs <dist> <look> <katalog> <kamera> <sekunda świata od> <klatek> <szer> <wys> : 12 klatek na sekundę, od podanej sekundy
import { gra, kadr } from '../../p4/robocze/lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { C } from './kam.mjs';
const [dist, look, kat, k, od, n, w, h] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const g = await gra(dist, `weather=rain&look=${look}&crowd=off&traffic=off`, { godzina: +od / 60, w: +w, h: +h });
try {
  await kadr(g.page, C[k], `${kat}/start.png`);
  await g.page.evaluate((s) => { const q = window.__seki; q.jump({ clock: { seconds: s * 60 } }); q.step(1); }, +od);
  const t = Date.now();
  for (let i = 0; i < +n; i++) {
    const png = await g.page.evaluate(async () => { const s = window.__seki; s.step(5); const od = s.frames(); while (s.frames() <= od + 1) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); });
    writeFileSync(`${kat}/${String(i).padStart(3, '0')}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    if (i % 20 === 0) console.log(i, ((Date.now() - t) / 1000).toFixed(0), 's');
  }
} finally { await g.stop(); }
