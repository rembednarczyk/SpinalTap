// Jedno otwarcie gry: spis wywołań każdego przebiegu i geometria narysowanych siatek w trzech miejscach.
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs'; import { extname, join } from 'node:path';
const [dist, out, par = 'quality=high&weather=rain&audio=off', only] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const RE = /getProjectionMatrix\((\w+)\)\{if\(this\._doNotComputeProjectionMatrix/;
let wp = 0;
const srv = createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname);
  if (q.method === 'POST') { const c = []; q.on('data', (d) => c.push(d)); q.on('end', () => { const f = join(out, u.searchParams.get('n')); writeFileSync(f, Buffer.concat(c)); r.writeHead(200); r.end(); }); return; }
  const f = join(dist, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  let d = readFileSync(f);
  if (p.endsWith('.js') && RE.test(d.toString())) { wp++; d = Buffer.from(d.toString().replace(RE, (m, a) => `getProjectionMatrix(${a}){if(this.name==="main-camera")globalThis.__cam=this;if(this._doNotComputeProjectionMatrix`)); }
  r.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); r.end(d);
});
await new Promise((k) => srv.listen(0, '127.0.0.1', k));
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
const t0 = Date.now(), lap = (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', s);
try {
  const page = await b.newPage({ viewport: { width: 806, height: 271 } });
  page.on('pageerror', (e) => console.log('[błąd]', e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3&${par}`);
  await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 }); lap('gra');
  await page.evaluate(() => {
    const s = window.__seki; s.setPaused(true); s.simClock(true); s.jump({}); const [h, m] = s.state().clock.split(':').map(Number); s.wait((1200 - (h * 60 + m) + 1440) % 1440); s.step(1);
  });
  await page.waitForFunction(() => globalThis.__cam); if (!wp) throw new Error('brak wpięcia kamery');
  await page.evaluate(() => {
    const cam = __cam, scene = cam.getScene(), eng = scene.getEngine(), gl = eng._gl;
    let proto = scene.meshes.find((m) => m._processRendering); while (!Object.prototype.hasOwnProperty.call(proto, '_processRendering')) proto = Object.getPrototypeOf(proto);
    const pr = proto._processRendering; let cur = null; const R = (globalThis.__R = { on: false, rows: [] });
    proto._processRendering = function (rm, sm, ...a) { cur = { m: this, sm }; try { return pr.call(this, rm, sm, ...a); } finally { cur = null; } };
    const ol = scene.getOutlineRenderer?.(); let outline = false; if (ol) { const o = ol.render; ol.render = function (...a) { outline = true; try { return o.apply(this, a); } finally { outline = false; } }; }
    let nb = new Map(), bound = null; const bf = gl.bindFramebuffer, db = gl.drawBuffers;
    gl.bindFramebuffer = function (t, f) { if (t !== gl.READ_FRAMEBUFFER) bound = f; return bf.call(this, t, f); };
    gl.drawBuffers = function (l) { if (bound) nb.set(bound, l.filter((x) => x !== gl.NONE).length); return db.call(this, l); };
    // Bufory założone przed wpięciem: liczbę celów czyta się z samego bufora.
    const cele = () => { if (!bound) return 0; if (!nb.has(bound)) { let n = 0; for (let i = 0; i < 4; i++) if (gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE) !== gl.NONE) n++; nb.set(bound, n); } return nb.get(bound); };
    for (const nm of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const d = gl[nm]; gl[nm] = function (...a) {
      if (R.on) { const el = nm.includes('Elements'), cnt = el ? a[1] : a[2], ins = nm.includes('Instanced') ? a[el ? 4 : 3] : 1, v = gl.getParameter(gl.VIEWPORT);
        R.rows.push({ cele: cele(), w: v[2], h: v[3], id: cur?.m.uniqueId ?? -1, name: cur?.m.name ?? null, mat: cur?.sm.getMaterial?.()?.name ?? null, tri: (a[0] === 4 ? cnt / 3 : cnt - 2) * ins, ins, start: cur?.sm.indexStart, outline }); }
      return d.apply(this, a); }; }
    globalThis.__post = (n, d) => fetch('/zrzut?n=' + encodeURIComponent(n), { method: 'POST', body: d });
  });
  const M = {
    rynek: { tp: [531, -53, Math.PI / 2], n: 30 }, krakowskie: { tp: [270, -81, Math.PI / 2], n: 72, walk: 1 },
    dach: { tp: [268, -81, Math.PI / 2], n: 1, view: [{ x: 282, y: 29, z: -82 }, { x: 440, y: 20, z: -92.5 }] },
  };
  let tpp = false;
  for (const [n, k] of Object.entries(M)) {
    if (only && !only.split(',').includes(n)) continue;
    await page.evaluate(async ({ k, tpp }) => { const s = window.__seki; await s.tilesAt(k.tp[0], k.tp[1]); s.teleport(...k.tp); if (!tpp) s.step(1, { toggleCamera: true }); s.step(k.n, k.walk ? { moveZ: 1 } : undefined); if (k.view) s.view(...k.view); }, { k, tpp }); tpp = true;
    const sum = await page.evaluate(async (n) => {
      const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
      const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl();
      const R = __R, cam = __cam, scene = cam.getScene(), gl = scene.getEngine()._gl;
      R.rows = []; await new Promise((ok) => { scene.onBeforeRenderObservable.addOnce(() => { R.on = true; }); scene.onAfterRenderObservable.addOnce(() => { R.on = false; ok(); }); });
      const act = scene.getActiveIndices() / 3, rows = R.rows, ids = new Set(rows.filter((r) => r.id >= 0).map((r) => r.id)), meta = {};
      const buf = (target, h, C, len) => { const a = new C(len); gl.bindVertexArray(null); const old = gl.getParameter(target === gl.ARRAY_BUFFER ? gl.ARRAY_BUFFER_BINDING : gl.ELEMENT_ARRAY_BUFFER_BINDING); gl.bindBuffer(target, h); gl.getBufferSubData(target, 0, a); gl.bindBuffer(target, old); return a; };
      for (const m of scene.meshes) if (ids.has(m.uniqueId)) {
        const bs = m.getBoundingInfo().boundingSphere, g = m.geometry, o = (meta[m.uniqueId] = { name: m.name, skinned: !!m.skeleton || !!m.useBones, thin: m.thinInstanceCount || 0, c: [bs.centerWorld.x, bs.centerWorld.y, bs.centerWorld.z], r: bs.radiusWorld, world: [...m.getWorldMatrix().m], attrs: Object.keys(g?.getVertexBuffers() ?? {}), vis: m.isVisible });
        const statyczna = /^(props|map|facade|sky|far|dress|chunk|parked|traffic|vehicle|drone|crowd|city|alchemia|interior)/.test(m.name) || g?.getTotalVertices() > 3000;
        if (!o.skinned && statyczna && g) {
          const vb = g.getVertexBuffer('position'); let p = m.getVerticesData('position'), src = 'kopia', ix = m.getIndices();
          if (!p && vb) { const bytes = gl.getParameter ? 0 : 0; src = 'karta'; const st = vb.byteStride / 4, nV = g.getTotalVertices(); const raw = buf(gl.ARRAY_BUFFER, vb.getBuffer().underlyingResource, Float32Array, st * (nV - 1) + 3 + vb.byteOffset / 4); p = new Float32Array(nV * 3); for (let i = 0; i < nV; i++) for (let c = 0; c < 3; c++) p[i * 3 + c] = raw[vb.byteOffset / 4 + i * st + c]; }
          if (/^(parked|vehicles|drones|crowd)$/.test(m.name)) { const st = vb.byteStride / 4, nV = g.getTotalVertices(), raw = buf(gl.ARRAY_BUFFER, vb.getBuffer().underlyingResource, Float32Array, st * (nV - 1) + 3 + vb.byteOffset / 4); let roz = 0; for (let i = 0; i < nV; i++) for (let c = 0; c < 3; c++) if (Math.abs(raw[vb.byteOffset / 4 + i * st + c] - p[i * 3 + c]) > 1e-3) { roz++; break; } o.roz = [roz, nV]; }
          if (p && ix) { o.geo = src; o.nI = ix.length; await __post(`${n}-${m.uniqueId}-p.bin`, Float32Array.from(p)); await __post(`${n}-${m.uniqueId}-i.bin`, Uint32Array.from(ix)); if (o.thin) await __post(`${n}-${m.uniqueId}-m.bin`, Float32Array.from(m._thinInstanceDataStorage?.matrixData ?? [])); } } }
      const planes = scene.frustumPlanes.map((p) => [p.normal.x, p.normal.y, p.normal.z, p.d]);
      return { n, act, rows, meta, planes, view: [...cam.getViewMatrix().m], proj: [...cam.getProjectionMatrix().m], eye: [cam.globalPosition.x, cam.globalPosition.y, cam.globalPosition.z], maxZ: cam.maxZ, fov: cam.fov, fog: scene.fogDensity, clock: s.state().clock, w: scene.getEngine().getRenderWidth(), h: scene.getEngine().getRenderHeight(), png: await s.capture() };
    }, n);
    writeFileSync(join(out, `${n}.png`), Buffer.from(sum.png.split(',')[1], 'base64')); delete sum.png;
    writeFileSync(join(out, `${n}.json`), JSON.stringify(sum)); lap(`${n}: ${sum.rows.length} wywołań, ${(sum.act / 1e6).toFixed(2)} mln wg Babylona, ${sum.w}x${sum.h}`);
  }
} finally { await b.close(); srv.close(); }
