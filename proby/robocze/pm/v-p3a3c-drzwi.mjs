import { gra } from './lib.mjs'; import { writeFileSync } from 'node:fs';
const [dist, out] = process.argv.slice(2);
const g = await gra(dist, 'weather=clear&crowd=off&traffic=off&look=full,elewacje', { godzina: 22 });
try { const r = await g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())), o = [], k = [];
  await s.tilesAt(321.4, -76);
  const shot = async () => { const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl(); return s.capture(); };
  const poz = () => { const p = s.state().player?.position ?? s.state().player; return [p.x, p.z].map((v) => +v.toFixed(2)); };
  for (const n of [0, 8, 14, 18, 24, 70]) { s.teleport(321.4, -76, 0); s.step(1); s.jump({}); while (s.state().screen !== 'playing') await kl();
    s.step(n, { moveZ: 1 }); s.view({ x: 324.1, y: 1.6, z: -75.4 }, { x: 321.6, y: 1.3, z: -72.4 }); o.push([n, poz(), s.state().screen]); k.push(await shot()); }
  return { o, k }; });
  console.log('DROGA', JSON.stringify(r.o)); r.k.forEach((d, i) => writeFileSync(`${out}/otw-${i}.png`, Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'))); } finally { await g.stop(); }
