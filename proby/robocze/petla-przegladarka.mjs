// G-2180 w Chromium: jedna klatka z błędem (WebGL w środku rysowania, potem krok), Nowa gra, potem błąd w każdej klatce.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const [dist, out] = process.argv.slice(2);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } });
let bledy = 0;
page.on('pageerror', (e) => { bledy++; if (bledy < 8) console.log('  [pageerror]', e.message, '|', (e.stack ?? '').split('\n').length, 'linii śladu'); });
await page.addInitScript(() => {
  window.__fault = { gl: 0, step: 0, hits: 0 };
  const p = WebGL2RenderingContext.prototype;
  for (const n of ['drawElements', 'drawElementsInstanced', 'drawArrays']) {
    const real = p[n];
    p[n] = function (...a) { if (window.__fault.gl > 0) { window.__fault.gl--; window.__fault.hits++; throw new Error('proba gl'); } return real.apply(this, a); };
  }
  const pads = navigator.getGamepads.bind(navigator);
  window.__pad = null;
  Object.defineProperty(navigator, 'getGamepads', { value: () => { if (window.__fault.step > 0) { window.__fault.step--; window.__fault.hits++; throw new Error('proba krok'); } return window.__pad ? [window.__pad] : pads(); } });
});
const klik = (n) => page.evaluate(async (n) => { for (let i = 0; i < 2400; i++) { const g = [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); return; } await new Promise((r) => setTimeout(r, 50)); } throw new Error('brak ' + n); }, n);
const gra = async () => { await klik('New Game'); await klik('Start'); await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000, polling: 500 }); };
const stan = () => page.evaluate(() => ({ tick: window.__seki.state().tick, klatki: window.__seki.framesDrawn?.() ?? null, ekran: window.__seki.state().screen, trafienia: window.__fault.hits, toast: document.querySelector('.toasts')?.textContent ?? null, okno: document.querySelector('[data-testid="stopped-screen"]')?.innerText ?? null, fokus: document.activeElement?.textContent?.slice(0, 40) }));
const kam = () => page.evaluate(() => { const c = window.__seki.camera?.(); return JSON.stringify([c, window.__seki.state().player]).slice(0, 400); });
const spij = (ms) => page.waitForTimeout(ms);
await page.goto(`${s.url}?seed=3&crowd=off&traffic=off&quality=low&models=off&audio=off`);
console.log('klucze stanu', await page.waitForFunction(() => window.__seki, null, { timeout: 200000 }).then(() => page.evaluate(() => Object.keys(window.__seki).join(',') + ' | ' + Object.keys(window.__seki.state()).join(','))));
await gra(); await spij(3000);
console.log('gra', await stan(), await kam());
await page.screenshot({ path: `${out}-0-przed.png` });
await page.evaluate(() => { window.__fault.gl = 1; }); await spij(4000);
console.log('po błędzie rysowania', await stan(), await kam());
await page.screenshot({ path: `${out}-1-po-bledzie.png` });
await page.evaluate(() => { window.__fault.step = 1; }); await spij(4000);
console.log('po błędzie kroku', await stan());
await page.evaluate(() => { const s = window.__seki.session; (s?.quitToTitle ?? (() => {})).call(s); }); await spij(500);
console.log('tytuł', (await stan()).ekran);
// Błąd w środku ekranu ładowania.
await klik('New Game'); await klik('Start'); await page.evaluate(() => { window.__fault.gl = 1; });
await page.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 300000, polling: 500 }); await spij(2000);
console.log('Nowa gra po błędzie w ładowaniu', await stan());
const przed = bledy;
await page.evaluate(() => { window.__fault.gl = 1e9; });
const t0 = Date.now();
await page.waitForSelector('[data-testid="stopped-screen"]', { timeout: 120000 });
console.log(`okno po ${((Date.now() - t0) / 1000).toFixed(1)} s, błędów w konsoli ${bledy - przed}`);
const h1 = (await stan()).trafienia; await spij(3000); const kon = await stan();
console.log('zatrzymana', kon, 'prób po oknie', kon.trafienia - h1);
await page.screenshot({ path: `${out}-2-okno.png` });
const pad = (i) => page.evaluate(async (i) => { const mk = (p) => ({ mapping: 'standard', connected: true, index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, k) => ({ pressed: k === p, touched: k === p, value: k === p ? 1 : 0 })) }); window.__pad = mk(-1); await new Promise((r) => setTimeout(r, 200)); window.__pad = mk(i); await new Promise((r) => setTimeout(r, 200)); window.__pad = mk(-1); await new Promise((r) => setTimeout(r, 200)); }, i);
await pad(13); console.log('pad w dół, fokus:', (await stan()).fokus);
await page.evaluate(() => { window.__sprzed = true; });
await pad(0).catch(() => {});
await page.waitForFunction(() => !window.__sprzed && window.__seki, null, { timeout: 200000 }).then(() => console.log('pad A: strona przeładowana'), () => console.log('pad A: BRAK przeładowania'));
await b.close(); s.stop();
