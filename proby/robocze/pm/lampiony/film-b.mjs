// film.mjs <dist> <out> <marsz|obrot>: 18 klatek 640x360, 1/12 s każda
import { gra } from '../lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const [D, O, co] = process.argv.slice(2); mkdirSync(O, { recursive: true });
const g = await gra(D, 'weather=rain&look=full,elewacje&crowd=off&traffic=off', { godzina: 22, w: 640, h: 360 });
try {
  await g.page.evaluate(() => { const s = window.__seki; globalThis.__kadr = { fov: 60 * Math.PI / 180, przes: 0 }; s.teleport(300, -84, 1.57); s.step(1); });
  const zd = async (i) => {
    const t = co === 'marsz' ? i * 0.12 : 0, a = (30 + (co === 'obrot' ? (i - 17) * 2.2 : 0)) * Math.PI / 180, p = 17 * Math.PI / 180;
    const oko = { x: 329.5 + t * 0.866, y: 2.6, z: -92.5 + t * 0.5 }, cel = { x: oko.x + 20 * Math.cos(p) * Math.cos(a), y: 2.6 - 20 * Math.sin(p), z: oko.z + 20 * Math.cos(p) * Math.sin(a) };
    const png = await g.page.evaluate(async ({ oko, cel }) => { const s = window.__seki; s.view(oko, cel); const o = s.frames(); while (!(s.frames() > o + 1 && s.citySettled() && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); }, { oko, cel });
    writeFileSync(`${O}/${co}-${String(i).padStart(2, '0')}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
  };
  for (let i = 18; i < 36; i++) await zd(i);
  console.log('jest');
} finally { await g.stop(); }
