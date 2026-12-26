// Klatka odniesienia (nieruchoma, bez deszczu i losowości) i scena bez deszczu; dwa razy to samo main = szum.
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path'; import { writeFileSync } from 'node:fs';
import { S, PO, PRZED } from './h.mjs'; const { serwer } = await import(S + '/lib.mjs');
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
for (const [n, d] of [['main', PRZED], ['main2', PRZED], ['galaz', PO]]) { const s = await serwer(d), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(s.url + '?reference=1'); await p.waitForFunction(() => window.__seki?.ready && window.__seki?.still, null, { timeout: 200000 }); await p.waitForTimeout(1000); writeFileSync(`out/r-${n}.png`, await p.locator('canvas').first().screenshot()); console.log(n); await p.close(); s.stop(); }
await b.close();
