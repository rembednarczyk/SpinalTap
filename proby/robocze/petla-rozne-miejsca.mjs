// G-2180: błąd w różnych miejscach rysowania klatki; obraz po nim ma być taki jak przed nim.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const [dist, out] = process.argv.slice(2);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', (e) => { if (!e.message.startsWith('proba')) console.log('  [pageerror]', e.message); });
await page.addInitScript(() => {
  window.__draw = { n: 0, frame: 0, at: -1, hits: 0 };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf((t) => { const d = window.__draw; if (d.n > 0) d.frame = d.n; d.n = 0; f(t); });
  const p = WebGL2RenderingContext.prototype;
  for (const n of ['drawElements', 'drawElementsInstanced', 'drawArrays']) {
    const real = p[n];
    p[n] = function (...a) { const d = window.__draw; if (d.n++ === d.at) { d.at = -1; d.hits++; throw new Error('proba ' + (d.n - 1)); } return real.apply(this, a); };
  }
});
const klik = (n) => page.evaluate(async (n) => { for (let i = 0; i < 2400; i++) { const g = [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); return; } await new Promise((r) => setTimeout(r, 50)); } throw new Error('brak ' + n); }, n);
await page.goto(`${s.url}?seed=3&crowd=off&traffic=off&quality=medium&models=off&audio=off&weather=clear`);
await klik('New Game'); await klik('Start');
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000, polling: 500 });
await page.evaluate(() => { const k = window.__seki; k.teleport(160, -52, 1.5); k.step(3); k.setPaused(true); k.simClock?.(true); });
await page.waitForTimeout(12000);
const zdj = async () => page.evaluate(() => { const c = document.getElementById('game-canvas'), t = document.createElement('canvas'); t.width = 160; t.height = 90; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 160, 90); return [...x.getImageData(0, 0, 160, 90).data]; });
const rozn = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length;
const wzor = await zdj(); await page.waitForTimeout(3000);
console.log('szum bez błędu', rozn(wzor, await zdj()).toFixed(2), 'rysowań na klatkę', await page.evaluate(() => window.__draw.frame));
writeFileSync(`${out}-wzor.png`, await page.screenshot());
for (const k of [0, 0.03, 0.1, 0.2, 0.3, 0.45, 0.6, 0.75, 0.9, 0.97]) {
  const h = await page.evaluate((k) => { const d = window.__draw; d.at = Math.floor(d.frame * k); return d.hits; }, k);
  await page.waitForFunction((h) => window.__draw.hits > h, h, { timeout: 60000 }).catch(() => console.log('  bez trafienia', k));
  await page.waitForTimeout(3000);
  const r = rozn(wzor, await zdj());
  console.log(`błąd w ${k * 100}% klatki: różnica ${r.toFixed(2)}`);
  if (r > 3) writeFileSync(`${out}-${k * 100}.png`, await page.screenshot());
}
await b.close(); s.stop();
