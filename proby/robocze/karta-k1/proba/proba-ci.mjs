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
  await page.addInitScript(() => { globalThis.__proba = new Set();
    // Zamrożony czas i losowanie w czasie porównań: szyldy, mgła, ziarno i drony stoją.
    const pn = performance.now.bind(performance), dn = Date.now, mr = Math.random, raf = window.requestAnimationFrame.bind(window); let f = null, fd = 0;
    globalThis.__mroz = (on) => { f = on ? pn() : null; fd = dn(); }; performance.now = () => f ?? pn(); Date.now = () => (f === null ? dn() : fd); Math.random = () => (f === null ? mr() : 0.5);
    window.requestAnimationFrame = (c) => raf((t) => c(f ?? t)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3&${par}`);
  await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 }); lap('gra');
  await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1); });
  await page.waitForFunction(() => globalThis.__cam); if (!wp) throw new Error('brak kamery');
  await page.evaluate(() => {
    const eng = __cam.getScene().getEngine(), gl = eng._gl, R = (globalThis.__R = { on: false, rows: [] }); let nb = new Map(), bound = null;
    const bf = gl.bindFramebuffer; gl.bindFramebuffer = function (t, f) { if (t !== gl.READ_FRAMEBUFFER) bound = f; return bf.call(this, t, f); };
    const cele = () => { if (!bound) return 0; if (!nb.has(bound)) { let n = 0; for (let i = 0; i < 4; i++) if (gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE) !== gl.NONE) n++; nb.set(bound, n); } return nb.get(bound); };
    for (const nm of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const d = gl[nm]; gl[nm] = function (...a) { if (R.on) { const el = nm.includes('Elements'), cnt = el ? a[1] : a[2], ins = nm.includes('Instanced') ? a[el ? 4 : 3] : 1, v = gl.getParameter(gl.VIEWPORT); R.rows.push([cele(), v[2], v[3], (a[0] === 4 ? cnt / 3 : cnt - 2) * ins]); } return d.apply(this, a); }; }
  });
  const M = { rynek: { tp: [531, -53, Math.PI / 2], n: 30 }, krakowskie: { tp: [270, -81, Math.PI / 2], n: 72, walk: 1 }, dach: { tp: [268, -81, Math.PI / 2], n: 1, view: [{ x: 282, y: 29, z: -82 }, { x: 440, y: 20, z: -92.5 }] } };
  let tpp = false; const wyn = {};
  for (const g of godziny.split(',').map(Number)) for (const n of kadry.split(',')) { const k = M[n];
    await page.evaluate(async ({ k, tpp, g }) => { const s = window.__seki; __mroz(false); __proba.clear(); s.jump({ clock: { seconds: g * 3600 } }); await s.tilesAt(k.tp[0], k.tp[1]); s.view(null); s.teleport(...k.tp); if (!tpp) s.step(1, { toggleCamera: true }); s.step(k.n, k.walk ? { moveZ: 1 } : undefined); if (k.view) s.view(...k.view);
      const kl = () => new Promise((r) => requestAnimationFrame(() => r())), od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl(); }, { k, tpp, g }); tpp = true; await page.evaluate(() => __mroz(true)); lap(`${n} ${g} gotowy`);
    const zdj = async (v, nazwa) => { const o = await page.evaluate(async (v) => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); __proba.clear(); for (const p of v.split('+')) if (!p.startsWith('dzis')) __proba.add(p);
        const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled())) await kl();
        const R = __R, sc = __cam.getScene(), e = sc.getEngine(); R.rows = []; await new Promise((ok) => { sc.onBeforeRenderObservable.addOnce(() => { R.on = true; }); sc.onAfterRenderObservable.addOnce(() => { R.on = false; ok(); }); });
        const c = { bufor: [0, 0], obraz: [0, 0], cien: [0, 0], reszta: [0, 0] }, w = e.getRenderWidth(), h = e.getRenderHeight();
        for (const [cele, vw, vh, t] of R.rows) { const q = c[cele >= 2 ? 'bufor' : vw === w && vh === h ? 'obraz' : vw === vh ? 'cien' : 'reszta']; q[0]++; q[1] += t; }
        return { c, gl: e._gl.getError(), png: await s.capture() }; }, v);
      writeFileSync(join(out, `${nazwa}.png`), Buffer.from(o.png.split(',')[1], 'base64')); delete o.png; return o; };
    if (tryb === '') for (const v of warianty.split(',')) { const o = await zdj(v, `${n}-${g}-${v}`); wyn[`${n}-${g}-${v}`] = o; const all = Object.values(o.c).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]); lap(`${n} ${g} ${v}: ${all[0]} wyw, ${(all[1] / 1e6).toFixed(2)} mln; ` + Object.entries(o.c).map(([a, x]) => `${a} ${x[0]}/${(x[1] / 1e3).toFixed(0)}`).join(' ') + (o.gl ? ` GL ${o.gl}` : '')); }
    else { const [ile, krok, kat] = tryb.split(':').map(Number); const cam = await page.evaluate(() => { const p = __cam.globalPosition, f = __cam.getForwardRay(1).direction; return [[p.x, p.y, p.z], [f.x, f.y, f.z]]; });
      for (let i = 0; i < ile; i++) { const a = i * kat * Math.PI / 180, [p, f] = cam, fx = f[0] * Math.cos(a) - f[2] * Math.sin(a), fz = f[0] * Math.sin(a) + f[2] * Math.cos(a), L = Math.hypot(f[0], f[2]); const oko = { x: p[0] + f[0] / L * krok * i, y: p[1], z: p[2] + f[2] / L * krok * i };
        await page.evaluate(([o, c]) => window.__seki.view(o, c), [oko, { x: oko.x + fx * 50, y: oko.y + f[1] * 50, z: oko.z + fz * 50 }]);
        for (const v of warianty.split(',')) await zdj(v, `${n}-${g}-r${String(i).padStart(2, '0')}-${v}`); lap(`${n} ${g} klatka ${i}`); } }
  }
  if (tryb === '') writeFileSync(join(out, 'liczby.json'), JSON.stringify(wyn));
} finally { await b.close(); srv.close(); }
