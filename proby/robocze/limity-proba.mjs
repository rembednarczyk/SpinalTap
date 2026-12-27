// G-2138: gra przy spisie modeli, na który serwer nigdy nie odpowiada. Limit 180 s skrócony do 20 s tylko w karcie próby.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
const [dist, zawiesza = '1'] = process.argv.slice(2);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s', ...a);
let spis = 0; const prosby = new Map();
const s = createServer((rq, rs) => {
  const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  prosby.set(p, (prosby.get(p) ?? 0) + 1);
  if (p === '/models/manifest.json') {
    const n = ++spis; log(`spis: prośba ${n}`);
    if (n <= Number(zawiesza)) { rq.socket.on('close', () => log(`spis: połączenie ${n} zwolnione`)); return; }
  }
  if (!existsSync(f) || !statSync(f).isFile()) { rs.writeHead(404); return rs.end(); }
  rs.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); rs.end(readFileSync(f));
});
await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
try {
  const page = await b.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => log('[błąd strony]', e.message));
  page.on('console', (m) => /\[models\]|\[preview\]/.test(m.text()) && log(m.text().slice(0, 200)));
  await page.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms === 180000 ? 20000 : ms, ...a); });
  await page.goto(`http://127.0.0.1:${s.address().port}/?seed=3`);
  for (const n of ['New Game', 'Start']) await page.waitForFunction((n) => { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); g?.click(); return !!g; }, n, { timeout: 120000, polling: 50 });
  log('Start kliknięty');
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
  log('gra pokazana, ubranych modeli:', await page.evaluate(() => window.__seki.dressed()));
  await page.waitForFunction(() => window.__seki.dressed() > 0 && window.__seki.modelsLoading() === 0, null, { timeout: 300000, polling: 500 });
  log('ubranych modeli:', await page.evaluate(() => window.__seki.dressed()));
  log('prośby o modele:', JSON.stringify([...prosby].filter(([p]) => p.startsWith('/models/') || p.startsWith('/garments/'))));
} finally { await b.close(); s.close(); s.closeAllConnections(); }
