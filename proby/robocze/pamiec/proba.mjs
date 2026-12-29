// node proba.mjs <dist> <katalog> "<look>": utrata kontekstu, wczytanie w innej dzielnicy, nowa gra po końcu. Kadry PNG do porównania.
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
await page.goto(`http://127.0.0.1:${s.address().port}/?seed=3&quality=high&crowd=off&traffic=off&models=off&weather=clear${look ? `&look=${look}` : ''}`);
const klik = async (nazwy) => page.evaluate(async (nazwy) => { const koniec = performance.now() + 120000; for (const n of nazwy) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } if (performance.now() > koniec) throw new Error(`brak przycisku ${n}`); await new Promise((r) => setTimeout(r, 50)); } }, nazwy);
const gra = async () => { await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 400000 });
  await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); if (s.state().cameraMode !== 'tpp') s.step(1, { toggleCamera: true }); s.jump({ clock: { seconds: 20 * 3600 } }); s.step(1); }); };
const kadr = async (nazwa, oko, cel, seki) => { const url = await page.evaluate(async ({ oko, cel, seki }) => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); if (seki) { await s.tilesAt(seki.x, seki.z); s.teleport(seki.x, seki.z, 0); s.step(1); } s.view(oko, cel);
    const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled())) await kl(); return s.capture(); }, { oko, cel, seki });
  writeFileSync(join(out, `${nazwa}.png`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')); console.log('kadr', nazwa, JSON.stringify(await page.evaluate(() => { const q = window.__seki.state(); return [q.screen, q.district, q.player, q.tick]; }))); };
const K = { ulica: [{ x: 340.2, y: 1.7, z: -92.9 }, { x: 420, y: 6, z: -95.4 }, { x: 326, z: -92 }], rynek: [{ x: 531, y: 3, z: -53 }, { x: 560, y: 6, z: -80 }, { x: 520, z: -45 }] };
await klik(['New Game', 'Start']); await gra();
await kadr('1-ulica', ...K.ulica); await kadr('2-ulica-szum', ...K.ulica);
const utrata = await page.evaluate(async () => { const c = [...document.querySelectorAll('canvas')].find((c) => c.getContext('webgl2')), gl = c.getContext('webgl2'), e = gl.getExtension('WEBGL_lose_context'); const z = []; for (const n of ['webglcontextlost', 'webglcontextrestored']) c.addEventListener(n, () => z.push(n)); e.loseContext(); await new Promise((r) => setTimeout(r, 1500)); e.restoreContext(); await new Promise((r) => setTimeout(r, 4000)); return [z, gl.isContextLost(), gl.getError()]; });
console.log('utrata', JSON.stringify(utrata));
await kadr('3-ulica-po-utracie', ...K.ulica);
await kadr('4-rynek', ...K.rynek);
// Zapis na Rynku, powrót na ulicę, wczytanie zapisu.
await page.evaluate(async () => { const s = window.__seki; s.view(null); const ok = await s.session.saves.saveAsync('slot1'); console.log('zapis', ok); });
await kadr('5-ulica', ...K.ulica);
console.log('wczytanie', await page.evaluate(async () => { const s = window.__seki; s.setPaused(false); return s.session.saves.loadAsync('slot1'); })); await gra();
await kadr('6-rynek-po-wczytaniu', K.rynek[0], K.rynek[1]);
// Koniec gry i nowa gra.
await page.evaluate(() => { const s = window.__seki; s.setPaused(false); s.session.quitToTitle ? s.session.quitToTitle() : s.session.flow.quitToTitle(); });
await page.waitForFunction(() => window.__seki.state().screen === 'title'); await klik(['New Game', 'Start']).catch((e) => console.log(e.message)); await gra();
await kadr('7-ulica-nowa-gra', ...K.ulica);
await b.close(); s.close();
