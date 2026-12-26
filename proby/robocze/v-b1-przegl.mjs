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
  await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3&${par}`);
  await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
  await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1); }); await page.waitForFunction(() => globalThis.__cam); lap('gra');
  await page.evaluate(() => { globalThis.__kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    const gl = __cam.getScene().getEngine()._gl, R = (globalThis.__R = { on: false, calls: 0, tris: 0 });
    for (const nm of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const d = gl[nm]; gl[nm] = function (...a) { if (R.on) { const el = nm.includes('Elements'), cnt = el ? a[1] : a[2], ins = nm.includes('Instanced') ? a[el ? 4 : 3] : 1; R.calls++; R.tris += (a[0] === 4 ? cnt / 3 : cnt - 2) * ins; } return d.apply(this, a); }; }
    globalThis.__licz = () => new Promise((ok) => { const sc = __cam.getScene(); sc.onBeforeRenderObservable.addOnce(() => { R.calls = R.tris = 0; R.on = true; }); sc.onAfterRenderObservable.addOnce(() => { R.on = false; ok({ calls: R.calls, tris: Math.round(R.tris) }); }); });
    globalThis.__siatki = () => Object.fromEntries(__cam.getScene().meshes.filter((m) => /^(parked|vehicles)/.test(m.name)).map((m) => [m.name, [m.isEnabled(), m.subMeshes?.[0]?.indexCount / 3, m.getTotalIndices() / 3]])); });
  const K = { krak: { tp: [274, -81, Math.PI / 2] }, dach: { tp: [268, -81, Math.PI / 2], v: [{ x: 282, y: 29, z: -82 }, { x: 440, y: 20, z: -92.5 }] },
    parking: { tp: [548, -200, 0], v: [{ x: 538, y: 2.5, z: -200 }, { x: 562, y: -2.6, z: -181 }] }, blisko: { tp: [299, 58, 0], v: [{ x: 300, y: -1.2, z: 60 }, { x: 294, y: -2.6, z: 68 }] } };
  for (const n of kadry.split(',')) { const k = K[n];
    for (const proba of [1, 2]) {
      const o = await page.evaluate(async ({ k, g }) => { const s = __seki; __mroz(false); s.jump({ clock: { seconds: g * 3600 } }); await s.tilesAt(k.tp[0], k.tp[1]); s.view(null); s.teleport(...k.tp); s.step(30); if (k.v) s.view(...k.v); const ok = async (n) => { const od = s.frames(); while (!(s.frames() > od + n && s.citySettled() && s.modelsLoading() === 0)) await __kl(); }; await ok(4); __mroz(true); await ok(3); const l = await __licz(); return { l, m: __siatki(), png: s.capture() }; }, { k, g: +godz });
      writeFileSync(join(out, `${tag}-${n}-${godz}-${proba}.png`), Buffer.from(o.png.split(',')[1], 'base64')); delete o.png; lap(`${n} ${proba} ${JSON.stringify(o)}`);
    } }
} finally { await b.close(); srv.close(); }
