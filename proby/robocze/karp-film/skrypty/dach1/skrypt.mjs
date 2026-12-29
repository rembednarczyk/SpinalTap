// Film przelotu hologramu Neon Koi: klatki od `z` do `do` z ciągu 10 na sekundę od sekundy świata 1331. Pominięte klatki idą samą symulacją, więc części pasują do siebie.
import { writeFileSync } from 'node:fs';
const { openGame, shoot } = await import(process.env.ZDJECIA_LIB);
const [nazwa, cam, q, z, doo] = process.argv.slice(2);
const v = (x, y, z) => ({ x, y, z });
const C = { f3: { eye: v(280, 1.7, -81), at: v(311, 13.6, -86), fov: 52, shift: 0 }, f4: { eye: v(300, 19.5, -69.5), at: v(310, 12, -87), fov: 72, shift: 0 } };
const g = await openGame(process.env.DIST_PO, `weather=rain&look=full,elewacje&crowd=off&traffic=off${q === 'low' ? '&quality=low' : ''}`, 1331 / 60, [800, 450]);
try {
  await shoot(g.page, C[cam]);
  await g.page.evaluate((n) => { const s = window.__seki; s.jump({ clock: { seconds: 1331 * 60 } }); s.step(1); for (let i = 0; i < n; i++) s.step(6); }, +z);
  const t = Date.now();
  for (let i = +z; i < +doo && Date.now() - t < 960000; i++) {
    const png = await g.page.evaluate(async () => { const s = window.__seki; s.step(6); const od = s.frames(); while (s.frames() <= od) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); });
    writeFileSync(`${process.env.OUT}/${nazwa}-${String(i).padStart(3, '0')}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    if (i % 10 === 0) console.log(i, ((Date.now() - t) / 1000).toFixed(0), 's');
  }
} finally { await g.stop(); }
