// node film.mjs <dist> <look> <katalog> <kamera> <sekunda świata od> <klatek> <szer> <wys> : 10 klatek na sekundę, od podanej sekundy
import { gra, kadr } from "../../p4/robocze/lib.mjs";
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { C } from './kam.mjs';
const [dist, look, kat, k, od, n, w, h] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const g = await gra(dist, `weather=rain&look=${look}&crowd=off&traffic=off${process.argv[10] === "low" ? "&quality=low" : ""}`, { godzina: +od / 60, w: +w, h: +h });
try {
  await kadr(g.page, C[k], `${kat}/start.png`);
  const t = Date.now(), nazwa = (i) => `${kat}/${String(i).padStart(3, '0')}.png`;
  let i0 = 0; while (existsSync(nazwa(i0))) i0++;
  // Dalszy ciąg od pierwszej brakującej klatki; przebieg kończy się sam po ok. 13 min.
  await g.page.evaluate((s) => { const q = window.__seki; q.jump({ clock: { seconds: s * 60 } }); q.step(1); }, +od + i0 / 10);
  for (let i = i0; i < +n && Date.now() - t < 720000; i++) {
    const png = await g.page.evaluate(async () => { const s = window.__seki; s.step(6); const od = s.frames(); while (s.frames() <= od) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); });
    writeFileSync(`${kat}/${String(i).padStart(3, '0')}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
    if (i % 20 === 0) console.log(i, ((Date.now() - t) / 1000).toFixed(0), 's');
  }
} finally { await g.stop(); }
