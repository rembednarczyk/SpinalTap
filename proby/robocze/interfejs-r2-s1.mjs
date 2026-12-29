// Sonda weryfikatora 1: błędy w innych częściach (dotyk, mysz, pad), autozapis w klatce pierwszego błędu
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const S = '/tmp/claude-0/s/999399459739/scratchpad/';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer('/home/user/SpinalTap/.claude/worktrees/interfejs/packages/app/dist');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const tryb = process.argv[2];
const ctx = await b.newContext(tryb === 'dotyk' ? { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true } : { viewport: { width: 960, height: 540 } });
const page = await ctx.newPage();
const bledy = [];
page.on('pageerror', (e) => bledy.push(e.message));
page.on('console', (m) => m.type() === 'error' && bledy.push('console: ' + m.text().slice(0, 100)));
await page.goto(`${s.url}?seed=3&crowd=off&traffic=off&quality=low&models=off&audio=off${tryb === 'dotyk' ? '&touch=1' : ''}`);
await page.waitForSelector('[data-testid="title-screen"] button', { timeout: 200000 });
const wejdz = async () => { await page.evaluate(() => window.__seki.session.newGame()); await page.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 200000, polling: 500 }); await page.waitForTimeout(500); };
const pomoc = () => page.evaluate(() => {
  window.ui = window.__seki.session.loop.deps.ui;
  window.zly = (n) => new Proxy({}, { get: () => { throw new Error('próba: ' + n); } });
  window.stan = () => { const q = (x) => !!document.querySelector(x), se = window.__seki.session, a = document.activeElement; return { ekran: se.screen, hud: q('[data-testid=hud]'), dotyk: q('[data-testid=touch-controls]'), pauza: q('[data-testid=pause-menu]'), stop: q('[data-testid=stopped-screen]'), okna: ['.dialogue', '.shop', '.cscreen', '[data-testid=phone]', '.phone', '.metro--map', '.wait', '.breach', '.end-screen', '.debrief', '[data-testid=title-screen]'].filter(q), steruje: se.inControl, biegnie: se.running, blok: window.ui.getState().controlBlocked, fokus: a === document.body ? 'body' : `${a.tagName}.${a.className}`, toasty: [...document.querySelectorAll('.toast__title')].map((e) => e.textContent), broken: se.loop.broken, dz: document.getElementById('ui-root').childElementCount }; };
});
const stan = async (n) => console.log(n, JSON.stringify(await page.evaluate(() => window.stan())), '|', [...new Set(bledy.splice(0))].join(' ; ') || 'bez błędów');
await wejdz(); await pomoc(); await stan('start');
const zepsuj = (pole, ms) => page.evaluate(([pole, ms]) => { const old = window.ui.getState()[pole]; const zl = window.zly(pole); window.ui.setState({ [pole]: zl }); if (ms) setTimeout(() => { if (window.ui.getState()[pole] === zl) window.ui.setState({ [pole]: old }); }, ms); }, [pole, ms]);
const auto = () => page.evaluate(async () => (await window.__seki.session.c.saves.deps.persistence.store.get('auto')) ?? null);
export { page, stan, zepsuj, auto, wejdz, pomoc, bledy, b, s, tryb, S };
