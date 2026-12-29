// node piksel.mjs <dist> <katalog> "<look>" [par]: kadry przy zegarze strony stojącym od początku (zero czasu), do porównania co do piksela
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from 'node:fs'; import { extname, join } from 'node:path';
const [dist, out, look] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const s = createServer((rq, rs) => { const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile()) { rs.writeHead(404); return rs.end(); } rs.writeHead(200, { 'content-type': TYPY[extname(f)] ?? 'application/octet-stream' }); rs.end(readFileSync(f)); });
await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } });
page.on('crash', () => { console.log('padła strona'); process.exit(1); });
page.on('pageerror', (e) => console.log('[błąd strony]', e.message)); page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[konsola]', m.text().slice(0, 300)); });
await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype, g = P.getUniformLocation, u = P.uniform1f, zn = new WeakSet(); globalThis.__zegary = {};
 P.getUniformLocation = function (p, n) { const l = g.call(this, p, n); if (l && /time|clock/i.test(n)) { zn.add(l); globalThis.__zegary[n] = (globalThis.__zegary[n] ?? 0) + 1; } return l; };
 P.uniform1f = function (l, v) { return u.call(this, l, l && zn.has(l) ? 0 : v); }; });
await page.goto(`http://127.0.0.1:${s.address().port}/?seed=3&crowd=off&traffic=off&models=off&weather=clear${look ? `&look=${look}` : ''}${process.argv[5] ? `&${process.argv[5]}` : ''}`);
const klik = async (n) => { await page.waitForFunction((n) => { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) g.click(); return !!g; }, n, { timeout: 200000, polling: 100 }); };
await klik('New Game'); await klik('Start');
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 400000, polling: 200 });
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
const K = { ulica: [{ x: 340.2, y: 1.7, z: -92.9 }, { x: 420, y: 6, z: -95.4 }, { x: 326, z: -92 }], rynek: [{ x: 531, y: 3, z: -53 }, { x: 560, y: 6, z: -80 }, { x: 520, z: -45 }], parking: [{ x: 737, y: 16, z: 176 }, { x: 737, y: 0, z: 230 }, { x: 737, z: 165 }], dol: [{ x: 720, y: 4, z: 200 }, { x: 750, y: 0, z: 235 }, { x: 710, z: 190 }], dach: [{ x: 282, y: 29, z: -82 }, { x: 440, y: 20, z: -92.5 }, { x: 268, z: -81 }] };
for (const [g, lista] of [[22, ['dach', 'rynek', 'parking']]]) {
  await page.evaluate((g) => { const s = window.__seki; s.jump({ clock: { seconds: g * 3600 } }); s.step(1); }, g);
  for (const k of lista) { const [oko, cel, seki] = K[k];
    const url = await page.evaluate(async ({ oko, cel, seki }) => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); await s.tilesAt(seki.x, seki.z); s.teleport(seki.x, seki.z, 0); s.step(1); s.view(oko, cel);
      let n = 0; const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled())) { await kl(); if (++n > 6000) throw new Error('nie ustało'); } for (let i = 0; i < 40; i++) await kl(); return s.capture(); }, { oko, cel, seki });
    writeFileSync(join(out, `${k}-${g}.png`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')); console.log('kadr', k, g); } }
const st = await page.evaluate(() => JSON.stringify(window.__seki.state?.().vehicles ?? null)); console.log('koniec', st, await page.evaluate(() => JSON.stringify(globalThis.__zegary)));
await b.close(); s.close();
