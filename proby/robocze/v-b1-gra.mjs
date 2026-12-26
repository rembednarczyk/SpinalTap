// node v-b1-przegl.mjs <dist> <out> <tag> <parametry> <godz> <kadry>
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { extname, join } from 'node:path';
const [dist, out, tag, par, godz, kadry] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const RE = /getProjectionMatrix\((\w+)\)\{if\(this\._doNotComputeProjectionMatrix/;
const srv = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } let d = readFileSync(f);
  if (p.endsWith('.js')) { const s = d.toString(); if (RE.test(s)) d = Buffer.from(s.replace(RE, (m, a) => `getProjectionMatrix(${a}){if(this.name==="main-camera")globalThis.__cam=this;if(this._doNotComputeProjectionMatrix`)); }
  r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); r.end(d); });
await new Promise((k) => srv.listen(0, '127.0.0.1', k));
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
const t0 = Date.now(), lap = (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', tag, s);
try {
  const page = await b.newPage({ viewport: { width: 806, height: 271 } });
  page.on('pageerror', (e) => console.log('[błąd]', e.message));
  await page.addInitScript(() => { const pn = performance.now.bind(performance), dn = Date.now, mr = Math.random, raf = window.requestAnimationFrame.bind(window); let f = null, fd = 0;
    globalThis.__mroz = (on) => { f = on ? 500000 : null; fd = 1.7e12; }; performance.now = () => f ?? pn(); Date.now = () => (f === null ? dn() : fd); Math.random = () => (f === null ? mr() : 0.5); window.requestAnimationFrame = (c) => raf((t) => c(f ?? t)); });

  const wspolne = async () => { await page.waitForFunction(() => globalThis.__cam, null, { timeout: 300000 }); await page.evaluate(() => { globalThis.__kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    const gl = __cam.getScene().getEngine()._gl, R = (globalThis.__R = { on: false, by: {} }); let cel = 'ekran'; const nazwy = new Map(); let nr = 0;
    const bf = gl.bindFramebuffer; gl.bindFramebuffer = function (t, f) { if (t !== gl.READ_FRAMEBUFFER) { if (!f) cel = 'ekran'; else { if (!nazwy.has(f)) nazwy.set(f, 'fbo' + nr++); cel = nazwy.get(f); } } return bf.call(this, t, f); };
    for (const nm of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const d = gl[nm]; gl[nm] = function (...a) { if (R.on) { const el = nm.includes('Elements'), cnt = el ? a[1] : a[2], ins = nm.includes('Instanced') ? a[el ? 4 : 3] : 1, tr = (a[0] === 4 ? cnt / 3 : cnt - 2) * ins; const e = (R.by[cel] ??= [0, 0]); e[0]++; e[1] += tr; } return d.apply(this, a); }; }
    globalThis.__licz = () => new Promise((ok) => { const sc = __cam.getScene(); sc.onBeforeRenderObservable.addOnce(() => { R.by = {}; R.on = true; }); sc.onAfterRenderObservable.addOnce(() => { R.on = false; const v = Object.entries(R.by).filter((x) => x[1][1] > 1000); ok({ calls: Object.values(R.by).reduce((a, e) => a + e[0], 0), tris: Object.values(R.by).reduce((a, e) => a + e[1], 0), by: Object.fromEntries(v) }); }); });
    globalThis.__siatki = () => Object.fromEntries(__cam.getScene().meshes.filter((m) => /^(parked|vehicles)/.test(m.name)).map((m) => [m.name, [m.isEnabled(), m.subMeshes?.[0]?.indexCount / 3, m.getTotalIndices() / 3]])); }); };
  const zapisz = (n, png) => writeFileSync(join(out, n + '.png'), Buffer.from(png.split(',')[1], 'base64'));
  if (kadry === 'okna') {
    for (const ulica of ['', ',ulica']) {
      await page.goto(`http://127.0.0.1:${srv.address().port}/?${par}&koszt=panel${ulica}`); await page.waitForFunction(() => '__cityCost' in window, null, { timeout: 300000 }); await wspolne();
      const poz = await page.evaluate(async ({ u }) => { const s = __seki; s.setPaused(true); s.simClock(true); if (u) { await s.tilesAt(274, -81); s.teleport(274, -81, Math.PI / 2); s.step(60); } const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled())) await __kl(); __mroz(true); return s.state().player; }, { u: ulica }); lap('miejsce ' + JSON.stringify(poz));
      const odcisk = () => page.evaluate(() => { const sc = __cam.getScene(); let n = 0, wiele = 0, h = 0; for (const m of sc.meshes) if (/^props-/.test(m.name)) { n++; if ((m.subMeshes?.length ?? 0) > 1) wiele++; const ix = m.getIndices(); if (ix) for (let i = 0; i < ix.length; i += 97) h = (Math.imul(h, 31) + ix[i] + ix.length) | 0; } return { n, wiele, h }; });
      const przed = await odcisk();
      for (const v of [[], ['still'], [], ['tiles'], [], ['ink'], ['still'], ['ink'], [], ['furniture'], []]) {
        const o = await page.evaluate(async (v) => { __cityCost.parts.only(v); const od = __seki.frames(); while (__seki.frames() < od + 4) await __kl(); const l = await __licz(); return { l, png: __seki.capture() }; }, v);
        const n = v.join('+') || 'cala'; const i = (globalThis.licz = (globalThis.licz ?? 0) + 1); zapisz(`${tag}-okna${ulica ? '-ulica' : ''}-${String(i).padStart(2, '0')}-${n}`, o.png); lap(n + ' ' + JSON.stringify(o.l) + ' ' + JSON.stringify(await odcisk()));
      }
      lap('odcisk przed ' + JSON.stringify(przed)); await page.evaluate(() => __mroz(false));
    }
  } else {
    await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3&${par}`);
    await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
    await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
    await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1); }); await wspolne(); lap('gra');
    const krok = async (n, f, arg) => { const o = await page.evaluate(async ({ src, arg }) => { const r = await (0, eval)('(' + src + ')')(arg); const s = __seki; const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await __kl(); return { r: typeof r === 'object' ? r : r, m: __siatki(), png: s.capture() }; }, { src: f.toString(), arg }); zapisz(`${tag}-gra-${n}`, o.png); delete o.png; lap(n + ' ' + JSON.stringify(o)); };
    const V = [{ x: 322, y: 3, z: 38 }, { x: 311, y: -2, z: 50 }];
    await krok('1-przed', async ({ g, V }) => { const s = __seki; s.jump({ clock: { seconds: g * 3600 } }); await s.tilesAt(312, 44); s.teleport(312, 44, 0); s.step(3); s.view(...V); }, { g: +godz, V });
    await krok('2-skradzione', () => { const r = __seki.seatInNearestCar(); return [r, __seki.state().driving, __seki.state().player]; });
    await krok('3-odjazd', () => { __seki.step(150, { moveZ: 1 }); return __seki.state().player; });
    await krok('4-wrak-obok', () => { __seki.damageCar(0.9); return __seki.damageParked(1); });
    await krok('5-dalej', () => { __seki.step(200, { moveZ: 1 }); return __seki.state().player; });
    await krok('6-daleko', async () => { await __seki.tilesAt(0, -81); __seki.view({ x: 0, y: 3, z: -81 }, { x: 60, y: 2, z: -81 }); });
    await krok('7-powrot', ({ V }) => { __seki.view(...V); }, { V });
    await krok('8-po-wczytaniu', async ({ g, V }) => { const s = __seki; let blad = null; try { s.jump({ clock: { seconds: g * 3600 } }); } catch (e) { blad = String(e); } s.step(5); s.view(...V); return blad; }, { g: +godz, V });
  }
} finally { await b.close(); srv.close(); }
