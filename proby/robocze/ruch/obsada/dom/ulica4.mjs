// ulica.mjs sonda|film|koszt <kolumna nowe|dzis> [plik ustawień json]: ulica z tłumem w grze, krok po kroku, ta sama w obu kolumnach.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname, join } from 'node:path';
const O = join(import.meta.dirname, '..'), dist = join(O, 'dist-po');
const [tryb, kol, plik] = process.argv.slice(2);
const U = { x: 270, z: -81, oko: [268, 2.3, -81], cel: [290, 1.2, -81], godzina: 13, rozgrzewka: 600, w: 640, h: 720, par: '', sek: 20, ...(plik ? JSON.parse(readFileSync(plik, 'utf8')) : {}) };
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const W = /(\w+)\.rig\.setReferenceView\((\w+),(\w+)\),\{dressed/;
let wpiete = false;
const s = createServer((rq, rs) => {
  const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile()) { rs.writeHead(404); return rs.end(); }
  let d = readFileSync(f);
  if (/assets\/main-.*\.js$/.test(p) && W.test(d.toString())) { d = Buffer.from(d.toString().replace(W, '(globalThis.__R=$1).rig.setReferenceView($2,$3),{dressed')); wpiete = true; }
  if (/assets\/src-.*\.js$/.test(p) && process.env.MOST) { const M = process.env.MOST, a = d.toString(), c = a.replace(/\.length>6&&(\w)\.sort\(/, `.length>${M}&&$1.sort(`).replace(/\[\.\.\.(\w)\.slice\(0,6\),\.\.\./, `[...$1.slice(0,${M}),...`); if (c === a && M !== '6') throw new Error('MOST'); d = Buffer.from(c); }
  rs.writeHead(200, { 'content-type': TYPY[extname(f)] ?? 'application/octet-stream' }); rs.end(d);
});
await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
try {
  const page = await b.newPage({ viewport: { width: U.w, height: U.h } });
  page.on('pageerror', (e) => console.log('[błąd strony]', e.message));
  const t0 = Date.now(), czas = (co) => console.log(`${co}: ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await page.addInitScript(() => {
    let r = 1; Math.random = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
    const raf = window.requestAnimationFrame.bind(window); let trzyma = false, czeka = [];
    window.requestAnimationFrame = (f) => (trzyma ? czeka.push(f) : raf(f));
    window.__trzymaj = (on) => { trzyma = on; if (!on) { const c = czeka; czeka = []; c.forEach((f) => raf(f)); } };
    window.__klatka = () => { const c = czeka; czeka = []; c.forEach((f) => f(performance.now())); };
    window.__losuj = () => { r = 7; };
  });
  await page.goto(`http://127.0.0.1:${s.address().port}/?seed=3&weather=clear&traffic=off${U.par}${kol === 'dzis' ? '&ruch=dawny' : ''}`);
  await page.evaluate(async () => {
    for (const n of ['New Game', 'Start']) for (;;) {
      const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled);
      if (g) { g.click(); break; }
      await new Promise((r) => setTimeout(r, 50));
    }
  });
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
  if (!wpiete) throw new Error('renderer nie wpięty');
  czas('rozruch');
  await page.evaluate(async (U) => {
    const S = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    S.setPaused(true); S.simClock(true); S.step(1, { toggleCamera: true });
    S.jump({ clock: { seconds: U.godzina * 3600 } }); S.step(1);
    if (S.tilesAt) await S.tilesAt(U.x, U.z);
    S.teleport(U.x, U.z, Math.PI / 2); S.step(1);
    S.view({ x: U.oko[0], y: U.oko[1], z: U.oko[2] }, { x: U.cel[0], y: U.cel[1], z: U.cel[2] });
    const cicho = async () => { const od = S.frames(); while (!(S.frames() > od + 1 && S.citySettled() && S.modelsLoading() === 0)) await kl(); };
    await cicho();
    window.__trzymaj(true); await new Promise((r) => setTimeout(r, 200));
    const R = window.__R, sc = R.characters.deps.scene, rys = sc.render.bind(sc);
    window.__rys = (on) => { sc.render = on ? rys : () => {}; };
    // Rozgrzewka bez rysowania, potem dograć modele tych, co przyszli.
    window.__losuj(); window.__rys(false);
    const sen = () => new Promise((r) => setTimeout(r, 0));
    window.__idz = async (n, po) => { for (let i = 0; i < n; i += po) { S.step(po); window.__klatka(); if (S.modelsLoading() > 0) { while (S.modelsLoading() > 0) { await new Promise((r) => setTimeout(r, 20)); window.__klatka(); } } } await sen(); };
    await window.__idz(U.rozgrzewka, 2);
    window.__osoby = () => { const e = R.rig.camera.position, m = sc.getTransformMatrix(), out = []; for (const [id, v] of R.characters.views) { const p = v.rig.root.position; if (id === R.characters.deps.cameraTarget()) continue; const off = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z); if (off > 120) continue;
      const q = (y) => { const a = m.m, X = p.x, Y = p.y + y, Z = p.z, w = X * a[3] + Y * a[7] + Z * a[11] + a[15]; return w > 0 ? [(1 + (X * a[0] + Y * a[4] + Z * a[8] + a[12]) / w) / 2, (1 - (X * a[1] + Y * a[5] + Z * a[9] + a[13]) / w) / 2] : null; };
      out.push([id, +off.toFixed(1), +v.transform.speed.toFixed(2), v.rig.full ? +(v.rig.fullShare ?? 1).toFixed(2) : 0, q(1.95), +p.x.toFixed(1), +p.z.toFixed(1)]); } return out; };
  }, U);
  czas('rozgrzewka');
  console.log(JSON.stringify(await page.evaluate(() => { const s = window.__seki.state(); return [s.clock, s.residents, s.district, window.__osoby().length]; })));
  if (tryb === 'sonda') {
    mkdirSync(join(O, 'ulica'), { recursive: true });
    const foto = async (n) => { const p = await page.evaluate(() => { window.__rys(true); window.__klatka(); const u = window.__seki.capture(); window.__rys(false); return u; }); writeFileSync(join(O, 'ulica', n), Buffer.from(p.slice(p.indexOf(',') + 1), 'base64')); };
    await foto('sonda0.png'); czas('zdjęcie');
    const tor = [];
    for (let k = 0; k < U.sek; k++) { tor.push(await page.evaluate(() => window.__osoby())); await page.evaluate(() => window.__idz(60, 2)); }
    writeFileSync(join(O, 'ulica', 'tor.json'), JSON.stringify(tor)); await foto('sonda1.png');
  } else if (tryb === 'film') {
    const d = join(O, process.env.KAT ?? 'ulica', kol); mkdirSync(d, { recursive: true }); const tor = [];
    const [od, doo] = (process.env.CZESC ?? `0,${U.sek * 15}`).split(',').map(Number);
    for (let k = 0; k < doo; k++) {
      if (k < od) { await page.evaluate(async () => { const S = window.__seki; window.__rys(false); await window.__idz(2, 2); S.step(2); window.__klatka(); }); continue; }
      const [p, o] = await page.evaluate(async () => { const S = window.__seki; window.__rys(false); await window.__idz(2, 2); S.step(2); window.__rys(true); window.__klatka(); const u = S.capture(); window.__rys(false); return [u, window.__osoby()]; });
      writeFileSync(join(d, `${String(k).padStart(4, '0')}.png`), Buffer.from(p.slice(p.indexOf(',') + 1), 'base64')); tor.push(o); writeFileSync(join(d, `tor-${od}.json`), JSON.stringify(tor));
      if (k % 30 === 0 || k === od) czas(`klatka ${k}`);
    }
  } else {
    const r = await page.evaluate(async (U) => {
      const R = window.__R, S = window.__seki, C = R.characters, up = C.update.bind(C); let ms = 0;
      C.update = (...a) => { const t = performance.now(); up(...a); ms += performance.now() - t; };
      const us = [], pelne = [], ile = [];
      for (let i = 0; i < U.sek * 60; i++) { S.step(1); ms = 0; window.__klatka(); us.push(ms); const o = window.__osoby(); pelne.push(o.filter((x) => x[3] > 0 && x[2] > 0.2).length); ile.push(o.length); if (i % 30 === 0) await new Promise((r) => setTimeout(r, 0)); }
      return { us, pelne, ile };
    }, U);
    const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], sr = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    console.log(JSON.stringify({ kol, med: +med(r.us).toFixed(3), sr: +sr(r.us).toFixed(3), p95: +[...r.us].sort((x, y) => x - y)[Math.floor(r.us.length * 0.95)].toFixed(3), pelneSr: +sr(r.pelne).toFixed(1), pelneMax: Math.max(...r.pelne), osob: +sr(r.ile).toFixed(1) }));
    mkdirSync(join(O, 'ulica'), { recursive: true });
    writeFileSync(join(O, 'ulica', `koszt-${kol}-${process.env.NR ?? 1}.json`), JSON.stringify(r));
  }
  czas('koniec');
} finally { await b.close(); s.close(); }
