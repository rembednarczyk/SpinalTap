// G-2132: node pomiar.mjs <katalog> <nazwa=dist[:profil]>...  Oś czasu startu, zadania, klatki, pamięć, skok.
import { createServer } from 'node:http';
import { createRequire, SourceMap } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, writeFileSync, readdirSync } from 'node:fs';
import { extname, join, basename } from 'node:path';
const L = process.argv[2];
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const r = (x) => Math.round(x);
const pamiec = (pid) => { // VmHWM (MB) of our own browser's processes, by descent from this script
  const rodzic = new Map(), out = {};
  for (const p of readdirSync('/proc').filter((x) => /^\d+$/.test(x))) try { rodzic.set(+p, +readFileSync(`/proc/${p}/stat`, 'utf8').replace(/.*\) /s, '').split(' ')[1]); } catch {}
  for (const p of rodzic.keys()) {
    let q = p; while (q && q !== pid) q = rodzic.get(q); if (q !== pid) continue;
    try { const t = /--type=([\w-]+)/.exec(readFileSync(`/proc/${p}/cmdline`, 'utf8'))?.[1]; if (t !== 'renderer' && t !== 'gpu-process') continue; out[t] = Math.max(out[t] ?? 0, r(+/VmHWM:\s+(\d+)/.exec(readFileSync(`/proc/${p}/status`, 'utf8'))[1] / 1024)); } catch {}
  }
  return out;
};
for (const arg of process.argv.slice(3)) {
  const [nazwa, reszta] = arg.split('='), [dist, prof] = reszta.split(':');
  const srv = createServer((rq, rs) => {
    const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
    if (!existsSync(f) || !statSync(f).isFile()) { rs.writeHead(404); return rs.end(); }
    rs.writeHead(200, { 'content-type': TYPY[extname(f)] ?? 'application/octet-stream' }); rs.end(readFileSync(f));
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const znak = `--g2132-${process.pid}-${nazwa}`;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog', `--js-flags=--expose-gc`, `--user-agent=SekiSenshi-topo/1.0 ${znak}`] });
  const page = await b.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => console.log('[błąd strony]', e.message));
  await page.addInitScript(() => {
    const G = globalThis; G.__lt = []; G.__raf = []; G.__pasek = []; G.__gl = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) G.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
    performance.setResourceTimingBufferSize(4000);
    const ram = () => { const t = performance.now(); G.__raf.push(t); const el = document.querySelector('[data-testid="loading-screen"] [role="progressbar"]'); const s = el ? `${document.querySelector('[data-testid="loading-stage"]')?.textContent}|${el.getAttribute('aria-valuenow')}` : 'gra'; if (G.__pasek.at(-1)?.[1] !== s) G.__pasek.push([t, s]); requestAnimationFrame(ram); };
    requestAnimationFrame(ram);
    const P = WebGL2RenderingContext.prototype;
    for (const n of ['bufferData', 'texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'linkProgram', 'getProgramParameter', 'getShaderParameter', 'readPixels', 'drawElements', 'drawElementsInstanced', 'getError', 'finish', 'clientWaitSync', 'generateMipmap']) {
      const o = P[n]; if (!o) continue;
      P[n] = function (...a) { const t = performance.now(); const w = o.apply(this, a); const d = performance.now() - t; G.__gl.push([t, d, n, n === 'bufferData' ? (a[1]?.byteLength ?? a[1] ?? 0) : 0]); return w; };
    }
  });
  await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3`);
  const klik = (n) => page.evaluate(async (n) => { const k = performance.now() + 90000; for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { const t = performance.now(); g.click(); return t; } if (performance.now() > k) throw new Error('brak ' + n); await new Promise((r) => setTimeout(r, 50)); } }, n);
  const nowa = await klik('New Game');
  let cdp, zero;
  if (prof) { cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); zero = await page.evaluate(() => performance.now()); }
  const start = await klik('Start');
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing' && window.__seki.modelsLoading() === 0, null, { timeout: 200000 });
  const gra = await page.evaluate(() => performance.now());
  await page.waitForTimeout(6000);
  let profil; if (prof) ({ profile: profil } = await cdp.send('Profiler.stop'));
  const mem = pamiec(process.pid); let mem2 = null; if (process.env.DLUGO) { await page.waitForTimeout(24000); mem2 = pamiec(process.pid); }
  const D = await page.evaluate(() => ({ lt: globalThis.__lt, raf: globalThis.__raf, pasek: globalThis.__pasek, gl: globalThis.__gl, res: performance.getEntriesByType('resource').map((e) => [e.startTime, e.responseEnd, e.name.replace(/.*\//, ''), e.transferSize]), heap: performance.memory?.usedJSHeapSize }));
  const pok = D.pasek.filter((x) => x[0] > start && x[1] === 'gra' && D.pasek.some((y) => y[0] < x[0] && y[0] > start && y[1] !== 'gra')).at(0)?.[0] ?? gra;
  console.log(`\n==== ${nazwa}, load ${execSync('cat /proc/loadavg').toString().trim()}, od strony do New Game ${r(nowa)} ms, do Start ${r(start)} ms`);
  console.log(`gra pokazana ${r(pok - start)} ms, modele gotowe ${r(gra - start)} ms, pamięć szczyt MB ${JSON.stringify(mem)}${mem2 ? ` po 30 s ${JSON.stringify(mem2)}` : ''}, sterta ${r((D.heap ?? 0) / 1048576)} MB`);
  console.log('pasek [ms, etap|%]: ' + D.pasek.filter((x) => x[0] >= start - 10).map(([t, s]) => `${r(t - start)}:${s}`).join('  '));
  const okna = [['start', start, pok], ['po pokazaniu 6 s', pok, gra + 6000]];
  for (const [o, od, d] of okna) {
    const T = D.lt.filter((x) => x[0] + x[1] > od && x[0] < d), R = D.raf.filter((t) => t >= od - 50 && t <= d + 50);
    const przerwy = R.slice(1).map((t, i) => [r(t - R[i]), r(R[i] - start)]).sort((x, y) => y[0] - x[0]).slice(0, 8);
    const G = D.gl.filter((x) => x[0] >= od && x[0] < d), gl = {};
    for (const [, dl, n, by] of G) { const g = (gl[n] ??= [0, 0, 0]); g[0]++; g[1] += dl; g[2] += by; }
    console.log(`${o}: ${r(d - od)} ms, zadania >50 ms razem ${r(T.reduce((a, t) => a + t[1], 0))} (${T.length}), najdłuższe ${JSON.stringify(T.map((t) => [r(t[1]), r(t[0] - start)]).sort((x, y) => y[0] - x[0]).slice(0, 10))}`);
    console.log('  przerwy między klatkami', JSON.stringify(przerwy));
    console.log('  GL [ile, ms, MB]', Object.entries(gl).map(([n, g]) => `${n} ${g[0]}/${r(g[1])}ms${g[2] ? '/' + r(g[2] / 1048576) + 'MB' : ''}`).join(', '));
  }
  const sieć = D.res.filter((x) => x[1] >= start && x[0] < pok);
  console.log(`sieć w czasie startu: ${sieć.length} plików, od ${sieć.length ? r(Math.min(...sieć.map((x) => x[0])) - start) : '-'} do ${sieć.length ? r(Math.max(...sieć.map((x) => x[1])) - start) : '-'} ms`);
  console.log('ostatnie pliki: ' + JSON.stringify(sieć.sort((x, y) => y[1] - x[1]).slice(0, 12).map((x) => [r(x[0] - start), r(x[1] - start), x[2]])));
  if (!prof) {
    if (process.env.KADRY) { // Draw calls and triangles from fixed places, the game frozen, everything baked.
      await page.evaluate(() => window.__seki.setPaused(true));
      const p = await page.evaluate(() => window.__seki.state().player), w = [];
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; w.push(await page.evaluate(async ([p, a]) => { const s = window.__seki; s.view({ x: p.x + Math.sin(a) * 3, y: p.y + 1.6, z: p.z + Math.cos(a) * 3 }, { x: p.x, y: p.y + 1, z: p.z }); let c = 0; const t0 = performance.now(); await new Promise((ok) => { const f = () => { c = s.citySettled() ? c + 1 : 0; if (c > 6 || performance.now() - t0 > 25000) ok(); else requestAnimationFrame(f); }; f(); }); const q = s.perf(), pr = Object.entries(q.byName ?? {}).filter(([k]) => /^props/.test(k)); return `${q.drawCalls} rys. ${q.triangles ?? '-'} tr. props ${JSON.stringify(pr)}`; }, [p, a])); }
      console.log('kadry: ' + w.join(' | '));
      await page.evaluate(() => { window.__seki.view(null); window.__seki.setPaused(false); });
    }
    // Skok: teleport o kilkaset metrów, do ustalonego miasta.
    const skok = await page.evaluate(async () => {
      const s = window.__seki, t0 = performance.now(), n0 = globalThis.__lt.length;
      await s.tilesAt(150, -95); s.teleport(150, -95);
      let cicho = 0, koniec = t0; await new Promise((ok) => { const f = () => { if (s.citySettled() && s.modelsLoading() === 0) { if (cicho++ === 0) koniec = performance.now(); if (cicho >= 5) return ok(); } else cicho = 0; if (performance.now() - t0 > 60000) { koniec = performance.now(); return ok(); } requestAnimationFrame(f); }; setTimeout(f, 300); });
      return { ms: koniec - t0, zad: globalThis.__lt.slice(n0).filter((x) => x[0] < koniec).map((x) => Math.round(x[1])).sort((a, b) => b - a).slice(0, 6), p: s.perf().drawCalls };
    });
    if (process.env.KADRY) { await page.evaluate(() => window.__seki.setPaused(true)); const w = []; for (const [n, x, z] of [['Rynek', 531, -53], ['deptak', 150, -95], ['Litewski', 60, -60]]) w.push(await page.evaluate(async ([n, x, z]) => { const s = window.__seki; await s.tilesAt(x, z); s.view({ x: x + 6, y: 3, z: z + 6 }, { x, y: 1.5, z }); let c = 0; const t0 = performance.now(); await new Promise((ok) => { const f = () => { c = s.citySettled() && s.modelsLoading() === 0 ? c + 1 : 0; if (c > 6 || performance.now() - t0 > 30000) ok(); else requestAnimationFrame(f); }; f(); }); const q = s.perf(); return `${n} ${q.drawCalls} rys. ustalone ${s.citySettled()} props ${JSON.stringify(Object.entries(q.byName ?? {}).filter(([k]) => /^props/.test(k)))}`; }, [n, x, z])); console.log('inne miejsca: ' + w.join(' | ')); }
    console.log(`skok: ${r(skok.ms)} ms, najdłuższe ${JSON.stringify(skok.zad)}, rysowań ${skok.p}`);
  } else {
    writeFileSync(join(L, `${nazwa}.cpuprofile`), JSON.stringify(profil));
    writeFileSync(join(L, `${nazwa}.dane.json`), JSON.stringify({ zero, start, pok, gra, dist, ...D }));
  }
  await b.close(); srv.close();
}
