// node sonda.mjs <nazwa> <dist> <nowa|zapis|kit>; KURTKA=<ms>|zerwij|404
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs'; import { extname, join } from 'node:path';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const [nazwa, dist, tryb] = process.argv.slice(2); const K = process.env.KURTKA ?? '0';
let kitZly = tryb === 'kit', kurtka = tryb === 'zapis' ? '0' : K; const prosby = []; const t00 = Date.now();
const srv = createServer((q, s) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  const ok = () => { s.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); s.end(readFileSync(f)); };
  if (/jacket-techwear/.test(p)) { prosby.push(['kurtka', Date.now() - t00]); if (kurtka === 'zerwij') return q.socket.destroy(); if (kurtka === '404') { s.writeHead(404); return s.end(); } return void setTimeout(ok, +kurtka); }
  if (/city-kit\.glb/.test(p)) { prosby.push(['kit' + (kitZly ? ' zerwany' : ''), Date.now() - t00]); if (kitZly) return q.socket.destroy(); }
  if (!existsSync(f) || !statSync(f).isFile()) { s.writeHead(404); return s.end(); } ok();
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--js-flags=--expose-gc'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', (e) => console.log('[blad strony]', e.message)); page.on('crash', () => console.log('[AWARIA]'));
await page.addInitScript(() => { const G = globalThis; G.__bar = []; const f = () => { const el = document.querySelector('[data-testid="loading-screen"] [role="progressbar"]'); const s = el ? `${document.querySelector('[data-testid="loading-stage"]')?.textContent}` : window.__seki?.state().screen ?? '-'; if (G.__bar.at(-1)?.[1] !== s) G.__bar.push([Math.round(performance.now()), s]); requestAnimationFrame(f); }; requestAnimationFrame(f); });
const klik = (n) => page.evaluate(async (n) => { for (let k = 0; k < 1800; k++) { const g = [...document.querySelectorAll('button')].find((x) => (n === 'Quicksave' ? /^Quicksave/.test(x.textContent.trim()) : x.textContent?.trim() === n) && !x.disabled); if (g) { const t = performance.now(); g.click(); return t; } await new Promise((r) => setTimeout(r, 50)); } throw new Error('brak ' + n); }, n);
const gra = (od) => page.evaluate(async (od) => { for (;;) { const i = globalThis.__bar.findLastIndex((x) => x[1] === 'playing'); if (i > 0 && globalThis.__bar[i][0] > od && globalThis.__bar.slice(0, i).some((x) => x[0] > od && x[1] !== 'title')) return globalThis.__bar[i][0]; await new Promise((r) => setTimeout(r, 100)); } }, od);
const wynik = async (co, od, pok) => console.log(`${nazwa} | ${co} | K=${kurtka} | load ${execSync('cut -c1-14 /proc/loadavg').toString().trim()} | start ${Math.round(pok - od)} ms | ` + JSON.stringify(await page.evaluate(([od, pok]) => ({ etapy: globalThis.__bar.filter((x) => x[0] >= od - 20).map((x) => [Math.round(x[0] - od), x[1]]), kurtki_od_pokazania: (globalThis.__kurtka ?? []).filter((x) => x[0] > od).map((x) => [Math.round(x[0] - pok), x[1]]), kit: (globalThis.__kit ?? []).map((x) => [x[0], Math.round(x[1] - pok)]), tempo: (globalThis.__pace ?? []).filter((x) => x[0] > od - 50).map((x) => [x[0] - Math.round(od), x[1]]), budynki: Object.entries(window.__seki.perf().byName ?? {}).filter(([k]) => /^(props|kit|city|veh)/.test(k)).slice(0, 12), rys: window.__seki.perf().drawCalls }), [od, pok])) + ` | prosby ${JSON.stringify(prosby)}`);
const adres = `http://127.0.0.1:${srv.address().port}/?seed=3`;
await page.goto(adres); await klik('New Game'); let od = await klik('Start'); let pok = await gra(od);
await page.waitForTimeout(8000); await wynik(tryb === 'kit' ? 'nowa gra, kit zerwany' : 'nowa gra', od, pok);
if (tryb === 'kit') {
  kitZly = false; const ile = prosby.length;
  for (let i = 0; i < 100 && prosby.length === ile; i++) await page.waitForTimeout(1000);
  await page.waitForTimeout(3000); console.log(nazwa, 'ponowienie przyszlo', prosby.length > ile, 'kit przed ekranem', JSON.stringify(await page.evaluate(() => globalThis.__kit ?? [])));
  await page.keyboard.press('F5'); await page.waitForTimeout(5000); od = await page.evaluate(() => performance.now()); await page.keyboard.press('F9'); pok = await gra(od); await page.waitForTimeout(8000); await wynik('F9 po powrocie sieci', od, pok);
  await page.screenshot({ path: `kit-${nazwa}.png` });
}
if (tryb === 'zapis') {
  await page.evaluate(async () => { const s = window.__seki; await s.tilesAt(372, -48); s.teleport(372, -48); }); await page.waitForTimeout(4000); await page.keyboard.press('F5'); await page.waitForTimeout(5000);
  kurtka = K; prosby.length = 0; await page.goto(adres); await klik('Load Game'); await page.waitForTimeout(500); od = await klik('Quicksave'); pok = await gra(od); await page.waitForTimeout(15000); await wynik('zapis przy Hebi', od, pok);
}
await b.close(); srv.close(); process.exit(0);
