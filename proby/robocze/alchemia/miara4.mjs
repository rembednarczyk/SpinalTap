// node miara.mjs <dist> <katalog wyniku> "<look albo pusty>" <tryb: gc|alok|zrzut> [marsz s gry]
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync, createWriteStream } from 'node:fs';
import { extname, join } from 'node:path';
const [dist, out, look, tryb, czas = '60'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const s = createServer((rq, rs) => {
  const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile()) { rs.writeHead(404); return rs.end(); }
  rs.writeHead(200, { 'content-type': TYPY[extname(f)] ?? 'application/octet-stream' }); rs.end(readFileSync(f));
});
await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog', '--enable-precise-memory-info'] });
const page = await b.newPage({ viewport: { width: 480, height: 270 } });
page.on('crash', () => { console.log('padła strona'); process.exit(1); });
page.on('pageerror', (e) => console.log('[błąd strony]', e.message));
// Karta nic nie rysuje (na maszynie bez karty program SwiftShader zjadałby cały czas): praca strony zostaje ta sama.
if (!process.env.RYSUJ) await page.addInitScript(() => { for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[n] = () => {}; });
const cdp = await page.context().newCDPSession(page);
if (tryb === 'zywe') {
  await page.addInitScript(() => { const rec = (globalThis.__buf = []), widziane = new WeakSet();
    globalThis.__zapisz = (r) => { const b = r.buffer ?? r; if (b.byteLength < 32768 || widziane.has(b)) return; widziane.add(b); const l = Error.stackTraceLimit; Error.stackTraceLimit = 14; rec.push([new WeakRef(b), b.byteLength, new Error().stack]); Error.stackTraceLimit = l; };
    for (const n of ['Float32Array', 'Uint32Array', 'Uint16Array', 'Uint8Array', 'Int16Array', 'Int8Array', 'Uint8ClampedArray', 'Float64Array', 'Int32Array']) { const T = globalThis[n], P = new Proxy(T, { construct(t, a, nt) { const r = Reflect.construct(t, a, nt === P ? t : nt); __zapisz(r); return r; } }); globalThis[n] = P;
      for (const m of ['slice', 'map', 'filter']) { const o = T.prototype[m]; if (Object.hasOwn(T.prototype, m)) continue; T.prototype[m] = function (...a) { const r = o.apply(this, a); __zapisz(r); return r; }; } }
    const ab = Response.prototype.arrayBuffer; Response.prototype.arrayBuffer = async function () { const r = await ab.call(this); __zapisz(r); return r; };
    const bl = Blob.prototype.arrayBuffer; Blob.prototype.arrayBuffer = async function () { const r = await bl.call(this); __zapisz(r); return r; };
  });
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 131072 });
}
const t0 = Date.now(), W = { look, tryb, dist };
const zapis = () => writeFileSync(join(out, 'wynik.json'), JSON.stringify(W, null, 1));
const sterta = async (nazwa) => {
  await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
  const h = await cdp.send('Runtime.getHeapUsage');
  W[nazwa] = Object.fromEntries(Object.entries(h).map(([k, v]) => [k, +(v / 1048576).toFixed(1)]));
  console.log(nazwa, JSON.stringify(W[nazwa]), ((Date.now() - t0) / 1000).toFixed(0) + ' s'); zapis();
};
const zrzut = async (plik) => {
  const w = createWriteStream(join(out, plik)); const f = ({ chunk }) => w.write(chunk);
  cdp.on('HeapProfiler.addHeapSnapshotChunk', f);
  await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  cdp.off('HeapProfiler.addHeapSnapshotChunk', f); await new Promise((ok) => w.end(ok)); console.log('zrzut', plik);
};
await page.goto(`http://127.0.0.1:${s.address().port}/?seed=3&quality=high&crowd=off&weather=rain${look ? `&look=${look}` : ''}`);
await page.evaluate(async () => {
  const koniec = performance.now() + 120000;
  for (const n of ['New Game', 'Start']) for (;;) {
    const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled);
    if (g) { g.click(); break; }
    if (performance.now() > koniec) throw new Error(`brak przycisku ${n}`);
    await new Promise((r) => setTimeout(r, 50));
  }
});
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 400000 });
const gotowe = () => page.evaluate(async () => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(r)); const k = performance.now() + 240000;
  const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) { if (performance.now() > k) throw new Error('nie ustało'); await kl(); }
});
const na = async (x, z, yaw) => {
  await page.evaluate(async ({ x, z, yaw }) => { const s = window.__seki; await s.tilesAt(x, z); s.teleport(x, z, yaw); s.step(1); }, { x, z, yaw });
  await gotowe();
};
await page.evaluate(() => { const s = window.__seki; s.step(1, { toggleCamera: true }); s.jump({ clock: { seconds: 20 * 3600 } }); s.step(1);
  // Licznik klatek przygotowanych i narysowanych, kroków gry.
  const ses = s.session, r = ses.render.bind(ses); window.__n = { klatki: 0, kroki: 0 }; ses.render = (a) => { window.__n.klatki++; return r(a); };
  const st = ses.step.bind(ses); window.__trasa = null;
  ses.step = (i) => { window.__n.kroki++; const t = window.__trasa, p = ses.sim.player();
    if (t && p) { const [x, z] = t.pkt[t.i]; if (Math.hypot(x - p.position.x, z - p.position.z) < 1.5) t.i = (t.i + 1) % t.pkt.length;
      let d = Math.atan2(x - p.position.x, z - p.position.z) - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      i = { ...i, moveZ: 1, sprint: true, lookYaw: d * 0.15 }; }
    const j = window.__jazda; if (j && p) { let d = j.v / 60; while (d > 0) { const [x, z] = j.pkt[j.i], h = Math.hypot(x - p.position.x, z - p.position.z); const q = Math.min(d, h); if (h > 1e-6) { const nx = p.position.x + (x - p.position.x) * q / h, nz = p.position.z + (z - p.position.z) * q / h; p.yaw = Math.atan2(x - p.position.x, z - p.position.z); p.position = { x: nx, y: ses.sim.streamer.ground.heightAt(nx, nz), z: nz }; } if (h <= d) j.i = (j.i + 1) % j.pkt.length; d -= q; if (q === 0 && h > d) break; } }
    return st(i); };
  // Powstawanie postaci: kto, kiedy, jak daleko od gracza; praca klatki z podziałem.
  const L = window.__post = [], S = ses.loop.deps.renderSync, R = S.port, C = R.characters, od = new Map(); let nr = 0;
  const mier = (o, n, f) => { const w = o[n].bind(o); o[n] = (...a) => { const t = performance.now(); try { return w(...a); } finally { performance.measure(f(...a), { start: t, end: performance.now() }); } }; };
  mier(C.models, 'attach', () => 'attach'); mier(C.models, 'dress', () => 'dress'); mier(C, 'setAppearance', () => 'wyglad');
  const sp = C.spawn.bind(C); C.spawn = (id, v, t) => { const a = performance.now(); sp(id, v, t); const b = performance.now(); const p = ses.sim.player()?.position, o = od.get(id);
    L.push({ id, kto: v.kind + ':' + (v.preset ?? ''), ms: +(b - a).toFixed(1), nr, czekal: o ? nr - o.nr : 0, dal: p ? +Math.hypot(t.position.x - p.x, t.position.z - p.z).toFixed(1) : null, t: a }); performance.measure('spawn', { start: a, end: b }); };
  const sy = S.sync.bind(S); S.sync = (w, ...r) => { nr++; for (const e of w.with('view')) { const k = e.view.kind; if ((k === 'npc' || k === 'enemy') && !od.has(e.id)) od.set(e.id, { nr }); } for (const id of [...od.keys()]) if (![...w.with('view')].some((e) => e.id === id)) od.delete(id); return sy(w, ...r); };
});
await page.evaluate(() => { const port = window.__seki.session.loop.deps.renderSync.port, A = port.alchemia, sc = port.stage.scene, L = (window.__alch = []);
  const u = A.update.bind(A); A.update = (...a) => { const t = performance.now(); u(...a); const ms = performance.now() - t; performance.measure('alchemia', { start: t, end: t + ms });
    const e = port.rig.camera.position, r = { t, ms: +ms.toFixed(1), x: +e.x.toFixed(1), z: +e.z.toFixed(1) };
    for (const n of ['alchemia', 'alchemia-tiers', 'alchemia-inside', 'alchemia-goods']) { const m = sc.getMeshByName(n); r[n] = m && m.getTotalIndices() > 0 ? (m.isEnabled(false) ? 2 : 1) : 0; } L.push(r); }; });
W.rozruch = (Date.now() - t0) / 1000;
const okno = async (nazwa, sekundyGry) => {
  const od = await page.evaluate(() => ({ ...window.__n, rys: window.__seki.frames(), t: performance.now(), p: window.__seki.state().player }));
  if (tryb === 'alok') await cdp.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  if (tryb === 'gc' || tryb === 'dlugie') await b.startTracing(page, { path: join(out, `${nazwa}.trace.json`), categories: ['devtools.timeline', 'v8', 'disabled-by-default-v8.gc', 'blink.user_timing'] });
  if (tryb === 'cpu' || tryb === 'dlugie') { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  await page.evaluate(async ({ s }) => { const od = window.__n.kroki, k = performance.now() + 600000; while (window.__n.kroki - od < s * 60 && performance.now() < k) await new Promise((r) => setTimeout(r, 200)); }, { s: sekundyGry });
  if (tryb === 'alok') { const { profile } = await cdp.send('HeapProfiler.stopSampling'); writeFileSync(join(out, `${nazwa}.heapprofile`), JSON.stringify(profile)); }
  if (tryb === 'gc' || tryb === 'dlugie') await b.stopTracing();
  if (tryb === 'cpu' || tryb === 'dlugie') { const { profile } = await cdp.send('Profiler.stop'); writeFileSync(join(out, `${nazwa}.cpuprofile`), JSON.stringify(profile)); }
  const po = await page.evaluate(() => ({ ...window.__n, rys: window.__seki.frames(), t: performance.now(), p: window.__seki.state().player, trasa: window.__trasa?.i, dressed: window.__seki.dressed(), post: window.__post.splice(0) }));
  W[nazwa] = { klatki: po.klatki - od.klatki, rys: po.rys - od.rys, kroki: po.kroki - od.kroki, s: +((po.t - od.t) / 1000).toFixed(1), od: od.p, do: po.p, trasa: po.trasa, dressed: po.dressed, post: po.post };
  console.log(nazwa, JSON.stringify({ ...W[nazwa], post: W[nazwa].post.length })); zapis();
};
await na(...JSON.parse(process.env.START ?? '[531,-53]'), -Math.PI / 2);
if (tryb === 'meble') {
  const o = await page.evaluate(() => { const R = window.__seki.session.loop.deps.renderSync.port, sc = R.stage.scene, out = [];
    for (const m of sc.meshes) { if (!/^props-/.test(m.name)) continue; const r = { n: m.name, wl: m.isEnabled(), w: m.getTotalVertices(), ind: m.getTotalIndices(), B: {} };
      for (const k of m.getVerticesDataKinds()) { const d = m.getVertexBuffer(k).getData(), b = d.byteLength ?? d.length * 8; let nz = 0, u8 = 0, nc = 0, mx = 0; for (let i = 0; i < d.length; i++) { if (d[i] !== 0) nz++; if (d[i] < 0 || d[i] !== Math.trunc(d[i])) nc++; if (d[i] > mx) mx = d[i]; if (Math.abs(d[i] * 255 - Math.round(d[i] * 255)) < 1e-4) u8++; } r.B[k] = { MB: +(b / 1048576).toFixed(1), typ: d.constructor.name, niezero: +(nz / d.length).toFixed(4), bajt: +(u8 / d.length).toFixed(3), niecalk: nc, max: +mx.toFixed(3) }; }
      out.push(r); }
    const klocki = [...(R.map.current?.furniture?.current?.blocks?.values?.() ?? [])].map((b) => ({ k: b.key, band: b.band, baked: b.baked, lodMB: +(((b.lod?.indices?.byteLength ?? 0)) / 1048576).toFixed(1) }));
    return { out, klocki }; });
  writeFileSync(join(out, 'meble.json'), JSON.stringify(o, null, 1)); for (const r of o.out) console.log(JSON.stringify(r)); console.log(JSON.stringify(o.klocki)); await b.close(); s.close(); process.exit(0);
}
if (process.env.STERTA) await sterta('sterta-rynek');
if (tryb === 'zywe') { const { profile } = await cdp.send('HeapProfiler.stopSampling'); writeFileSync(join(out, 'zywe.heapprofile'), JSON.stringify(profile));
  writeFileSync(join(out, 'bufory.json'), JSON.stringify(await page.evaluate(() => __buf.filter((x) => x[0].deref()).map((x) => [x[1], x[2]])))); await b.close(); s.close(); process.exit(0); }
if (tryb === 'zrzut') await zrzut('rynek.heapsnapshot');
const OKNA = (process.env.OKNA ?? 'marsz').split(','); if (OKNA.includes('postoj')) await okno('postoj', 20);
if (OKNA.includes('marsz')) {
await na(270, -81, Math.PI / 2);
await page.evaluate(() => { window.__trasa = { i: 0, pkt: [[330, -83], [360, -85], [372, -86], [412, -100], [430, -100], [448, -96], [466, -92], [484, -92], [502, -78], [520, -64], [538, -64], [556, -64], [538, -64], [520, -64], [502, -78], [484, -92], [466, -92], [448, -96], [430, -100], [412, -100], [372, -86], [360, -85], [330, -83], [270, -81]] }; });
await okno('marsz', +czas);
await page.evaluate(() => { window.__trasa = null; });
}
if (OKNA.includes('jazda')) {
await na(150, -96, Math.PI / 2);
await page.evaluate(() => { window.__alch.length = 0; window.__seki.session.loop.deps.renderSync.port.alchemia.dispose?.(); });
await page.evaluate(() => { window.__jazda = { v: 14, i: 0, pkt: [[270, -81], [330, -83], [400, -88], [470, -88], [530, -64], [600, -64], [530, -64], [470, -88], [400, -88], [330, -83], [270, -81], [150, -96]] }; });
await okno('jazda', +(process.env.JAZDA ?? 40));
await page.evaluate(() => { window.__jazda = null; });
writeFileSync(join(out, 'jazda.alch.json'), JSON.stringify(await page.evaluate(() => window.__alch.slice())));
}

for (const nazwa of OKNA.filter((o) => o.startsWith('dojazd'))) { const v = +nazwa.slice(6), D = JSON.parse(process.env.DOJAZD ?? '[[416,-330],[416,-20]]');
  await na(...D[0], 0); await page.evaluate(({ v, D }) => { window.__seki.session.loop.deps.renderSync.port.alchemia.dispose?.(); window.__alch.length = 0; window.__jazda = { v, i: 0, pkt: [...D.slice(1), [D.at(-1)[0], D.at(-1)[1] + 0.01]] }; }, { v, D });
  let dl = 0; for (let k = 1; k < D.length; k++) dl += Math.hypot(D[k][0] - D[k - 1][0], D[k][1] - D[k - 1][1]);
  await okno(nazwa, dl / v + 1); await page.evaluate(() => { window.__jazda = null; });
  const A = await page.evaluate(() => window.__alch.slice()); writeFileSync(join(out, nazwa + '.alch.json'), JSON.stringify(A));
  const o = {}; for (const n of ['alchemia', 'alchemia-tiers', 'alchemia-inside', 'alchemia-goods']) { const c = A.find((r) => r[n] > 0), w = A.find((r) => r[n] === 2); o[n] = c ? { cale: [c.x, c.z], widac: w ? [w.x, w.z] : null, zapas_m: w ? +Math.hypot(w.x - c.x, w.z - c.z).toFixed(1) : null } : null; }
  const M = A.map((r) => r.ms).sort((a, b) => b - a); console.log(nazwa, JSON.stringify({ ...o, najdl_ms: M.slice(0, 4), suma_ms: Math.round(M.reduce((a, b) => a + b, 0)), klatek: A.length })); }
await page.evaluate(() => { window.__trasa = null; });
if (process.env.STERTA) await sterta('sterta-po-marszu');
if (tryb === 'zrzut') await zrzut('marsz.heapsnapshot');
await b.close(); s.close();
