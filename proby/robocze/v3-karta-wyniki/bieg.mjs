import { serwer } from '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm/lib.mjs';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path'; import { writeFileSync } from 'node:fs';
const O = '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v3-karta-wyniki/bieg/';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(process.argv[2]);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
console.log('przegladarka pid', b.process?.()?.pid ?? '?');
const page = await b.newPage({ viewport: { width: 480, height: 200 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.addInitScript(() => {
  const P = WebGL2RenderingContext.prototype, r = P.readPixels; const L = (globalThis.__odczyty = []);
  P.readPixels = function (...a) {
    const fb = this.getParameter(this.FRAMEBUFFER_BINDING); const t = performance.now(); r.apply(this, a); const ms = performance.now() - t;
    const p = document.querySelector('[data-testid="city-cost"] pre')?.innerText.split('\n')[1] ?? ''; L.push({ p, wh: [a[2], a[3]], domyslny: fb === null, blad: this.getError(), ms: Math.round(ms), px: a[6] ? [...a[6].slice(0, 4)] : null });
  };
});
const pliki = []; page.on('request', (r) => pliki.push(r.url().split('/').pop()));
await page.goto(`${s.url}?quality=high&models=off&crowd=off&traffic=off`); await page.waitForFunction(() => '__seki' in window, null, { timeout: 240000 }); await page.waitForTimeout(20000);
const gra = await page.evaluate(() => ({ koszt: '__cityCost' in window, panel: !!document.querySelector('[data-testid="city-cost"]'), odczyty: globalThis.__odczyty.length, gl: ['bufferData', 'createProgram', 'fenceSync'].map((k) => Object.hasOwn(document.querySelector('canvas').getContext('webgl2'), k)) }));
console.log('GRA BEZ PARAMETRU', JSON.stringify(gra), 'pliki prob:', pliki.filter((p) => /trial|cost/i.test(p)).join(',') || 'brak', 'bledy', errors.length); pliki.length = 0;
await page.goto(`${s.url}?quality=high&models=off&crowd=off&traffic=off&koszt=karta`);
await page.waitForFunction(() => '__cityCost' in window, null, { timeout: 240000 });
const stan = () => page.evaluate(() => { const c = document.querySelector('canvas'); const { parts } = window.__cityCost; const { stage } = parts.deps; const pre = document.querySelector('[data-testid="city-cost"] pre').innerText.split('\n');
  return { opis: pre[1], obraz: `${c.width}x${c.height}`, wLocie: stage.pacer.maxInFlight, poKlatce: stage.scene.onAfterRenderObservable.observers.length, undo: parts.undo.length, zapisy: Object.keys(localStorage).sort().join(','), dl: Object.values(localStorage).join('').length, gotowe: /Gotowe|Done/.test(pre[0]) }; });
const kroki = []; let ost = ''; const t0 = Date.now();
for (;;) { const x = await stan(); const k = (x.opis ?? '').replace(/, [\d.]+ s$/, '').replace(/left.*/, ''); if (k !== ost) { ost = k; kroki.push({ s: Math.round((Date.now() - t0) / 1000), ...x }); console.log(JSON.stringify(kroki.at(-1))); } if (x.gotowe) break; if (Date.now() - t0 > 840000) { console.log('LIMIT'); break; } await page.waitForTimeout(1500); }
console.log('pliki prob z parametrem:', pliki.filter((p) => /trial|cost/i.test(p)).join(',')); await page.waitForTimeout(3000);
const koniec = await stan(); const odczyty = await page.evaluate(() => globalThis.__odczyty);
const linia = await page.locator('[data-testid="city-cost"]').getAttribute('data-line');
writeFileSync(O + 'wynik.json', JSON.stringify({ kroki, koniec, odczyty, linia, errors }, null, 1)); console.log('KONIEC', JSON.stringify(koniec), errors.length); await b.close(); s.stop();
