import { serwer } from '../pm/lib.mjs';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer('/tmp/claude-0/s/999399459739/scratchpad/figury-r2/dist-ramy');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 806, height: 271 } });
page.on('pageerror', (e) => console.log('błąd', e.message));
await page.goto(`${s.url}?seed=3&quality=high&weather=rain&audio=off`);
await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
const klatki = (n) => page.evaluate(async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(() => r())); }, n);
for (const [nazwa, godzina, x, z] of [['Rynek, tłum', 17, 531, -53], ['Krakowskie, ulica', 17, 330, -81]]) {
  await page.evaluate(async ({ godzina, x, z }) => { const s = window.__seki; s.jump({ clock: { seconds: godzina * 3600 } }); await s.tilesAt(x, z); s.teleport(x, z, Math.PI / 2); s.step(60); }, { godzina, x, z });
  const suma = { przed: [0, 0, 0], po: [0, 0, 0] };
  for (let i = 0; i < 8; i++) {
    const yaw = (i * Math.PI) / 4;
    await page.evaluate(({ x, z, yaw }) => { const s = window.__seki; s.teleport(x, z, yaw); s.step(3); }, { x, z, yaw });
    await page.waitForFunction(() => window.__seki.modelsLoading() === 0 && window.__seki.citySettled(), null, { timeout: 120000 });
    await klatki(6);
    const w = {};
    for (const k of ['po', 'przed', 'po2']) {
      await page.evaluate((k) => { const E = { body: [.05, .1, .85], head: [.05, .08, .165], hair: [.25, .2, .35] }, W = { body: [.45, .45, 1.15], head: [.25, .2, .35], hair: [.25, .2, .35] }; for (const x of ['body', 'head', 'hair']) { __zapas(x, 'easy', ...(k === 'przed' ? [0, 0, 0] : E[x])); __zapas(x, 'wide', ...(k === 'przed' ? [0, 0, 0] : W[x])); } }, k); await klatki(4);
      w[k] = await page.evaluate(() => { const p = window.__seki.perf(); return [p.activeMeshes, p.activeTriangles, p.drawCalls]; });
    }
    const n = await page.evaluate(() => [window.__seki.dressed()]);
    console.log(nazwa, i, 'postaci', n.join('/'), 'przed', w.przed.join(' '), 'po', w.po.join(' '), 'po2', w.po2.join(' '));
    for (const k of ['przed', 'po']) w[k].forEach((v, j) => (suma[k][j] += v));
  }
  console.log('SUMA', nazwa, 'siatki, trójkąty, wywołania', suma.przed.map((v, j) => `${v} -> ${suma.po[j]} (${((suma.po[j] / v - 1) * 100).toFixed(2)} %)`).join('; '));
}
await b.close(); s.stop();
