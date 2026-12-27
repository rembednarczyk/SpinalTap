// zapis, szybkie wczytanie w trakcie wypieku, menu w trakcie wypieku
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs'; import { extname, join } from 'node:path';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const [nazwa, dist] = process.argv.slice(2);
const srv = createServer((q, s) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p); if (!existsSync(f) || !statSync(f).isFile()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); s.end(readFileSync(f)); });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--js-flags=--expose-gc'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } }); page.on('crash', () => console.log('[AWARIA STRONY]', new Date().toISOString())); b.on('disconnected', () => console.log('[przegladarka zamknieta]')); page.on('pageerror', (e) => console.log('[blad strony]', e.message));
const cdp = await page.context().newCDPSession(page);
const klik = (n) => page.evaluate(async (n) => { for (let k = 0; k < 1500; k++) { const g = [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); return; } await new Promise((r) => setTimeout(r, 50)); } throw new Error('brak ' + n); }, n);
const gra = () => page.waitForFunction(() => window.__seki?.state().screen === 'playing' && window.__seki.modelsLoading() === 0 && window.__seki.citySettled(), null, { timeout: 120000, polling: 200 });
const stan = async (co, t) => { await page.waitForTimeout(3000); await cdp.send('HeapProfiler.collectGarbage'); const s = await page.evaluate(() => { const q = window.__seki.perf(); return { ekran: window.__seki.state().screen, gracz: window.__seki.state().player, rys: q.drawCalls, props: Object.entries(q.byName ?? {}).filter(([k]) => /^props/.test(k)), sterta: Math.round(performance.memory.usedJSHeapSize / 1048576) }; }); console.log(`${nazwa} | ${co} | ${t ?? ''} ms | ${JSON.stringify(s)}`); };
await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3`);
await klik('New Game'); await klik('Start'); await gra(); await stan('nowa gra');

const opis = () => page.evaluate(() => ({ t: Math.round(performance.now()), ekran: window.__seki.state().screen, klatki: window.__seki.frames?.(), fokus: document.activeElement?.tagName, lock: !!document.pointerLockElement, guziki: [...document.querySelectorAll('button')].map((x) => x.textContent?.trim()).slice(0, 8), testid: [...document.querySelectorAll('[data-testid]')].map((x) => x.dataset.testid).slice(0, 25) }));
for (let i = 0; i < 4; i++) {
  await page.evaluate(async (d) => { const s = window.__seki; await s.tilesAt(d[0], d[1]); s.teleport(d[0], d[1]); }, i % 2 ? [321, -65] : [531, -53]); await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  for (const w of [300, 2000, 5000]) { await page.waitForTimeout(w); console.log(nazwa, i, w, JSON.stringify(await opis())); }
  if ((await opis()).ekran !== 'playing') { await page.keyboard.press('Escape'); await page.waitForTimeout(2500); console.log(nazwa, i, 'po drugim Esc', (await opis()).ekran); }
}
await b.close(); srv.close();
