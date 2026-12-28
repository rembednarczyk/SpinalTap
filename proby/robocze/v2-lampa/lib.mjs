// Wspólne kadry gry z kamer wizji (docs/plany/karta-wizji.md) i kilka kadrów ulicy. Użycie: patrz zdj.mjs.
// Kamera wizji ma własny kąt i przesunięcie obiektywu, których `__seki.view` nie zna, dlatego serwer dokłada je do macierzy
// rzutu kamery „main-camera” w podanym pliku math.vector-*.js (plik na dysku zostaje bez zmian).
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const v = (x, y, z) => ({ x, y, z });
export const KADRY = {
  zdobienia: { oko: v(327.6, 0.9, -83.2), cel: v(320.3, 1.9, -72.6), fov: 65, przes: 0.27 },
  prog: { oko: v(321.5, 0.75, -73.3), cel: v(316.4, 1.7, -93.6), fov: 62, przes: 0.24 },
  dachy: { oko: v(282, 29, -82), cel: v(440, 20, -92.5), fov: 62, przes: 0.24 },
  mega: { oko: v(340.2, 0.7, -92.9), cel: v(420, 9.5, -95.4), fov: 55, przes: 0.2 },
};
const TYPY = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const SZUKAJ = 'getProjectionMatrix(t){if(this._doNotComputeProjectionMatrix';
const WSTAW = 'getProjectionMatrix(t){if(this.name==="main-camera")globalThis.__scena=this.getScene();const g=this.name==="main-camera"?globalThis.__kadr:null;if(!g)return this.__rzut(t);this.fov=g.fov;const m=this.__rzut(t),a=m.m;a[9]=-2*g.przes;m.markAsUpdated&&m.__k!==m.updateFlag&&(m.markAsUpdated(),m.__k=m.updateFlag);return m}__rzut(t){if(this._doNotComputeProjectionMatrix';
export function serwer(dist) {
  let wpiete = false;
  const s = createServer((rq, rs) => {
    const p = decodeURIComponent(new URL(rq.url, 'http://x').pathname), f = join(dist, p === '/' ? 'index.html' : p);
    if (!existsSync(f) || !statSync(f).isFile()) { rs.writeHead(404); return rs.end(); }
    let d = readFileSync(f);
    if (p.endsWith('.js') && d.includes(SZUKAJ)) { d = Buffer.from(d.toString().replace(SZUKAJ, WSTAW)); wpiete = true; }
    if (process.env.SLEDZ && p.includes('abstractEngine.pure')) { let t = d.toString(); const a = 'this._onReleaseEffectsObserver=this._engine.onReleaseEffectsObservable.addOnce('; if (!t.includes(a)) throw new Error('wzorzec'); t = t.replace(a, '((globalThis.__ef??=[]).push({k:this._key.slice(0,160),ctx:!!this._pipelineContext,t:performance.now()|0,s:this._pipelineContext?new Error().stack.split("\\n").slice(1,9).join("<"):"" })),' + a); t = t.replace('this.clearCodeCache(),this._isDisposed=!0', '((globalThis.__ed??=[]).push({k:this._key.slice(0,160),src:this._vertexSourceCode.length,pc:!!this._pipelineContext,t:performance.now()|0})),this.clearCodeCache(),this._isDisposed=!0'); console.log('śledzenie', t.includes('__ed')); d = Buffer.from(t); }
    if (process.env.FLOTA && p.endsWith('.js') && d.includes('this.rebuild(')) {
      const t0 = d.toString();
      const zegar = (co) => `((globalThis.__floty??={})[this.name]=this,(()=>{const t=performance.now(),b=this.dirty||(this.arrived?.size>0);${co};if(b)(globalThis.__reb??=[]).push([this.name,this.members.size,performance.now()-t])})())`;
      const t1 = t0.replace(/this\.dirty\?this\.rebuild\((\w+)\):this\.arrived\.size>0&&this\.seat\(\1\)/, (m) => zegar(m)).replace(/this\.dirty&&this\.rebuild\((\w+)\)/, (m) => zegar(m));
      if (t1 !== t0) { d = Buffer.from(t1); console.log('flota wpięta'); }
    }
    if (p.endsWith('.js') && d.includes('this.haloMesh?.dispose(!1,!1)')) {
      let q = d.toString(); const has = [];
      const sub = (n, x, y) => { if (q.includes(x)) { q = q.replace(x, y); has.push(n); } };
      sub('build', 'build(e,t){this.haloMesh?.dispose(!1,!1)', 'build(e,t){const t0=performance.now();try{globalThis.__args=[e,t];return this.__b(e,t)}finally{globalThis.__halo=this;(globalThis.__hb??=[]).push([performance.now()-t0,this.haloMesh?.getTotalVertices()??0,e.size])}}__b(e,t){this.haloMesh?.dispose(!1,!1)');
      sub('flush','flush(){let e=!1;this.tilesLeft()','flush(){const t0=performance.now(),r=this.__f();if(r)(globalThis.__fl??=[]).push(+(performance.now()-t0).toFixed(1));return r}__f(){let e=!1;this.tilesLeft()');
      sub('entries', 'poolGround=(', '__v=(globalThis.__entries=this);poolGround=(');
      sub('sheets', 'held=new Map;used=new Map;constructor(e){this.ground=e}', 'held=new Map;used=new Map;constructor(e){this.ground=e;globalThis.__sheets??=this}');
      if (process.env.FLOTA) { sub('fleet', 'this.dirty&&this.rebuild(e),this.clock', '((globalThis.__floty??={})[this.name]=this,this.dirty&&this.rebuild(e)),this.clock'); sub('fleet', 'this.dirty?this.rebuild(e):this.arrived.size>0&&this.seat(e),this.clock', '((globalThis.__floty??={})[this.name]=this,this.dirty?this.rebuild(e):this.arrived.size>0&&this.seat(e)),this.clock'); }
      console.log('wpiete', has.join()); d = Buffer.from(q);
    }
    const wyslij = () => { rs.writeHead(200, { 'content-type': TYPY[extname(f)] ?? 'application/octet-stream' }); rs.end(d); };
    if (process.env.OPOZNIJ && /(outline|glowMap\w*)\.(vertex|fragment)-/.test(p)) return void setTimeout(wyslij, +process.env.OPOZNIJ);
    wyslij();
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, wpiete: () => wpiete, stop: () => s.close() })));
}
/** Gra w TPP, zamrożona, o podanej godzinie. `parametry` bez znaku zapytania, np. weather=rain&look=full,elewacje */
export async function gra(dist, parametry, { w = 1280, h = 720, godzina = 22 } = {}) {
  const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
  const s = await serwer(dist), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--disable-gpu-watchdog'] });
  const page = await b.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => console.log('[błąd strony]', e.message));
  const t0 = Date.now();
  await page.goto(`${s.url}?seed=3&${parametry}`);
  await page.evaluate(async () => {
    const koniec = performance.now() + 120000;
    for (const n of ['New Game', 'Start']) for (;;) {
      const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled);
      if (g) { g.click(); break; }
      if (performance.now() > koniec) throw new Error(`brak przycisku ${n}`);
      await new Promise((r) => setTimeout(r, 50));
    }
  });
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
  await page.evaluate(({ godzina }) => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); s.jump({ clock: { seconds: godzina * 3600 } }); s.step(1); }, { godzina });
  if (!s.wpiete()) throw new Error('kamera wizji nie jest wpięta: wzorzec getProjectionMatrix nie pasuje do tego wydania Babylona');
  console.log(`rozruch ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return { page, stop: async () => { await b.close(); s.stop(); } };
}
/** Jeden kadr: nazwa z KADRY albo { oko, cel, fov, przes, seki }. Zapisuje PNG. */
export async function kadr(page, k, plik) {
  const o = typeof k === 'string' ? KADRY[k] : k;
  const png = await page.evaluate(async ({ oko, cel, fov, przes = 0, seki }) => {
    const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    // Seki stoi 14 m za kamerą, poza kadrem.
    const d = Math.hypot(cel.x - oko.x, cel.z - oko.z) || 1, q = seki ?? { x: oko.x - (cel.x - oko.x) / d * 14, z: oko.z - (cel.z - oko.z) / d * 14, yaw: 0 };
    s.teleport(q.x, q.z, q.yaw ?? 0); s.step(1);
    globalThis.__kadr = fov ? { fov: fov * Math.PI / 180, przes } : null;
    s.view(oko, cel);
    const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    return s.capture();
  }, o);
  const { writeFileSync, mkdirSync } = await import('node:fs'), { dirname } = await import('node:path');
  mkdirSync(dirname(plik), { recursive: true }); writeFileSync(plik, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
}
