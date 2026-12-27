import { gra, kadr } from '../pm/lib.mjs';
import { readFileSync } from 'node:fs';
const S = '/tmp/claude-0/s/999399459739/scratchpad';
const g = await gra(`${S}/pm/wspolne/f2a2439/dist`, 'quality=high&weather=clear&crowd=off&traffic=off&models=off', { w: 1281, h: 553, godzina: 13 });
const K = { oko: { x: 294.5, y: 2.7, z: -82.3 }, cel: { x: 297.6, y: 0.4, z: -72.8 }, seki: { x: 295, z: -79 } };
const cap = () => g.page.evaluate(() => window.__seki.capture());
const klat = (n) => g.page.evaluate(async (n) => { const s = window.__seki, f = s.frames(), t = performance.now(); while (s.frames() < f + n && performance.now() - t < 90000) await new Promise((r) => setTimeout(r, 30)); return s.frames() - f; }, n);
const por = (a, b) => g.page.evaluate(async ([a, b]) => { const d = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); }; const A = await d(a), B = await d(b); let n = 0, m = 0; for (let i = 0; i < A.data.length; i++) { const q = Math.abs(A.data[i] - B.data[i]); if (q > 8) n++; m = Math.max(m, q); } return { rozmiar: [A.width, A.height, B.width, B.height], kanalyPonad8: n, max: m }; }, [a, b]);
try {
  await kadr(g.page, K, `${S}/v-tusz/konm-1.png`);
  await klat(2); const a = await cap(); await klat(2); const a2 = await cap(); console.log('szum', JSON.stringify(await por(a, a2)));
  await g.page.setViewportSize({ width: 700, height: 401 }); await g.page.waitForTimeout(1500); await klat(2);
  await g.page.setViewportSize({ width: 1281, height: 553 }); await g.page.waitForTimeout(1500); await klat(2); console.log('rozmiar tam i z powrotem', JSON.stringify(await por(a, await cap())));
  const ok = await g.page.evaluate(async () => { const c = [...document.querySelectorAll('canvas')].map((c) => c.getContext('webgl2')).find(Boolean); const e = c.getExtension('WEBGL_lose_context'); e.loseContext(); await new Promise((r) => setTimeout(r, 1500)); e.restoreContext(); return true; });
  await g.page.waitForTimeout(15000); console.log('klatek po utracie', await klat(3)); const po = await cap(); console.log('utrata kontekstu', ok, JSON.stringify(await por(a, po)));
  (await import('node:fs')).writeFileSync(`${S}/v-tusz/konm-2.png`, Buffer.from(po.split(',')[1], 'base64'));
} finally { await g.stop(); }
