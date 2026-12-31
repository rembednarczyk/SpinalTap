import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
import { serwer } from '../lib.mjs';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(process.argv[2]), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => console.log(((Date.now()-t)/1000).toFixed(0), m.type(), m.text().slice(0, 1500))); page.on('pageerror', (e) => console.log('BŁĄD', e.stack?.slice(0, 900)));
const t = Date.now(); await page.goto(`${s.url}?seed=3&${process.argv[3]}`);
await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
console.log('kliknięte', (Date.now()-t)/1000);
try { await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 100000 }); console.log('gra', (Date.now()-t)/1000); } catch { console.log('nie weszło', JSON.stringify(await page.evaluate(() => window.__seki?.state().screen))); }
await b.close(); s.stop(); process.exit(0);
