// spacer.mjs <dist> <out> <parametry>: marsz deptakiem, 48 zdjęć co 0,5 m i dwie sąsiednie klatki (1/60 s) w trzech miejscach
import { gra } from '../lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const [D, O, par] = process.argv.slice(2); mkdirSync(O, { recursive: true });
const g = await gra(D, par, { godzina: 22, w: 640, h: 360 });
try {
  await g.page.evaluate(() => { const s = window.__seki; globalThis.__kadr = { fov: 58 * Math.PI / 180, przes: 0.1 }; s.teleport(300, -84, 1.57); s.step(1); globalThis.__cam = (x) => s.view({ x, y: 1.7, z: -88 - (x - 312) * 0.12 }, { x: x + 80, y: -2, z: -97 }); globalThis.__cam(312); });
  await g.page.waitForFunction(() => window.__seki.citySettled() && window.__seki.modelsLoading() === 0, null, { timeout: 300000 });
  const zd = async (x, n) => { const png = await g.page.evaluate(async (x) => { const s = window.__seki, o = s.frames(); globalThis.__cam(x); while (s.frames() <= o + 1) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); }, x); writeFileSync(`${O}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); };
  for (let i = 0; i < 48; i++) await zd(312 + i * 0.5, String(i).padStart(3, '0'));
  for (const x of [316, 324, 332]) { await zd(x, `s${x}a`); await zd(x + 0.1, `s${x}b`); }
} finally { await g.stop(); }
