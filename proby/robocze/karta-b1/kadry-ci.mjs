// Dwa buildy (przed, po) z tym samym zamrożonym zegarem i losowaniem: kadry, wywołania i trójkąty na przebieg, przejazd z podmianami indeksów.
// kadry-ci.mjs <parametry> <godziny> <kadry> <wersje, np. przed,po,przed2> [rozmiar] [przejazd: m:krok]
import { createServer } from 'node:http'; import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { extname, join } from 'node:path';
const [par, godziny, kadry, wersje, rozmiar = '806x271', przejazd = ''] = process.argv.slice(2), out = process.env.OUT; mkdirSync(out, { recursive: true });
const [W, H] = rozmiar.split('x').map(Number);
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const RE = /getProjectionMatrix\((\w+)\)\{if\(this\._doNotComputeProjectionMatrix/;
const serw = async (dist) => { const srv = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } let d = readFileSync(f);
  if (p.endsWith('.js') && RE.test(d.toString())) d = Buffer.from(d.toString().replace(RE, (m, a) => `getProjectionMatrix(${a}){if(this.name==="main-camera")globalThis.__cam=this;if(this._doNotComputeProjectionMatrix`));
  r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); r.end(d); }); await new Promise((k) => srv.listen(0, '127.0.0.1', k)); return srv; };
const { chromium } = await import(process.env.ZDJECIA_LIB);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
const t0 = Date.now(), lap = (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', s), wyn = {};
const M = { rynek: { tp: [531, -53, Math.PI / 2], n: 30 }, krakowskie: { tp: [270, -81, Math.PI / 2], n: 72, walk: 1 }, dach: { tp: [268, -81, Math.PI / 2], n: 1, view: [{ x: 282, y: 29, z: -82 }, { x: 440, y: 20, z: -92.5 }] },
  parking: { tp: [712, 240, Math.PI / 2], n: 10, view: [{ x: 706, y: 7, z: 236 }, { x: 740, y: 0, z: 245 }] }, telefon: { tp: [270, -81, Math.PI / 2], n: 60, walk: 1 } };
try { for (const wer of wersje.split(',')) {
  const srv = await serw(/^(przed|rozgrzewka)/.test(wer) ? process.env.DIST_PRZED : process.env.DIST_PO), page = await b.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', (e) => console.log('[błąd]', e.message));
  await page.addInitScript(() => { const pn = performance.now.bind(performance), dn = Date.now, mr = Math.random, raf = window.requestAnimationFrame.bind(window); let f = null, fd = 0; globalThis.__pn = pn;
    globalThis.__mroz = (on) => { f = on ? 5e6 : null; fd = 1.8e12; }; performance.now = () => f ?? pn(); Date.now = () => (f === null ? dn() : fd); Math.random = () => (f === null ? mr() : 0.5); window.requestAnimationFrame = (c) => raf((t) => c(f ?? t)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3&${par}`);
  await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 }); lap(`${wer}: gra`);
  await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1); }); await page.waitForFunction(() => globalThis.__cam);
  await page.evaluate(() => { const eng = __cam.getScene().getEngine(), gl = eng._gl, R = (globalThis.__R = { on: false, rows: [], pod: [] }); let nb = new Map(), bound = null;
    let proto = __cam.getScene().meshes.find((m) => m._processRendering); while (!Object.prototype.hasOwnProperty.call(proto, '_processRendering')) proto = Object.getPrototypeOf(proto); const pr = proto._processRendering; let cur = null; proto._processRendering = function (...a) { cur = this.name; try { return pr.apply(this, a); } finally { cur = null; } };
    const bf = gl.bindFramebuffer; gl.bindFramebuffer = function (t, f) { if (t !== gl.READ_FRAMEBUFFER) bound = f; return bf.call(this, t, f); };
    const cele = () => { if (!bound) return 0; if (!nb.has(bound)) { let n = 0; for (let i = 0; i < 4; i++) if (gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE) !== gl.NONE) n++; nb.set(bound, n); } return nb.get(bound); };
    for (const nm of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const d = gl[nm]; gl[nm] = function (...a) { if (R.on) { const el = nm.includes('Elements'), cnt = el ? a[1] : a[2], ins = nm.includes('Instanced') ? a[el ? 4 : 3] : 1, v = gl.getParameter(gl.VIEWPORT); R.rows.push([cele(), v[2], v[3], (a[0] === 4 ? cnt / 3 : cnt - 2) * ins, cur]); } return d.apply(this, a); }; }
    const bd = gl.bufferData; gl.bufferData = function (...a) { if (a[0] !== gl.ELEMENT_ARRAY_BUFFER) return bd.apply(this, a); const buf = gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING), t = __pn(), r = bd.apply(this, a); R.pod.push([a[1].byteLength ?? a[1], __pn() - t, buf]); return r; }; });
  let tpp = false;
  for (const g of godziny.split(',').map(Number)) for (const n of wer.startsWith('rozgrzewka') ? kadry.split(',').slice(0, 1) : kadry.split(',')) { const k = M[n], klucz = `${n}-${g}`;
    await page.evaluate(async ({ k, tpp, g }) => { const s = window.__seki; __mroz(false); if (g >= 0) s.jump({ clock: { seconds: g * 3600 } }); await s.tilesAt(k.tp[0], k.tp[1]); s.view(null); s.teleport(...k.tp); if (!tpp) s.step(1, { toggleCamera: true }); s.step(k.n, k.walk ? { moveZ: 1 } : undefined); if (k.view) s.view(...k.view);
      const kl = () => new Promise((r) => requestAnimationFrame(() => r())); let od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl(); __mroz(true); od = s.frames(); while (s.frames() < od + 6) await kl(); }, { k, tpp, g }); tpp = true;
    const o = await page.evaluate(async () => { const s = window.__seki, R = __R, sc = __cam.getScene(), e = sc.getEngine(); R.rows = []; await new Promise((ok) => { sc.onBeforeRenderObservable.addOnce(() => { R.on = true; }); sc.onAfterRenderObservable.addOnce(() => { R.on = false; ok(); }); });
      const c = { bufor: [0, 0], obraz: [0, 0], cien: [0, 0], reszta: [0, 0] }, auta = {}, w = e.getRenderWidth(), h = e.getRenderHeight(); for (const [cele, vw, vh, t, nazwa] of R.rows) { const q = c[cele >= 2 ? 'bufor' : vw === w && vh === h ? 'obraz' : vw === vh ? 'cien' : 'reszta']; q[0]++; q[1] += t; if (/^(parked|vehicles)/.test(nazwa)) { const z = (auta[nazwa] ??= [0, 0]); z[0]++; z[1] += t; } }
      return { c, auta, aktywne: sc.getActiveIndices() / 3, siatki: sc.getActiveMeshes().length, gl: e._gl.getError(), png: await s.capture() }; });
    writeFileSync(join(out, `${klucz}-${wer}.png`), Buffer.from(o.png.split(',')[1], 'base64')); delete o.png; wyn[`${klucz}-${wer}`] = o; const all = Object.values(o.c).reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]); lap(`${wer} ${klucz}: ${all[0]} wyw, ${(all[1] / 1e6).toFixed(3)} mln, ` + JSON.stringify(o.c) + ' auta ' + JSON.stringify(o.auta) + ` aktywne ${Math.round(o.aktywne)} siatki ${o.siatki} GL ${o.gl}`); }
  if (przejazd) { const [m, krok] = przejazd.split(':').map(Number); const r = await page.evaluate(async ({ m, krok }) => { __mroz(false); const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())), R = __R; await s.tilesAt(270, -81); s.teleport(270, -81, Math.PI / 2); const sc = __cam.getScene(), ts = []; let t = 0; sc.onBeforeRenderObservable.add(() => {});
      s.view({ x: 270, y: 3, z: -82 }, { x: 320, y: 3, z: -82 }); let od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled())) await kl(); R.pod = []; const ile = [];
      for (let d = 0; d <= m; d += krok) { od = s.frames(); s.view({ x: 270 + d, y: 3, z: -82 }, { x: 320 + d, y: 3, z: -82 }); while (s.frames() <= od) await kl(); const p = sc.meshes.find((x) => x.name === 'parked'); ile.push(p?.isEnabled() ? p.subMeshes[0].indexCount / 3 : 0); }
      const p = sc.meshes.find((x) => x.name === 'parked'), ib = p.geometry.getIndexBuffer().underlyingResource, moje = R.pod.filter((x) => x[2] === ib), w = (l) => ({ podmian: l.length, najdluzsza: Math.max(0, ...l.map((x) => x[1])), najwiecejKB: Math.max(0, ...l.map((x) => x[0])) / 1024, razemKB: l.reduce((a, x) => a + x[0], 0) / 1024 });
      return { auta: w(moje), inne: w(R.pod.filter((x) => x[2] !== ib)), trojkatow: [Math.min(...ile), Math.max(...ile)] }; }, { m, krok }); wyn[`przejazd-${wer}`] = r; lap(`${wer} przejazd ${JSON.stringify(r)}`); }
  await page.close(); srv.close(); }
  writeFileSync(join(out, 'liczby.json'), JSON.stringify(wyn));
} finally { await b.close(); process.exit(0); }
