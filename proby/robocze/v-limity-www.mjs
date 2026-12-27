// użycie: node v-limity-www.mjs <dist> <tryb: ok|wisi> ; bez skracania limitów
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
const [dist, tryb, wynik] = process.argv.slice(2);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s', ...a);
const req = new Map(); let last = Date.now();
const s = createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  const k = q.method + ' ' + p.replace(/-[\w-]{8}\.(js|css|wasm)$/, '-#.$1'); req.set(k, (req.get(k) ?? 0) + 1); last = Date.now();
  if (tryb === 'wisi' && p === '/models/manifest.json') { log('spis: prośba', req.get(k)); return; }
  if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); r.end(readFileSync(f));
});
await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
try {
  const page = await b.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => log('[błąd strony]', e.message));
  page.on('console', (m) => (m.type() === 'error' || /\[models\]|\[preview\]|\[city\]|\[vehicles\]/.test(m.text())) && log(m.text().slice(0, 200)));
  await page.goto(`http://127.0.0.1:${s.address().port}/?seed=3`);
  for (const n of ['New Game', 'Start']) await page.waitForFunction((n) => { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); g?.click(); return !!g; }, n, { timeout: 120000, polling: 50 });
  log('Start kliknięty');
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 280000 });
  log('gra pokazana, ubranych', await page.evaluate(() => window.__seki.dressed()));
  if (tryb === 'ok') {
    await page.waitForFunction(() => window.__seki.dressed() > 0 && window.__seki.modelsLoading() === 0, null, { timeout: 200000, polling: 500 });
    await page.keyboard.press('KeyI');
    await page.waitForFunction(() => window.__seki.preview()?.dressed, null, { timeout: 60000 });
    log('menu otwarte, podgląd', JSON.stringify(await page.evaluate(() => window.__seki.preview())));
    await page.waitForTimeout(5000);
    while (Date.now() - last < 15000 && Date.now() - t0 < 200000) await page.waitForTimeout(1000);
    log('ubranych', await page.evaluate(() => window.__seki.dressed()));
  }
  const out = [...req].map(([k, n]) => `${n} ${k}`).sort(); writeFileSync(wynik, out.join('\n') + '\n'); log('plików', out.length, 'próśb', [...req.values()].reduce((a, x) => a + x, 0));
} finally { await b.close(); s.close(); s.closeAllConnections(); }
