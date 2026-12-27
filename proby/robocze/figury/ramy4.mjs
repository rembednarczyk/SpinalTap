import { serwer } from '../pm/lib.mjs';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer('/tmp/claude-0/s/999399459739/scratchpad/figury/dist-ramy');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 806, height: 271 } });
page.on('console', (m) => m.text().includes('[spis]') && console.log(m.text())); page.on('pageerror', (e) => console.log('błąd', e.message));
await page.goto(`${s.url}?seed=3&quality=high&crowd=off&weather=rain&audio=off`);
await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
const klatki = (n) => page.evaluate(async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(() => r())); }, n);

await page.evaluate(async () => { const s = window.__seki; s.jump({}); const [h, m] = s.state().clock.split(':').map(Number); s.wait((20 * 60 - (h * 60 + m) + 1440) % 1440); await s.tilesAt(531, -53); s.teleport(531, -53, Math.PI / 2); s.step(30); });
await page.waitForFunction(() => window.__seki.modelsLoading() === 0 && window.__seki.citySettled(), null, { timeout: 120000 }); await klatki(8);
const stan = () => page.evaluate(() => { const p = window.__seki.perf(); return [p.activeMeshes, p.activeTriangles, p.drawCalls]; });
const spis = () => page.evaluate(() => globalThis.__spis());
await page.evaluate(() => globalThis.__ramy(0)); await klatki(5); const bez = await spis(); console.log('bez', JSON.stringify(await stan()), 'siatek postaci', bez.length);
await page.evaluate(() => globalThis.__ramy(1)); await klatki(5);
const wiersze = [];
for (const z of [0.1, 0.2, 0.3, 0.45, 0.6]) wiersze.push([`ciało z ${z}`, [0, 0, z], [0, 0, 0]]);
for (const x of [0.05, 0.1, 0.2]) wiersze.push([`ciało x ${x}`, [x, 0, 0], [0, 0, 0]]);
for (const y of [0.05, 0.1, 0.2, 0.3]) wiersze.push([`ciało y ${y}`, [0, y, 0], [0, 0, 0]]);
for (const h of [0.02, 0.04, 0.06, 0.08, 0.1]) wiersze.push([`głowa ${h}`, [0, 0, 0], [h, h, h]]);
for (const [n, b, h] of wiersze) {
  await page.evaluate(([b, h]) => { globalThis.__zapas('body', ...b); globalThis.__zapas('head', ...h); }, [b, h]); await klatki(5);
  const s = await spis(); console.log(n, JSON.stringify(await stan()), 'więcej:', s.filter((x) => !bez.includes(x)).join(', '), 'mniej:', bez.filter((x) => !s.includes(x)).join(', '));
}
await b.close(); s.stop();
