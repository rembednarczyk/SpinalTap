// Start z odciętym spisem modeli i jego powrót. node pliki-spis.mjs <dist> <katalog>
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { serwer } from './pm/lib.mjs';
const [dist, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 800, height: 450 } });
const t0 = Date.now(), t = () => ((Date.now() - t0) / 1000).toFixed(1);
page.on('pageerror', (e) => console.log('[błąd strony]', e.message));
page.on('console', (m) => /\[models\]/.test(m.text()) && console.log(t(), m.text().slice(0, 160)));
let odciety = true; const pytania = [];
await page.route('**/models/manifest.json', (r) => { pytania.push(`${t()}${odciety ? ' zerwane' : ' ok'}`); return odciety ? r.abort('connectionreset') : r.continue(); });
await page.goto(`${s.url}?seed=3&quality=low`);
await page.evaluate(async () => {
  const koniec = performance.now() + 120000;
  for (const n of ['New Game', 'Start']) for (;;) {
    const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled);
    if (g) { g.click(); break; }
    if (performance.now() > koniec) throw new Error(`brak przycisku ${n}`);
    await new Promise((r) => setTimeout(r, 50));
  }
});
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 400000 });
console.log(t(), 'gra ruszyła');
await page.evaluate(() => window.__seki.setPaused(false));
const tpp = async () => page.evaluate(() => { const g = window.__seki; g.step?.(1, { toggleCamera: true }); });
await tpp();
await page.waitForTimeout(3000);
const kto = () => page.evaluate(() => { const g = window.__seki; return JSON.stringify({ podglad: g.preview().dressed, ubrani: g.dressed(), wczytuje: g.modelsLoading() }); });
console.log(t(), 'przed', await kto());
await page.screenshot({ path: `${out}/przed.png`, timeout: 120000 });
odciety = false; console.log(t(), 'sieć wróciła');
for (let i = 0; i < 60; i++) { await page.waitForTimeout(3000); const k = await kto(); if (i % 5 === 0) console.log(t(), k); if (/"podglad":true/.test(k)) break; }
await page.waitForTimeout(15000);
console.log(t(), 'po', await kto());
await page.screenshot({ path: `${out}/po.png`, timeout: 120000 });
console.log('pytania o spis:', pytania.join(', '));
await b.close(); s.stop();
