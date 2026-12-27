import { serwer } from '../pm/lib.mjs';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer('/tmp/claude-0/s/999399459739/scratchpad/figury/dist-ramy');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 806, height: 271 } });
page.on('pageerror', (e) => console.log('błąd', e.message));
await page.goto(`${s.url}?seed=3&quality=high&crowd=off&weather=rain&audio=off`);
await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
const klatki = (n) => page.evaluate(async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(() => r())); }, n);

await page.evaluate(async () => { const s = window.__seki; s.jump({}); const [h, m] = s.state().clock.split(':').map(Number); s.wait((20 * 60 - (h * 60 + m) + 1440) % 1440); await s.tilesAt(531, -53); s.teleport(531, -53, Math.PI / 2); s.step(30); });
await page.waitForFunction(() => window.__seki.modelsLoading() === 0 && window.__seki.citySettled(), null, { timeout: 120000 }); await klatki(8);
for (const on of [1, 0, 1]) { await page.evaluate((on) => globalThis.__ramy(on), on); await klatki(5); console.log('rynek-modele, zapas', on, JSON.stringify(await page.evaluate(() => { const p = window.__seki.perf(); return [p.activeMeshes, p.activeTriangles, p.drawCalls, window.__seki.dressed()]; }))); }
await b.close(); s.stop();
