// Próba strony dist/ w Playwright. node strona-test.mjs <scenariusz> [--dist katalog]
// Serwer plików dokłada opakowanie jak przy publikacji (doctype, charset, viewport, marginesy).
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url)), a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf(n); return i < 0 ? d : a[i + 1]; };
const DIST = resolve(opt('--dist', join(ROOT, 'dist'))), LIMIT = 900000;
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const TYPY = { '.js': 'text/javascript; charset=utf-8', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8' };
const opakuj = (s) => `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style></head><body>${s}</body></html>`;
const serwer = createServer((rq, rs) => {
  const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname);
  try { const f = readFileSync(join(DIST, p === '/' ? 'index.html' : p.slice(1))); rs.writeHead(200, { 'content-type': p === '/' ? 'text/html; charset=utf-8' : TYPY[extname(p)] ?? 'application/octet-stream', 'content-security-policy': "default-src 'self' data: blob: 'unsafe-inline' 'unsafe-eval'" }); rs.end(p === '/' ? opakuj(f.toString('utf8')) : f); }
  catch { rs.writeHead(404); rs.end(); }
});
await new Promise((ok) => serwer.listen(0, '127.0.0.1', ok)); const U = `http://127.0.0.1:${serwer.address().port}/`;
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'];
let bledy = 0; mkdirSync(join(ROOT, 'shots'), { recursive: true });
const plik = (n) => join(ROOT, 'shots', `strona-${n}.png`);

export async function otworz(ust = {}, adres = '', args = GL) {
  const b = await chromium.launch({ args: [...args, '--js-flags=--expose-gc'] }), k = await b.newContext(ust), s = await k.newPage();
  s.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|software/i.test(m.text())) { bledy++; console.log(`  [${m.type()}] ${m.text()}`.slice(0, 600)); } });
  s.on('pageerror', (e) => { bledy++; console.log('  [błąd strony]', e.message); }); s.on('requestfailed', (r) => { bledy++; console.log('  [brak pliku]', r.url()); });
  s.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) { bledy++; console.log('  [http]', r.status(), r.url()); } });
  await s.goto(U + adres); return { b, s };
}
const zywa = (s, w) => s.waitForFunction((x) => { const q = window.stanStrony; return q && q.id === x && q.w === x && !q.buduje && document.getElementById('obraz').classList.contains('schowany'); }, w, { timeout: LIMIT, polling: 300 });
const uklad = (s) => s.evaluate(() => { const d = document, b = [...d.querySelectorAll('button')].filter((x) => x.offsetParent); return { okno: [innerWidth, innerHeight], przewijanie: d.documentElement.scrollWidth > innerWidth || d.documentElement.scrollHeight > innerHeight, pasek: d.getElementById('pasek').offsetHeight, zaMale: b.filter((x) => x.offsetHeight < 44 || x.offsetWidth < 44).map((x) => `${x.textContent || x.ariaLabel} ${x.offsetWidth}x${x.offsetHeight}`), wystaje: b.filter((x) => { const r = x.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight; }).map((x) => x.textContent), uciete: b.filter((x) => x.scrollWidth > x.offsetWidth).map((x) => x.textContent) }; });
const klik = (s, t) => s.getByRole('button', { name: t, exact: true }).click({ timeout: LIMIT });

const SC = {
  // sam układ, bez WebGL: gotowe obrazy i pasek w wielu rozmiarach
  async uklad() {
    for (const [w, h] of [[360, 640], [360, 800], [390, 844], [430, 932], [390, 664], [844, 390], [667, 375], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080]]) {
      const { b, s } = await otworz({ viewport: { width: w, height: h } }, '#plakat-mega', ['--disable-gpu', '--disable-3d-apis']); await s.waitForFunction(() => window.stanStrony?.bezSceny, null, { timeout: 60000 }); await s.waitForTimeout(500);
      console.log(`${w}x${h}`, JSON.stringify(await uklad(s))); await s.screenshot({ path: plik(`bezwebgl-${w}x${h}`) });
      if (w === 390 && h === 844) { await klik(s, 'Linoskoczkowie'); await klik(s, 'Zdobienia'); await s.waitForTimeout(900); console.log('  po zmianie:', await s.evaluate(() => [document.getElementById('obraz').src.split('/').pop(), location.hash, document.getElementById('obraz').className])); await s.screenshot({ path: plik('bezwebgl-zmiana') }); await klik(s, 'Ukryj pasek'); await s.waitForTimeout(300); await s.screenshot({ path: plik('bezwebgl-ukryty') }); }
      await b.close();
    }
  },
  // każda wizja i kadr, tam i z powrotem, pamięć
  async pelna(w = 1440, h = 900, q = 'high', tel = false) {
    const { b, s } = await otworz({ viewport: { width: w, height: h }, hasTouch: tel, isMobile: tel, deviceScaleFactor: 1 }, `?stala=1&q=${q}`); const ids = await s.evaluate(() => [...document.querySelectorAll('#wizje button')].map((x) => [x.dataset.id, x.textContent])), ks = await s.evaluate(() => [...document.querySelectorAll('#kadry button')].map((x) => [x.dataset.id, x.textContent]));
    await s.screenshot({ path: plik(`${w}x${h}-start`), timeout: LIMIT });
    const pamiec = async () => { const c = await s.context().newCDPSession(s); await c.send('HeapProfiler.collectGarbage'); const { usedSize } = await c.send('Runtime.getHeapUsage'); await c.detach(); return `${(usedSize / 1e6).toFixed(0)} MB sterty, płócien ${await s.evaluate(() => document.querySelectorAll('#scena canvas').length)}`; };
    for (const [i, [id, n]] of [...ids, ...ids.slice(0, 2)].entries()) {
      const t0 = Date.now(); if (i) await klik(s, n); await zywa(s, id); console.log(`${id}: scena po ${((Date.now() - t0) / 1000).toFixed(0)} s, ${await pamiec()}`);
      if (i >= ids.length) continue;
      for (const [k, kn] of ks) { await klik(s, kn); await s.waitForFunction((x) => window.stanStrony.k === x && !document.getElementById('obraz').classList.contains('schowany'), k, { timeout: 20000 }).catch(() => {}); await zywa(s, id); await s.waitForTimeout(400); await s.screenshot({ path: plik(`${w}x${h}-${id}-${k}`), timeout: LIMIT }); console.log(`  ${k} ok`); }
    }
    // obrót przeciąganiem, klawisze, ukrycie paska, szybkie przełączanie
    const kat = () => s.evaluate(() => { const v = window.stanStrony.akt.cam.quaternion; return [v.x, v.y, v.z, v.w].map((x) => +x.toFixed(3)); }), rysunek = (n) => s.screenshot({ path: plik(`${w}x${h}-${n}`), timeout: LIMIT }), k0 = await kat();
    if (tel) { const c = await s.context().newCDPSession(s); const p = (t, x, y) => c.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y }] }); await p('touchStart', 300, 300); for (let i = 1; i < 7; i++) await p('touchMove', 300 - i * 30, 300 + i * 6); await p('touchEnd'); } else { await s.mouse.move(900, 400); await s.mouse.down(); await s.mouse.move(600, 440, { steps: 6 }); await s.mouse.up(); }
    await s.waitForTimeout(6000); console.log('obrót', JSON.stringify([k0, await kat()])); await rysunek('obrot');
    await s.keyboard.press('ArrowRight'); await s.waitForTimeout(1500); await zywa(s, ids[1][0]); console.log('strzałka:', await s.evaluate(() => location.hash)); await s.keyboard.press('h'); await s.waitForTimeout(800); await rysunek('bez-paska'); await s.keyboard.press('h');
    await s.keyboard.press('3'); await s.keyboard.press('1'); await s.keyboard.press('2'); await s.keyboard.press('3'); await s.waitForTimeout(1500); await zywa(s, ids[2][0]); console.log('szybko 3, 1, 2, 3:', await s.evaluate(() => [location.hash, window.stanStrony.id, document.querySelectorAll('#scena canvas').length])); console.log(await pamiec());
    console.log(JSON.stringify(await uklad(s))); await b.close();
  },
  async badaj() {
    const { b, s } = await otworz({ viewport: { width: 960, height: 600 } }, '?stala=1&q=phone#plakat-mega'); await zywa(s, 'plakat'); await s.waitForTimeout(8000);
    console.log(JSON.stringify(await s.evaluate(() => { const R = (x) => { const r = x.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }, c = document.querySelector('#scena canvas'); return { c: R(c), wh: [c.width, c.height], sc: R(document.getElementById('scena')), dol: R(document.getElementById('dol')), st: [scrollY, document.body.scrollTop, document.getElementById('scena').scrollTop], tu: document.elementFromPoint(300, 10)?.tagName, op: getComputedStyle(document.getElementById('obraz')).opacity }; })));
    await s.screenshot({ path: plik('b1'), timeout: LIMIT }); await s.evaluate(() => { document.getElementById('dol').style.display = 'none'; }); await s.waitForTimeout(300); await s.screenshot({ path: plik('b2'), timeout: LIMIT }); await b.close();
  },
  // czwarta wizja: kadry, porównanie z obecną grą, układ przy czterech przyciskach
  async czwarta() {
    for (const [w, h] of [[360, 640], [390, 844], [844, 390], [1280, 720], [1440, 900]]) { const { b, s } = await otworz({ viewport: { width: w, height: h } }, '#pelna-moc-mega', ['--disable-gpu', '--disable-3d-apis']); await s.waitForFunction(() => window.stanStrony?.bezSceny); await s.waitForTimeout(500); console.log(JSON.stringify(await uklad(s))); await s.screenshot({ path: plik(`cztery-${w}x${h}`) }); await b.close(); }
    const { b, s } = await otworz({ viewport: { width: 960, height: 600 } }, '?stala=1#pelna-moc-mega'); await zywa(s, 'pelna-moc');
    for (const [k, n] of [['mega', 'Megabudowla'], ['zdobienia', 'Zdobienia'], ['prog', 'Próg kliniki'], ['dachy', 'Dachy']]) { await klik(s, n); await s.waitForTimeout(1500); await zywa(s, 'pelna-moc'); await s.waitForTimeout(400); await s.screenshot({ path: plik(`cztery-${k}`), timeout: LIMIT }); console.log(k, 'ok'); }
    await klik(s, 'Dziś w grze'); await s.waitForTimeout(1200); await s.screenshot({ path: plik('cztery-dzis'), timeout: LIMIT }); console.log(await s.evaluate(() => [document.getElementById('obraz').src.split('/').pop(), document.getElementById('obraz').className])); await klik(s, 'Dziś w grze'); await s.waitForTimeout(1500); await zywa(s, 'pelna-moc'); console.log('powrót ok'); await klik(s, 'Plakat'); await s.waitForTimeout(1500); await zywa(s, 'plakat'); console.log('plakat po pełnej mocy ok'); await b.close();
  },
  // bez wyłączników: dopasowanie jakości na wolnej maszynie, ograniczony ruch
  async wolno() {
    const { b, s } = await otworz({ viewport: { width: 640, height: 360 }, reducedMotion: 'reduce' }, '#plakat-mega'); await zywa(s, 'plakat'); const st = () => s.evaluate(() => { const q = window.stanStrony, p = q.akt?.cam.position; return [q.jakosc, q.skala, q.spi, q.id, p && [p.x, p.y, p.z].map((x) => +x.toFixed(4)).join()]; });
    for (let i = 0; i < 14; i++) { console.log(JSON.stringify(await st())); if ((await st())[2]) break; await s.waitForTimeout(12000); } await s.waitForTimeout(5000);
    await klik(s, 'Dachy'); await s.waitForTimeout(1500); await zywa(s, 'plakat'); await s.waitForTimeout(3000); await s.screenshot({ path: plik('wolno'), timeout: LIMIT }); console.log(JSON.stringify(await st()));
    await s.evaluate(() => window.stanStrony.akt.renderer.getContext().getExtension('WEBGL_lose_context').loseContext()); await s.waitForTimeout(1500); await s.screenshot({ path: plik('utrata'), timeout: LIMIT }); console.log(await s.evaluate(() => document.getElementById('stan').textContent)); await klik(s, 'Włącz scenę 3D'); await zywa(s, 'plakat'); console.log('po utracie znowu działa'); await b.close();
  },
  telefon() { return SC.pelna(390, 844, 'phone', true); },
};
const nazwa = a[0]; if (!SC[nazwa]) { console.log('scenariusze:', Object.keys(SC).join(', ')); process.exit(2); }
try { await SC[nazwa](); } catch (e) { bledy++; console.log('[próba przerwana]', e.message.slice(0, 800)); }
console.log(`${nazwa}: błędów i ostrzeżeń ${bledy}`); process.exit(bledy ? 1 : 0);
