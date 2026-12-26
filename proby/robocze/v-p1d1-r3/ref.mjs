import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path'; import { writeFileSync } from 'node:fs';
import { S, PO, PRZED } from './h.mjs'; const { serwer } = await import(S + '/lib.mjs');
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const T = [['main', PRZED, ''], ['main2', PRZED, ''], ['galaz', PO, ''], ['main-low', PRZED, '&quality=low'], ['galaz-low', PO, '&quality=low'], ['galaz-farba', PO, '&look=farba']];
for (const [n, d, q] of T) { const s = await serwer(d), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(s.url + '?reference=1' + q); await p.waitForFunction(() => window.__seki?.ready && window.__seki?.still, null, { timeout: 200000 }); await p.waitForTimeout(1000); writeFileSync(`out/r-${n}.png`, await p.locator('canvas').first().screenshot()); console.log(n); await p.close(); s.stop(); }
await b.close();
