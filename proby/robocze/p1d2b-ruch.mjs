// p1d2b-ruch.mjs <dist> <out> <start|bieg|jazda> [parametry]: gra bez ręcznego krokowania, kamera idzie sama; klatka = 1/60 s drogi
import { gra } from './pm/lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const [D, O, co, par = 'weather=rain&look=full&crowd=off&traffic=off'] = process.argv.slice(2); mkdirSync(O, { recursive: true });
const g = await gra(D, par, { godzina: 22, w: 640, h: 360 });
const zap = (n, png) => writeFileSync(`${O}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
const R = { start: { v: 0, n: 360, foto: [1, 10, 30, 60, 120, 180, 240, 360] }, bieg: { v: 6, n: 400, foto: [0, 40, 80, 120, 160, 200, 240, 280, 320, 360, 400] }, skok: { v: 0, n: 360, foto: [1, 10, 20, 30, 45, 60, 120, 360] }, jazda: { v: 20, n: 390, foto: [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390] } }[co];
try {
  await g.page.evaluate(({ co }) => { const s = window.__seki; globalThis.__kadr = { fov: 55 * Math.PI / 180, przes: 0.1 }; globalThis.__cam = (x) => s.view({ x, y: 1.7, z: -92 + (340 - x) * -0.03 }, { x: x + 80, y: 6, z: -94.5 }); if (co !== 'start') { s.teleport(co === 'skok' ? 240 : 300, -84, 1.57); s.step(1); globalThis.__cam(co === 'jazda' ? 300 : co === 'skok' ? 230 : 325); } else { s.teleport(326, -90, 1.57); globalThis.__cam(340); } }, { co });
  if (co !== 'start') await g.page.waitForFunction(() => window.__seki.citySettled() && window.__seki.modelsLoading() === 0, null, { timeout: 300000 });
  await g.page.evaluate(async () => { const s = window.__seki; s.simClock(false); s.setPaused(false); const o = s.frames(); while (s.frames() < o + 3) await new Promise((r) => requestAnimationFrame(() => r())); });
  if (co === 'skok') await g.page.evaluate(() => { window.__seki.teleport(326, -90, 1.57); globalThis.__cam(340); });
  const x0 = co === 'jazda' ? 300 : co === 'bieg' ? 325 : 340, zegar = Date.now(); let i = 0; const log = [];
  for (const f of R.foto) {
    const r = await g.page.evaluate(async ({ i, f, x0, v }) => { const s = window.__seki; const kl = () => new Promise((r) => requestAnimationFrame(() => r())); let nie = 0; for (; i < f; i++) { const o = s.frames(); globalThis.__cam(x0 + v * (i + 1) / 60); while (s.frames() <= o) await kl(); if (!s.citySettled()) nie++; } return { nie, png: s.capture() }; }, { i, f, x0, v: R.v });
    i = f; zap(String(f).padStart(3, '0'), await r.png); log.push(`${f}: x ${(x0 + R.v * f / 60).toFixed(1)}, klatek z niedopisanym miastem od poprzedniego zdjęcia ${r.nie}, ${((Date.now() - zegar) / 1000).toFixed(0)} s`);
  }
  writeFileSync(`${O}/log.txt`, log.join('\n')); console.log(log.join('\n'));
} finally { await g.stop(); }
