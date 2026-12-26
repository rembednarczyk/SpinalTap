// Jedna gra, przełączniki dróg w trakcie (globalThis.__proba): ta sama klatka przed i po, wywołania i trójkąty na przebieg.
// node proba.mjs <dist> <out> <parametry> <godziny> <kadry> <warianty> [przejazd]
import { createServer } from 'node:http'; 
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { extname, join } from 'node:path';
const dist = process.env.DIST_PO, out = process.env.OUT;
const [par, godziny, kadry, warianty, tryb = '', rozmiar = '806x271'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const [W, H] = rozmiar.split('x').map(Number);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const RE = /getProjectionMatrix\((\w+)\)\{if\(this\._doNotComputeProjectionMatrix/; let wp = 0;
const srv = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } let d = readFileSync(f);
  if (p.endsWith('.js') && RE.test(d.toString())) { wp++; d = Buffer.from(d.toString().replace(RE, (m, a) => `getProjectionMatrix(${a}){if(this.name==="main-camera")globalThis.__cam=this;if(this._doNotComputeProjectionMatrix`)); }
  r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); r.end(d); });
await new Promise((k) => srv.listen(0, '127.0.0.1', k));
const { chromium } = await import(process.env.ZDJECIA_LIB);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
const t0 = Date.now(), lap = (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', s);
try {
  const page = await b.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => console.log('[błąd]', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('[konsola]', m.text().slice(0, 400)); });
  await page.addInitScript(() => { /* z adresu */
    // Zamrożony czas i losowanie w czasie porównań: szyldy, mgła, ziarno i drony stoją.
    const pn = performance.now.bind(performance), dn = Date.now, mr = Math.random, raf = window.requestAnimationFrame.bind(window); let f = null, fd = 0;
    globalThis.__mroz = (on) => { f = on ? pn() : null; fd = dn(); }; performance.now = () => f ?? pn(); Date.now = () => (f === null ? dn() : fd); Math.random = () => (f === null ? mr() : 0.5);
    window.requestAnimationFrame = (c) => raf((t) => c(f ?? t)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3&${par}`);
  await page.waitForFunction(() => globalThis.__cityCost && globalThis.__cam, null, { timeout: 300000 }); lap('pomiar gotowy');
  await page.evaluate(() => {
    const eng = __cam.getScene().getEngine(), gl = eng._gl, R = (globalThis.__R = { on: false, rows: [] }); let nb = new Map(), bound = null;
    const bf = gl.bindFramebuffer; gl.bindFramebuffer = function (t, f) { if (t !== gl.READ_FRAMEBUFFER) bound = f; return bf.call(this, t, f); };
    const cele = () => { if (!bound) return 0; if (!nb.has(bound)) { let n = 0; for (let i = 0; i < 4; i++) if (gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE) !== gl.NONE) n++; nb.set(bound, n); } return nb.get(bound); };
    for (const nm of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const d = gl[nm]; gl[nm] = function (...a) { if (R.on) { const el = nm.includes('Elements'), cnt = el ? a[1] : a[2], ins = nm.includes('Instanced') ? a[el ? 4 : 3] : 1, v = gl.getParameter(gl.VIEWPORT); R.rows.push([cele(), v[2], v[3], (a[0] === 4 ? cnt / 3 : cnt - 2) * ins]); } return d.apply(this, a); }; }
  });
  await page.waitForFunction(() => window.__seki.citySettled() && window.__seki.modelsLoading() === 0, null, { timeout: 300000 });
  for (const v of [[], ['still'], ['ink'], []]) { const c = await page.evaluate(async (v) => { __cityCost.parts.only(v); const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())), od = s.frames(); while (s.frames() < od + 4) await kl();
      const R = __R, sc = __cam.getScene(); R.rows = []; await new Promise((ok) => { sc.onBeforeRenderObservable.addOnce(() => { R.on = true; }); sc.onAfterRenderObservable.addOnce(() => { R.on = false; ok(); }); });
      const f = R.rows.filter((r) => r[0] >= 2); return { bufor: [f.length, Math.round(f.reduce((a, r) => a + r[3], 0))], wszystkie: R.rows.length, przebiegi: __cam._postProcesses.filter(Boolean).map((p) => p.name).join(), png: await s.capture() }; }, v);
    writeFileSync(join(out, `stan-${v[0] ?? 'baza'}.png`), Buffer.from(c.png.split(',')[1], 'base64')); delete c.png; lap(JSON.stringify(v) + JSON.stringify(c)); }
  lap(await page.evaluate(() => document.body.innerText.slice(0, 600)));
} finally { await b.close(); srv.close(); }
