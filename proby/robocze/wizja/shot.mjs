// Zrzut: nice -n 10 node shot.mjs <wariant> <kadr> <plik.png> [--w 960 --h 540] [--dpr 1] [--t 3] [--q high] [--p klucz=wartosc&...] [--limit 300] [--dist]
// Buduje tylko ten wariant do własnego katalogu tymczasowego, więc cudzy niedokończony plik nie psuje zrzutu.
// --p dokłada parametry adresu (np. własne przełączniki wariantu), --dist robi zdjęcie gotowego dist/.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zbuduj } from './build.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const a = process.argv.slice(2);
const opt = (n, d) => { const i = a.indexOf(n); return i < 0 ? d : a[i + 1]; };
const [wariant, kadr, plik] = a;
if (!wariant || !kadr || !plik) { console.error('użycie: node shot.mjs <wariant> <kadr> <plik.png> [--w 960 --h 540] [--dpr 1] [--t 3] [--q high] [--p a=b]'); process.exit(2); }
const w = +opt('--w', 960), h = +opt('--h', 540), dpr = +opt('--dpr', 1), t = opt('--t', '3'), q = opt('--q', 'high'), limit = +opt('--limit', 300) * 1000;

let playwright;
try { playwright = createRequire(import.meta.url)('playwright'); }
catch { playwright = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright'); }

const gotowy = a.includes('--dist');
const kat = gotowy ? join(ROOT, 'dist') : mkdtempSync(join(tmpdir(), 'wizja-'));
let kod = 0, przegladarka, serwer;
try {
  if (!gotowy) await zbuduj({ warianty: [wariant], out: kat, minify: false });
  const typy = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
  serwer = createServer((rq, rs) => {
    const p = new URL(rq.url, 'http://x').pathname;
    try { const f = readFileSync(join(kat, p === '/' ? 'index.html' : p.slice(1))); rs.writeHead(200, { 'content-type': typy[extname(p)] ?? (p === '/' ? typy['.html'] : 'application/octet-stream') }); rs.end(f); }
    catch { rs.writeHead(404); rs.end(); }
  });
  await new Promise((ok) => serwer.listen(0, '127.0.0.1', ok));
  przegladarka = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const str = await przegladarka.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  str.on('console', (m) => { if (m.type() !== 'debug' && !/GPU stall|swiftshader/i.test(m.text())) console.log(`[${m.type()}] ${m.text()}`.slice(0, 1500)); });
  str.on('pageerror', (e) => { console.log('[błąd strony]', e.stack ?? e.message); kod = 1; });
  const start = Date.now();
  await str.goto(`http://127.0.0.1:${serwer.address().port}/?w=${wariant}&k=${kadr}&t=${t}&q=${q}&czysty=1&zrzut=1${opt('--p') ? `&${opt('--p')}` : ''}`);
  await str.waitForFunction(() => window.gotowe === true || window.blad, null, { timeout: limit, polling: 200 });
  const blad = await str.evaluate(() => window.blad ?? null);
  if (blad) { console.log('[błąd wariantu]', blad); kod = 1; }
  mkdirSync(dirname(resolve(plik)), { recursive: true });
  await str.screenshot({ path: resolve(plik), timeout: limit });
  const info = await str.evaluate(() => window.info ?? null);
  console.log(`${resolve(plik)} ${((Date.now() - start) / 1000).toFixed(1)} s ${info ? JSON.stringify(info) : ''}`);
} catch (e) { console.log('[błąd zrzutu]', e.message); kod = 1; }
finally {
  await przegladarka?.close(); serwer?.close();
  if (!gotowy) rmSync(kat, { recursive: true, force: true });
}
process.exit(kod);
