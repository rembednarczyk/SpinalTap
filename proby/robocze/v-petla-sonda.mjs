import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const [dist, ...ktore] = process.argv.slice(2);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const init = () => {
  window.__f = { gl: 0, hits: 0 };
  const p = WebGL2RenderingContext.prototype;
  for (const n of ['drawElements', 'drawElementsInstanced', 'drawArrays']) { const real = p[n]; p[n] = function (...a) { if (window.__f.gl > 0) { window.__f.gl--; window.__f.hits++; throw new Error('proba gl'); } return real.apply(this, a); }; }
  window.__idb = () => new Promise((ok) => { indexedDB.databases().then(async (l) => { const out = {}; for (const d of l) { await new Promise((r) => { const q = indexedDB.open(d.name); q.onsuccess = () => { const db = q.result, names = [...db.objectStoreNames]; if (!names.length) { db.close(); return r(); } const t = db.transaction(names); let left = names.length; for (const n of names) { const st = t.objectStore(n), ks = st.getAllKeys(), vs = st.getAll(); vs.onsuccess = () => { ks.result.forEach((k, i) => { const v = typeof vs.result[i] === 'string' ? vs.result[i] : JSON.stringify(vs.result[i]); let h = 0; for (let j = 0; j < v.length; j++) h = (h * 31 + v.charCodeAt(j)) | 0; out[`${d.name}/${n}/${k}`] = `${v.length}:${h}`; }); if (--left === 0) { db.close(); r(); } }; } }; q.onerror = () => r(); }); } ok(out); }); });
};
const spij = (p, ms) => p.waitForTimeout(ms);
const nowa = async (opt = {}, q = '') => {
  const ctx = await b.newContext({ viewport: { width: 640, height: 360 }, ...opt });
  const page = await ctx.newPage(); page.bl = [];
  page.on('pageerror', (e) => page.bl.push(e.message));
  await page.addInitScript(init);
  await page.goto(`${s.url}?seed=11&crowd=off&traffic=off&quality=low&models=off&audio=off${q}`);
  await page.waitForFunction(() => window.__seki?.ready !== undefined && document.querySelector('[data-testid="title-screen"] button'), null, { timeout: 200000 });
  return page;
};
const klik = (p, n) => p.evaluate(async (n) => { for (let i = 0; i < 2400; i++) { const g = [...document.querySelectorAll('button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); return; } await new Promise((r) => setTimeout(r, 50)); } throw new Error('brak ' + n); }, n);
const graj = async (p) => { await klik(p, 'New Game'); await klik(p, 'Start'); await p.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 300000, polling: 300 }); await spij(p, 2500); };
const stan = (p) => p.evaluate(() => ({ tick: window.__seki.state().tick, ekran: window.__seki.state().screen, klatki: window.__seki.frames?.drawn ?? window.__seki.perf?.()?.frames, hits: window.__f.hits, toast: document.querySelector('.toasts')?.innerText?.slice(0, 260) ?? null, okno: document.querySelector('[data-testid="stopped-screen"]')?.innerText?.slice(0, 60) ?? null, ui: document.getElementById('ui-root')?.innerText?.length }));
const okno = async (p, ms = 15000) => { const t = Date.now(); return p.waitForSelector('[data-testid="stopped-screen"]', { timeout: ms }).then(() => `okno po ${((Date.now() - t) / 1000).toFixed(1)} s`, () => `BRAK OKNA po ${ms} ms`); };
const krok = (p, ile) => p.evaluate((ile) => { const sim = window.__seki.session.sim, real = sim.step.bind(sim); let n = ile; sim.step = (i) => { real(i); if (n-- > 0) { window.__f.hits++; throw new Error('proba krok'); } }; }, ile);
const ukryj = (p) => p.evaluate(async () => { window.dispatchEvent(new Event('pagehide')); await new Promise((r) => setTimeout(r, 800)); });
const idb = (p) => p.evaluate(() => window.__idb());
const S = {
  async tytul() { const p = await nowa(); await spij(p, 3000); await p.evaluate(() => { window.__f.gl = 1; }); await spij(p, 2500); console.log(' jeden', await stan(p)); await p.evaluate(() => { window.__f.gl = 1e9; }); console.log(' stale', await okno(p), await stan(p)); 
    await p.keyboard.press('Tab'); console.log(' Tab', await p.evaluate(() => document.activeElement.textContent)); await p.evaluate(() => { window.__sprzed = 1; }); await p.keyboard.press('Enter'); console.log(' Enter', await p.waitForFunction(() => !window.__sprzed && window.__seki, null, { timeout: 60000 }).then(() => 'przeładowana', () => 'BRAK')); },
  async ladowanie() { const p = await nowa(); await klik(p, 'New Game'); await klik(p, 'Start'); await p.waitForFunction(() => window.__seki.state().screen === 'loading' || window.__seki.state().screen === 'playing', null, { timeout: 60000 }); await p.evaluate(() => { window.__f.gl = 1e9; }); console.log(' stale', (await stan(p)).ekran, await okno(p, 40000), await stan(p), p.bl.length); await spij(p, 3000); console.log(' +3s', await stan(p)); },
  async krok1() { const p = await nowa(); await graj(p); await ukryj(p); const a = await idb(p); console.log(' zapis', a); await krok(p, 1); await spij(p, 2000); await ukryj(p); const c = await idb(p); console.log(' po kroku', await stan(p), 'zapis ten sam', JSON.stringify(a) === JSON.stringify(c), p.bl); 
    await p.evaluate(() => window.__seki.session.quitToTitle?.()); await graj(p); await ukryj(p); console.log(' nowa gra pisze', JSON.stringify(await idb(p)) !== JSON.stringify(c), (await stan(p)).tick); },
  async krokstale() { const p = await nowa(); await graj(p); await ukryj(p); const a = await idb(p); await krok(p, 1e9); console.log(' stale', await okno(p), await stan(p)); await ukryj(p); console.log(' zapis ten sam', JSON.stringify(a) === JSON.stringify(await idb(p)), p.bl); },
  async rysstale() { const p = await nowa(); await graj(p); await ukryj(p); const a = await idb(p); await spij(p, 1500); await p.evaluate(() => { window.__f.gl = 1e9; }); console.log(' stale', await okno(p), await stan(p)); await ukryj(p); console.log(' po oknie autozapis nadpisany:', JSON.stringify(a) !== JSON.stringify(await idb(p))); },
  async dotyk() { const p = await nowa({ hasTouch: true, isMobile: true, viewport: { width: 740, height: 360 } }); await graj(p); await p.evaluate(() => { window.__f.gl = 1e9; }); console.log(' stale', await okno(p)); await p.screenshot({ path: '/tmp/claude-0/s/999399459739/scratchpad/v-petla-dotyk.png' }); await p.evaluate(() => { window.__sprzed = 1; }); await p.tap('[data-testid="stopped-screen"] button'); console.log(' tap', await p.waitForFunction(() => !window.__sprzed && window.__seki, null, { timeout: 60000 }).then(() => 'przeładowana', () => 'BRAK')); },
  async ui() { const p = await nowa(); await graj(p); console.log(' przed', await stan(p)); await p.evaluate(() => { const u = window.__seki.session.loop.deps.ui; if (!u) throw new Error('brak ui: ' + Object.keys(window.__seki.session)); u.setState({ toasts: null }); }); await spij(p, 2500); console.log(' po błędzie Reacta', await stan(p), p.bl.slice(0, 3)); await p.evaluate(() => { window.__f.gl = 1e9; }); console.log(' i stały błąd rysowania', await okno(p, 8000), await stan(p)); },
  async kontekst() { const p = await nowa(); await graj(p); const a = await stan(p); await p.evaluate(() => { const c = document.getElementById('game-canvas'); window.__l = c.getContext('webgl2').getExtension('WEBGL_lose_context'); window.__l.loseContext(); }); await spij(p, 6000); console.log(' utracony 6 s', await stan(p), p.bl.slice(0, 4)); await p.evaluate(() => window.__l.restoreContext()); await spij(p, 9000); console.log(' przywrócony', a.tick, await stan(p), p.bl.slice(0, 6), p.bl.length); await p.screenshot({ path: '/tmp/claude-0/s/999399459739/scratchpad/v-petla-kontekst.png' }); },
};
for (const k of ktore) { console.log('##', k); try { await S[k](); } catch (e) { console.log(' WYJĄTEK SONDY', e.message.slice(0, 400)); } for (const c of b.contexts()) await c.close(); }
await b.close(); s.stop();
