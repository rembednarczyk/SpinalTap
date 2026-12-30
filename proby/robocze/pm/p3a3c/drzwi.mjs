// drzwi.mjs <dist> <katalog>: Seki podchodzi do drzwi kliniki, wchodzi, liczby z gry i dwa kadry
import { gra } from './lib.mjs';
const [dist, out] = process.argv.slice(2); const g = await gra(dist, 'weather=clear&crowd=off&traffic=off&look=full,elewacje', { godzina: 22 });
import { writeFileSync } from 'node:fs';
try { const r = await g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())), o = []; await s.tilesAt(321.4, -76); s.teleport(321.4, -76, 0); s.step(1); s.jump({}); while (s.state().screen !== 'playing') await kl();
  s.view({ x: 324, y: 1.6, z: -77 }, { x: 321.4, y: 1.2, z: -72.6 }); const k = []; const poz = () => { const p = s.state().player?.position ?? s.state().player; return p ? [p.x, p.z].map((v) => +v.toFixed(2)) : null; };
  for (let i = 0; i < 12; i++) { s.step(20, { moveZ: 1 }); o.push(poz()); if (i === 3 || i === 11) { for (let j = 0; j < 6 || !s.citySettled(); j++) await kl(); k.push(await s.capture()); } } return { o, k }; });
  console.log('DROGA', JSON.stringify(r.o)); r.k.forEach((d, i) => { if (typeof d === 'string') writeFileSync(`${out}/drzwi-${i}.png`, Buffer.from(d.split(',').pop(), 'base64')); }); } finally { await g.stop(); }
