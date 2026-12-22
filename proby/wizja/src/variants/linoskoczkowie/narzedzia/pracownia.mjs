// Pracownia: jedna otwarta strona wariantu, wiele zrzutów i strojenie na żywo bez ponownej budowy.
// node pracownia.mjs [port] [high|phone] ; potem: curl :port/laduj ; curl --data 'kod js' :port/js ; curl ':port/zrzut?k=mega&w=640&h=360&plik=/…/x.png[&kam=x,y,z,cx,cy,cz,fov,przes][&t=3]'
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { zbuduj } from '../../../../build.mjs';
const [port = '4711', q = 'high'] = process.argv.slice(2), kat = mkdtempSync(join(tmpdir(), 'lin-')), pw = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
let br = null, str = null, log = [];
const sw = createServer((a, b) => { try { const p = new URL(a.url, 'http://x').pathname, f = readFileSync(join(kat, p === '/' ? 'index.html' : p.slice(1))); b.writeHead(200, { 'content-type': p === '/' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' }); b.end(f); } catch { b.writeHead(404); b.end(); } }); await new Promise((ok) => sw.listen(0, '127.0.0.1', ok));
const laduj = async (p) => { log = []; const s = Date.now(); await zbuduj({ warianty: ['linoskoczkowie'], out: kat, minify: false }); await br?.close(); br = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] }); str = await br.newPage({ viewport: { width: 64, height: 36 } }); str.setDefaultTimeout(9e5);
  str.on('console', (m) => { if (!/GPU stall|swiftshader/i.test(m.text())) log.push(`[${m.type()}] ${m.text()}`.slice(0, 1800)); }); str.on('pageerror', (e) => log.push('[błąd] ' + (e.stack ?? e.message)));
  await str.goto(`http://127.0.0.1:${sw.address().port}/?w=linoskoczkowie&k=mega&q=${q}&czysty=1&zrzut=1&miary=1${p ? '&' + p : ''}`); await str.waitForFunction(() => window.gotowe === true || window.blad, null, { polling: 300 }); return `${((Date.now() - s) / 1000).toFixed(1)} s ${await str.evaluate(() => window.blad ?? JSON.stringify(window.info))}\n${log.join('\n')}\n`; };
let kol = Promise.resolve();
createServer((a, b) => { const u = new URL(a.url, 'http://x'), P = Object.fromEntries(u.searchParams); let c = ''; a.on('data', (d) => { c += d; }); a.on('end', () => { kol = kol.then(async () => { try {
  let o = ''; if (u.pathname === '/laduj') o = await laduj(P.p); else if (u.pathname === '/js') o = JSON.stringify(await str.evaluate(c)) + '\n';
  else if (u.pathname === '/zrzut') { const s = Date.now(); log = []; const d = await str.evaluate((p) => window.lin.zrzut(p), P); writeFileSync(P.plik, Buffer.from(d.split(',')[1], 'base64')); o = `${P.plik} ${((Date.now() - s) / 1000).toFixed(1)} s ${JSON.stringify(await str.evaluate(() => window.lin.licznik))}\n${log.join('\n')}`; }
  else if (u.pathname === '/koniec') { await br?.close(); b.end('pa\n'); process.exit(0); } b.end(o); } catch (e) { b.end('BŁĄD ' + e.message + '\n' + log.join('\n') + '\n'); } }); }); }).listen(+port, '127.0.0.1'); console.log('pracownia', port);
