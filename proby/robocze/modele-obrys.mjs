// G-622: ile kosztuje obrys skóry (refreshBoundingInfo ze szkieletem) w prawdziwej grze. node modele-obrys.mjs <dist>
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
const dist = process.argv[2], S = process.argv[3];
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const Z = 'refreshBoundingInfo(e=!1,t=!1){if(this.hasBoundingInfo&&this.getBoundingInfo().isLocked)return this;let n;n=typeof e==`object`?e:{applySkeleton:e,applyMorph:t};let r=this.geometry?';
const N = 'refreshBoundingInfo(e=!1,t=!1){const a=performance.now();this.__rbi(e,t);const d=performance.now()-a;if(this.skeleton&&e===!0)(globalThis.__rbiLog??=[]).push([a,d,this.getTotalVertices(),this.name]);return this}__rbi(e=!1,t=!1){' + Z.slice(Z.indexOf('{') + 1);
let wpiete = 0;
const srv = createServer((rq, rs) => {
  const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile()) { rs.writeHead(404); return rs.end(); }
  let d = readFileSync(f);
  if (p.endsWith('.js') && d.includes(Z)) { d = Buffer.from(d.toString().replace(Z, N)); wpiete++; }
  rs.writeHead(200, { 'content-type': TYPY[extname(f)] ?? 'application/octet-stream' }); rs.end(d);
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', (e) => console.log('[błąd strony]', e.message));
await page.addInitScript(() => { globalThis.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) globalThis.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); });
await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3`);
const klik = (n) => page.evaluate(async (n) => { const k = performance.now() + 90000; for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); return performance.now(); } if (performance.now() > k) throw new Error('brak ' + n); await new Promise((r) => setTimeout(r, 50)); } }, n);
await klik('New Game'); const start = await klik('Start');
await page.waitForFunction(() => window.__seki?.state().screen === 'playing' && window.__seki.modelsLoading() === 0, null, { timeout: 180000 });
const gra = await page.evaluate(() => performance.now());
const zbierz = () => page.evaluate(() => ({ log: globalThis.__rbiLog ?? [], lt: globalThis.__lt }));
await page.waitForTimeout(3000);
const teleport = await page.evaluate(() => { const t = performance.now(); window.__seki.teleport(327.6, -83.2, 0); return t; });
await page.waitForTimeout(40000);
const { log, lt } = await zbierz();
const koniec = await page.evaluate(() => performance.now());
const suma = (l) => l.reduce((a, x) => a + x[1], 0), ms = (x) => x.toFixed(1);
const okres = (nazwa, od, d) => {
  const L = log.filter((x) => x[0] >= od && x[0] < d), T = lt.filter((x) => x[0] + x[1] >= od && x[0] < d);
  const pliki = L.filter((x) => !/-m-|vm-arms|preview/.test(x[3]) && !/^e\d+-/.test(x[3])), klony = L.filter((x) => !pliki.includes(x));
  const postac = new Map(); for (const x of klony) { const k = x[3].split('-m-')[0]; const p = postac.get(k) ?? [0, 0, 0]; p[0] += x[1]; p[1]++; p[2] += x[2]; postac.set(k, p); }
  const blok = T.map((t) => [t[1], suma(log.filter((x) => x[0] >= t[0] - 1 && x[0] < t[0] + t[1])), t[0]]);
  console.log(`\n== ${nazwa}: ${ms(d - od)} ms, obrys razem ${ms(suma(L))} ms (${L.length} siatek), pliki ${ms(suma(pliki))} ms (${pliki.length}), klony ${ms(suma(klony))} ms (${klony.length}), najdłuższa siatka ${ms(Math.max(0, ...L.map((x) => x[1])))} ms`);
  for (const [k, p] of postac) console.log(`  ${k}: ${ms(p[0])} ms, ${p[1]} siatek, ${p[2]} wierzchołków`);
  console.log('  najdłuższe zadania [ms, w tym obrys, start]:', JSON.stringify(blok.sort((x, y) => y[0] - x[0]).slice(0, 5).map((x) => x.map(Math.round))));
  console.log('  zadania z największym obrysem:', JSON.stringify(blok.sort((x, y) => y[1] - x[1]).slice(0, 5).map((x) => x.map(Math.round))));
};
console.log('wpięte', wpiete);
okres('tytuł', 0, start); okres('start gry (Neon Koi)', start, gra); okres('3 s gry', gra, teleport); okres('teleport na ulicę, nowe postacie', teleport, koniec);
writeFileSync(join(S, 'modele-obrys.json'), JSON.stringify({ log, lt, start, gra, teleport }));
await b.close(); srv.close();
