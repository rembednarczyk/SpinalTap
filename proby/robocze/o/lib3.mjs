// Wspólne kadry gry z kamer wizji (docs/plany/karta-wizji.md) i kilka kadrów ulicy. Użycie: patrz zdj.mjs.
// Kamera wizji ma własny kąt i przesunięcie obiektywu, których `__seki.view` nie zna, dlatego serwer dokłada je do macierzy
// rzutu kamery „main-camera” w podanym pliku math.vector-*.js (plik na dysku zostaje bez zmian).
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const v = (x, y, z) => ({ x, y, z });
export const KADRY = {
  zdobienia: { oko: v(327.6, 0.9, -83.2), cel: v(320.3, 1.9, -72.6), fov: 65, przes: 0.27 },
  prog: { oko: v(321.5, 0.75, -73.3), cel: v(316.4, 1.7, -93.6), fov: 62, przes: 0.24 },
  dachy: { oko: v(282, 29, -82), cel: v(440, 20, -92.5), fov: 62, przes: 0.24 },
  mega: { oko: v(340.2, 0.7, -92.9), cel: v(420, 9.5, -95.4), fov: 55, przes: 0.2 },
};
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const SZUKAJ = 'getProjectionMatrix(t){if(this._doNotComputeProjectionMatrix';
const WSTAW = 'getProjectionMatrix(t){const g=this.name==="main-camera"?globalThis.__kadr:null;if(!g)return this.__rzut(t);this.fov=g.fov;const m=this.__rzut(t),a=m.m;a[9]=-2*g.przes;m.markAsUpdated&&m.__k!==m.updateFlag&&(m.markAsUpdated(),m.__k=m.updateFlag);return m}__rzut(t){if(this._doNotComputeProjectionMatrix';
export function serwer(dist) {
  let wpiete = false;
  const s = createServer((rq, rs) => {
    const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
    if (!existsSync(f) || !statSync(f).isFile()) { rs.writeHead(404); return rs.end(); }
    let d = readFileSync(f);
    if (p.endsWith('.js') && d.includes(SZUKAJ)) { d = Buffer.from(d.toString().replace(SZUKAJ, WSTAW)); wpiete = true; }
    if (p.endsWith('.js') && process.env.TEKST) d = Buffer.from(d.toString().replace('materials:this.scene.materials.length,', 'materials:(globalThis.__sc=this.scene).materials.length,'));
    rs.writeHead(200, { 'content-type': TYPY[extname(f)] ?? 'application/octet-stream' }); rs.end(d);
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, wpiete: () => wpiete, stop: () => s.close() })));
}
/** Gra w TPP, zamrożona, o podanej godzinie. `parametry` bez znaku zapytania, np. weather=rain&look=full,elewacje */
export async function gra(dist, parametry, { w = 1280, h = 720, godzina = 22 } = {}) {
  const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
  const s = await serwer(dist), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
  const page = await b.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => console.log('[błąd strony]', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('[konsola]', m.text().slice(0, 200)); });
  await page.route('**/models/manifest.json', (r) => {
    const m = JSON.parse(readFileSync(join(dist, 'models/manifest.json'), 'utf8')), d = (top, hair, bag) => ({ skin: '#ecc9ad', hair, top, bottom: '#23262d', topFrom: null, bottomFrom: null, accessories: [{ id: 'bag', color: bag }] });
    m.cast.mei = { url: 'civilian.vrm', scale: 0.97, variant: 203, dress: d('#5a5f68', '#2b211c', '#7a4a2a') };
    m.cast.kenta = { url: 'ganger.vrm', scale: 1.04, variant: 204, dress: d('#c9c2b0', '#2b211c', '#1a1c21') };
    m.cast.ren = { url: 'kaito.vrm', scale: 1.01, variant: 205, dress: d('#2e4a2e', '#4a3326', '#3b2f25') };
    r.fulfill({ contentType: 'application/json', body: JSON.stringify(m) });
  });
  const t0 = Date.now();
  await page.goto(`${s.url}?seed=3&${parametry}`);
  await page.evaluate(async () => {
    const koniec = performance.now() + 120000;
    for (const n of ['New Game', 'Start']) for (;;) {
      const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled);
      if (g) { g.click(); break; }
      if (performance.now() > koniec) throw new Error(`brak przycisku ${n}`);
      await new Promise((r) => setTimeout(r, 50));
    }
  });
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
  await page.evaluate(({ godzina }) => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); s.jump({ clock: { seconds: godzina * 3600 } }); s.step(1); }, { godzina });
  if (!s.wpiete()) throw new Error('kamera wizji nie jest wpięta: wzorzec getProjectionMatrix nie pasuje do tego wydania Babylona');
  console.log(`rozruch ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return { page, stop: async () => { await b.close(); s.stop(); } };
}
/** Jeden kadr: nazwa z KADRY albo { oko, cel, fov, przes, seki }. Zapisuje PNG. */
export async function kadr(page, k, plik) {
  const o = typeof k === 'string' ? KADRY[k] : k;
  const png = await page.evaluate(async ({ oko, cel, fov, przes = 0, seki }) => {
    const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    // Seki stoi 14 m za kamerą, poza kadrem.
    const d = Math.hypot(cel.x - oko.x, cel.z - oko.z) || 1, q = seki ?? { x: oko.x - (cel.x - oko.x) / d * 14, z: oko.z - (cel.z - oko.z) / d * 14, yaw: 0 };
    s.teleport(q.x, q.z, q.yaw ?? 0); s.step(1);
    globalThis.__kadr = fov ? { fov: fov * Math.PI / 180, przes } : null;
    s.view(oko, cel);
    const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    return s.capture();
  }, o);
  const { writeFileSync, mkdirSync } = await import('node:fs'), { dirname } = await import('node:path');
  mkdirSync(dirname(plik), { recursive: true }); writeFileSync(plik, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
}
