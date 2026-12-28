import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const [dist, q, ile] = process.argv.slice(2);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', (e) => { if (!e.message.startsWith('proba')) console.log('  [pageerror]', e.message); });
await page.addInitScript(() => {
  window.__d = { n: 0, frame: 0, at: -1, hits: 0, co: '' };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => { const d = window.__d; if (d.n > 500) d.frame = d.n; d.n = 0; f(t); });
  const p = WebGL2RenderingContext.prototype;
  for (const n of Object.getOwnPropertyNames(p)) {
    if (!/^(draw|bind|uniform|buffer(Sub)?Data|useProgram|enable|disable|clear$|viewport|framebuffer|blend|depth|stencil|cull|colorMask|tex(Sub)?Image|vertexAttrib|activeTexture|invalidate|blit)/.test(n)) continue;
    const g = Object.getOwnPropertyDescriptor(p, n); if (typeof g.value !== 'function') continue;
    const real = g.value;
    p[n] = function (...a) { const d = window.__d; if (d.n++ === d.at) { d.at = -1; d.hits++; d.co = n; throw new Error('proba ' + n); } return real.apply(this, a); };
  }
});
const klik = (n) => page.evaluate(async (n) => { for (let i = 0; i < 2400; i++) { const g = [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); return; } await new Promise((r) => setTimeout(r, 50)); } throw new Error('brak ' + n); }, n);
await page.goto(`${s.url}?seed=5&crowd=off&traffic=off&quality=${q}&models=off&audio=off&weather=clear`);
await klik('New Game'); await klik('Start');
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000, polling: 500 });
await page.evaluate(() => { const k = window.__seki; k.teleport(200, -70, 0.7); k.step(3); k.setPaused(true); k.simClock?.(true); });
await page.waitForTimeout(12000);
const zdj = () => page.evaluate(() => { const c = document.getElementById('game-canvas'), t = document.createElement('canvas'); t.width = 160; t.height = 90; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 160, 90); return [...x.getImageData(0, 0, 160, 90).data]; });
const rozn = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length;
const w = await zdj(); await page.waitForTimeout(2500); console.log(q, 'szum', rozn(w, await zdj()).toFixed(2), 'wywołań GL na klatkę', await page.evaluate(() => window.__d.frame));

writeFileSync(`${process.argv[1].replace(/[^/]*$/, '')}v-petla-k-wzor.png`, await page.screenshot());
for (const k of [0.875,0.88,0.883,0.883,0.886,0.89,0.9,0.86,0.93,0.96,0.99]) {
  const h = await page.evaluate((k) => { const d = window.__d; d.at = Math.floor(d.frame * k); return d.hits; }, k);
  await page.waitForFunction((h) => window.__d.hits > h, h, { timeout: 20000 }).catch(() => 0);
  const o = []; for (const ms of [300, 1200, 4000]) { await page.waitForTimeout(ms); o.push(rozn(w, await zdj()).toFixed(2)); }
  console.log(k, await page.evaluate(() => window.__d.co), 'po 0,3 / 1,5 / 5,5 s:', o.join(' / '));
  if (+o[2] > 1.5) writeFileSync(`${process.argv[1].replace(/[^/]*$/, '')}v-petla-k-${k}.png`, await page.screenshot());
}
await b.close(); s.stop();
