// node v.mjs <dist> <out> <parametry> <godz> [jazda]
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { extname, join } from 'node:path';
const [dist, out, par, godz, jazda] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const RE = /getProjectionMatrix\((\w+)\)\{if\(this\._doNotComputeProjectionMatrix/; const wp = {};
const pod = (s, a, b, n) => { if (!s.includes(a)) return s; wp[n] = 1; return s.replace(a, b); };
const srv = createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } let d = readFileSync(f);
  if (p.endsWith('.js')) { let s = d.toString(); if (RE.test(s)) { wp.cam = 1; s = s.replace(RE, (m, a) => `getProjectionMatrix(${a}){if(this.name==="main-camera")globalThis.__cam=this;if(this._doNotComputeProjectionMatrix`); }
    s = pod(s, 'pRt=(e,t,n,r,i)=>{let a=new Map;', 'pRt=(...A)=>{const T=__pn();try{return pRt0(...A)}finally{__T.push(["kafle",__pn()-T,A[0].getTotalIndices()])}},pRt0=(e,t,n,r,i)=>{let a=new Map;', 'kafle');
    s = pod(s, 'listShown(e){if(', 'listShown(e){const T=__pn(),L=this.listed;try{return this.listShown0(e)}finally{__T.push([this.listed!==L?"auta-zmiana":"auta-klucz",__pn()-T,e.getTotalIndices(),this.members.size])}}listShown0(e){if(', 'auta');
    s = pod(s, 'show(e){let t=lRt(),', 'show(e){const T=__pn();let c;try{return c=this.show0(e)}finally{if(c)__T.push(["show",__pn()-T,this.mesh.getTotalIndices()])}}show0(e){let t=lRt(),', 'show');
    d = Buffer.from(s); }
  r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); r.end(d); });
await new Promise((k) => srv.listen(0, '127.0.0.1', k));
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog', '--enable-precise-memory-info'] });
const t0 = Date.now(), lap = (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', s);
try {
  const page = await b.newPage({ viewport: { width: 806, height: 271 } });
  page.on('pageerror', (e) => console.log('[błąd]', e.message));
  await page.addInitScript(() => { globalThis.__proba = new Set(); globalThis.__T = [];
    const pn = (globalThis.__pn = performance.now.bind(performance)), dn = Date.now, mr = Math.random, raf = window.requestAnimationFrame.bind(window); let f = null, fd = 0;
    globalThis.__mroz = (on) => { f = on ? pn() : null; fd = dn(); }; performance.now = () => f ?? pn(); Date.now = () => (f === null ? dn() : fd); Math.random = () => (f === null ? mr() : 0.5);
    window.requestAnimationFrame = (c) => raf((t) => c(f ?? t)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3&${par}`);
  await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 }); lap('gra ' + JSON.stringify(wp));
  await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1); });
  await page.waitForFunction(() => globalThis.__cam);
  await page.evaluate(() => {
    const gl = __cam.getScene().getEngine()._gl, R = (globalThis.__R = { on: false, n: 0, t: 0, fbo: null }); let bound = null; const nb = new Map();
    const bf = gl.bindFramebuffer; gl.bindFramebuffer = function (t, f) { if (t !== gl.READ_FRAMEBUFFER) bound = f; return bf.call(this, t, f); };
    const cele = () => { if (!bound) return 0; if (!nb.has(bound)) { let n = 0; for (let i = 0; i < 4; i++) if (gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE) !== gl.NONE) n++; nb.set(bound, n); } return nb.get(bound); };
    R.all = [0, 0];
    for (const nm of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const d = gl[nm]; gl[nm] = function (...a) { if (R.on) { const el = nm.includes('Elements'), cnt = el ? a[1] : a[2], ins = nm.includes('Instanced') ? a[el ? 4 : 3] : 1, tr = (a[0] === 4 ? cnt / 3 : cnt - 2) * ins; R.all[0]++; R.all[1] += tr; if (cele() >= 2) { R.n++; R.t += tr; R.fbo = bound; } } return d.apply(this, a); }; }
    // Cały bufor geometrii bit w bit: głębokość i normalne.
    globalThis.__buf = () => { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, o = []; const old = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING); bf.call(gl, gl.READ_FRAMEBUFFER, R.fbo); const orb = gl.getParameter(gl.READ_BUFFER);
      for (let i = 0; i < 2; i++) { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); const ty = gl.getFramebufferAttachmentParameter(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE); const fl = ty === gl.FLOAT, a = fl ? new Float32Array(w * h * 4) : new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, fl ? gl.FLOAT : gl.UNSIGNED_BYTE, a); o.push(a); }
      const err = gl.getError(); gl.readBuffer(orb); bf.call(gl, gl.READ_FRAMEBUFFER, old); return { o, err, w, h }; };
  });
  const K = { rynek: { tp: [531, -53, Math.PI / 2], n: 30, tog: 1 }, dach: { tp: [268, -81, Math.PI / 2], n: 1, v: [{ x: 282, y: 29, z: -82 }, { x: 440, y: 20, z: -92.5 }] } };
  const kl = 'const kl = () => new Promise((r) => requestAnimationFrame(() => r()));';
  await page.evaluate(() => { globalThis.__kl = () => new Promise((r) => requestAnimationFrame(() => r())); });
  for (const [n, k] of Object.entries(K)) {
    await page.evaluate(async ({ k, g }) => { const s = __seki; __mroz(false); __proba.clear(); s.jump({ clock: { seconds: g * 3600 } }); await s.tilesAt(k.tp[0], k.tp[1]); s.view(null); s.teleport(...k.tp); if (k.tog) s.step(1, { toggleCamera: true }); s.step(k.n); if (k.v) s.view(...k.v); const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await __kl(); __mroz(true); globalThis.__ref = null; }, { k, g: +godz }); lap(n + ' gotowy');
    for (const v of ['dzis', 'dzis2', 'auta+kafle', 'auta', 'dzis3', 'kafle', 'auta+kafle+meble75']) {
      const o = await page.evaluate(async (v) => { const s = __seki; __proba.clear(); for (const p of v.split('+')) if (!p.startsWith('dzis')) __proba.add(p); const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled())) await __kl();
        const R = __R, sc = __cam.getScene(); let B; Object.assign(R, { n: 0, t: 0, all: [0, 0] }); await new Promise((ok) => { sc.onBeforeRenderObservable.addOnce(() => { R.on = true; }); sc.onAfterRenderObservable.addOnce(() => { R.on = false; B = __buf(); ok(); }); });
        let dz = 0, dn = 0, niebo = 0, dal = 0, meb = 0; if (!__ref) __ref = B; const [z, nn] = B.o, [z0, n0] = __ref.o, w = B.w;
        // które piksele stykają się z niebem albo z czymś za 100 m: tam rodzi się kreska konturu
        const kraw = { niebo: 0, daleko: 0, rozNiebo: 0, rozDal: 0 };
        for (let i = 0; i < w * B.h; i++) { const a = z0[i * 4], q = z[i * 4] !== a, m = nn[i * 4] !== n0[i * 4] || nn[i * 4 + 1] !== n0[i * 4 + 1] || nn[i * 4 + 2] !== n0[i * 4 + 2]; if (q) dz++; if (m) dn++; if (a === 0) niebo++; if (a > 100) dal++;
          if (a > 0 && i % w < w - 1 && i + w < w * B.h) { const r = z0[i * 4 + 4], u = z0[(i + w) * 4]; if (r === 0 || u === 0) { kraw.niebo++; if (q || m) kraw.rozNiebo++; } else if (a < 75 && (r > 100 || u > 100)) { kraw.daleko++; if (q || m) kraw.rozDal++; } } }
        return { bufor: [R.n, Math.round(R.t)], klatka: R.all.map(Math.round), err: B.err, dz, dn, niebo, dal, kraw, png: await s.capture() }; }, v);
      writeFileSync(join(out, `${n}-${godz}-${v}.png`), Buffer.from(o.png.split(',')[1], 'base64')); delete o.png; lap(`${n} ${v} ${JSON.stringify(o)}`); }
  }
  if (jazda) for (const v of ['dzis', 'auta+kafle', 'auta+kafle32']) {
    const o = await page.evaluate(async (v) => { const s = __seki; __mroz(false); __proba.clear(); for (const p of v.split('+')) if (p !== 'dzis') __proba.add(p); s.view({ x: 120, y: 1.8, z: -81 }, { x: 170, y: 3, z: -81 }); let od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled())) await __kl(); __T.length = 0; const m0 = performance.memory.usedJSHeapSize; const kl = [];
      for (let i = 1; i <= 70; i++) { const x = 120 + i * 3; s.step(6); s.view({ x, y: 1.8, z: -81 }, { x: x + 50, y: 3, z: -81 }); od = s.frames(); const p = __T.length; while (s.frames() < od + 1) await __kl(); const g = __T.slice(p); kl.push(g.filter((r) => r[0] !== 'kafle').reduce((a, r) => a + r[1], 0)); }
      const q = {}; for (const [n, t, c, m] of __T) { const e = (q[n] ??= { n: 0, ms: 0, maks: 0, idx: 0, lista: [] }); e.n++; e.ms += t; e.maks = Math.max(e.maks, t); e.idx = Math.max(e.idx, c); if (n !== 'auta-klucz') e.lista.push(+t.toFixed(1)); if (m) e.aut = Math.max(e.aut ?? 0, m); }
      kl.sort((a, b) => b - a); return { q, najgorszeKlatki: kl.slice(0, 8).map((x) => +x.toFixed(1)), heapMB: [m0, performance.memory.usedJSHeapSize].map((x) => Math.round(x / 1e6)) }; }, v); lap(`JAZDA ${v} ${JSON.stringify(o)}`); }
} finally { await b.close(); srv.close(); }
