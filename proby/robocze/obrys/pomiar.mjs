// G-622: node pomiar.mjs <katalog> <nazwa=dist[:profil]>...  Obrys, zadania i kadry w prawdziwej grze.
import { createServer } from 'node:http';
import { createRequire, SourceMap } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, basename } from 'node:path';
const L = process.argv[2];
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const Z = 'refreshBoundingInfo(e=!1,t=!1){if(this.hasBoundingInfo&&this.getBoundingInfo().isLocked)return this;let n;n=typeof e==`object`?e:{applySkeleton:e,applyMorph:t};let r=this.geometry?';
const N = 'refreshBoundingInfo(e=!1,t=!1){const a=performance.now();this.__rbi(e,t);const d=performance.now()-a;if(this.skeleton&&e)(globalThis.__rbiLog??=[]).push([a,d,this.getTotalVertices(),this.name]);return this}__rbi(e=!1,t=!1){' + Z.slice(Z.indexOf('{') + 1);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const ms = (x) => x.toFixed(0), suma = (l) => l.reduce((a, x) => a + x[1], 0);
for (const arg of process.argv.slice(3)) {
  const [nazwa, reszta] = arg.split('='), [dist, prof] = reszta.split(':');
  let wpiete = 0;
  const srv = createServer((rq, rs) => {
    const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
    if (!existsSync(f) || !statSync(f).isFile()) { rs.writeHead(404); return rs.end(); }
    let d = readFileSync(f);
    if (!prof && p.endsWith('.js') && d.includes(Z)) { d = Buffer.from(d.toString().replace(Z, N)); wpiete++; }
    rs.writeHead(200, { 'content-type': TYPY[extname(f)] ?? 'application/octet-stream' }); rs.end(d);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
  const page = await b.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => console.log('[błąd strony]', e.message));
  await page.addInitScript(() => { globalThis.__lt = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) globalThis.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/?seed=3`);
  const klik = (n) => page.evaluate(async (n) => { const k = performance.now() + 90000; for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); return performance.now(); } if (performance.now() > k) throw new Error('brak ' + n); await new Promise((r) => setTimeout(r, 50)); } }, n);
  await klik('New Game');
  let cdp, zero;
  if (prof) { cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); zero = await page.evaluate(() => performance.now()); }
  const start = await klik('Start');
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing' && window.__seki.modelsLoading() === 0, null, { timeout: 200000 });
  const gra = await page.evaluate(() => performance.now());
  let profil;
  if (prof) ({ profile: profil } = await cdp.send('Profiler.stop'));
  await page.waitForTimeout(3000);
  const { log, lt } = await page.evaluate(() => ({ log: globalThis.__rbiLog ?? [], lt: globalThis.__lt }));
  const koniec = await page.evaluate(() => performance.now());
  console.log(`\n==== ${nazwa} (wpięte ${wpiete}), load ${execSync('cat /proc/loadavg').toString().trim()}`);
  for (const [o, od, d] of [['start', start, gra], ['3 s gry', gra, koniec]]) {
    const R = log.filter((x) => x[0] >= od && x[0] < d), kl = R.filter((x) => /^Clone of/.test(x[3]));
    const T = lt.filter((x) => x[0] + x[1] >= od && x[0] < d).map((t) => [Math.round(t[1]), Math.round(suma(log.filter((x) => x[0] >= t[0] - 1 && x[0] < t[0] + t[1]))), Math.round(t[0] - start)]);
    console.log(`${o}: ${ms(d - od)} ms, obrys ${suma(R).toFixed(1)} ms (${R.length} siatek), pliki ${suma(R.filter((x) => !kl.includes(x))).toFixed(1)} (${R.length - kl.length}), klony ${suma(kl).toFixed(1)} (${kl.length}), zadania razem ${T.reduce((a, t) => a + t[0], 0)} ms`);
    console.log('  najdłuższe [ms, obrys, od startu]', JSON.stringify([...T].sort((x, y) => y[0] - x[0]).slice(0, 5)));
    console.log('  z największym obrysem', JSON.stringify([...T].sort((x, y) => y[1] - x[1]).slice(0, 3)));
  }
  if (!prof) {
    await page.evaluate(() => window.__seki.setPaused(true));
    const p = await page.evaluate(() => window.__seki.state().player?.position ?? null);
    for (let i = 0; p && i < 4; i++) {
      const a = (i * Math.PI) / 2;
      await page.evaluate(([p, a]) => window.__seki.view({ x: p.x + Math.sin(a) * 3, y: p.y + 1.6, z: p.z + Math.cos(a) * 3 }, { x: p.x, y: p.y + 1, z: p.z }), [p, a]);
      await page.waitForTimeout(4000);
      const s = await page.evaluate(() => window.__seki.perf());
      console.log(`  kadr ${i}: rysowań ${s.drawCalls}, siatek ${s.activeMeshes}, postaci ${JSON.stringify(Object.fromEntries(Object.entries(s.byName).filter(([k]) => /^e|m-|prim/i.test(k))))}`);
    }
    if (!p) console.log('  brak pozycji', JSON.stringify(await page.evaluate(() => Object.keys(window.__seki.state()))));
  } else {
    writeFileSync(join(L, `${nazwa}.cpuprofile`), JSON.stringify(profil));
    const mapy = new Map();
    const nazwij = (c) => {
      if (!c.url) return c.functionName || '(natywne)';
      const f = basename(new URL(c.url).pathname), m = join(dist, 'assets', f + '.map');
      if (!mapy.has(f)) mapy.set(f, existsSync(m) ? new SourceMap(JSON.parse(readFileSync(m))) : null);
      const e = mapy.get(f)?.findEntry(c.lineNumber, c.columnNumber);
      return e?.originalSource ? `${e.name ?? c.functionName}@${e.originalSource.replace(/.*\/(node_modules|packages)\//, '')}:${e.originalLine + 1}` : `${c.functionName}@${f}`;
    };
    const wez = new Map(profil.nodes.map((n) => [n.id, n])), rodzic = new Map();
    for (const n of profil.nodes) for (const c of n.children ?? []) rodzic.set(c, n.id);
    const nz = new Map(profil.nodes.map((n) => [n.id, nazwij(n.callFrame)]));
    const T = lt.filter((x) => x[0] >= start - 50 && x[0] < gra).sort((x, y) => y[1] - x[1]).slice(0, 5);
    const czasy = []; let t = profil.startTime;
    profil.samples.forEach((s, i) => { t += profil.timeDeltas[i]; czasy.push([(t - profil.startTime) / 1000 + zero, (profil.timeDeltas[i + 1] ?? 0) / 1000, s]); });
    for (const [od, dl] of T) {
      const swoje = new Map(), razem = new Map();
      for (const [kiedy, ile, s] of czasy) {
        if (kiedy < od || kiedy >= od + dl) continue;
        swoje.set(nz.get(s), (swoje.get(nz.get(s)) ?? 0) + ile);
        const byly = new Set();
        for (let n = s; n !== undefined; n = rodzic.get(n)) { const k = nz.get(n); if (!byly.has(k)) { byly.add(k); razem.set(k, (razem.get(k) ?? 0) + ile); } }
      }
      const top = (m, n) => [...m].sort((x, y) => y[1] - x[1]).slice(0, n).map(([k, v]) => `    ${ms(v)} ms ${k}`).join('\n');
      console.log(`\n-- zadanie ${ms(dl)} ms, ${ms(od - start)} ms od startu\n  własne:\n${top(swoje, 8)}\n  razem z wywołanymi:\n${top(razem, 28)}`);
    }
  }
  await b.close(); srv.close();
}
