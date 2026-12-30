import { gra } from './lib.mjs'; import { writeFileSync } from 'node:fs';
const [dist, out] = process.argv.slice(2);
const g = await gra(dist, 'weather=clear&crowd=off&traffic=off&look=full,elewacje', { godzina: 22 });
try { const r = await g.page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())), o = [], k = [];
  await s.tilesAt(321.4, -76); s.teleport(321.4, -76, 0); s.step(1); s.jump({}); while (s.state().screen !== 'playing') await kl();
  const shot = async () => { const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl(); k.push(await s.capture()); };
  const poz = () => { const p = s.state().player?.position ?? s.state().player; return [p.x, p.z].map((v) => +v.toFixed(2)); };
  s.view({ x: 323.2, y: 1.6, z: -75.2 }, { x: 321.3, y: 1.3, z: -72.5 }); await shot();
  for (let i = 0; i < 60 && k.length < 5; i++) { s.step(6, { moveZ: 1 }); o.push(poz()); const z = o.at(-1)[1]; const w = [-74.4, -73.9, -73.2, -71.6][k.length - 1]; if (z > w) await shot(); }
  return { o, k }; });
  console.log('DROGA', JSON.stringify(r.o)); r.k.forEach((d, i) => writeFileSync(`${out}/otw-${i}.png`, Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'))); } finally { await g.stop(); }
