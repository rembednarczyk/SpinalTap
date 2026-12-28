// G-2191 w Chromium: komunikat o nowej mapie z okien z własnymi strzałkami. node … <dist>
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const [dist] = process.argv.slice(2);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.log('[błąd]', e.message));
await page.addInitScript((p) => { window.PAD = p; window.padB = Array(17).fill(false); const g = () => ({ id: 'x', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: window.padB.map((b) => ({ pressed: b, touched: b, value: b ? 1 : 0 })) }); navigator.getGamepads = () => [g(), null, null, null]; }, !!process.env.PAD);
await page.goto(`${s.url}?seed=3&crowd=off&traffic=off&quality=low&models=off&audio=off`);
await page.waitForSelector('[data-testid="title-screen"] button', { timeout: 200000 });
await page.evaluate(() => window.__seki.session.newGame());
await page.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 200000, polling: 500 });
await page.evaluate(() => { const k = window.__seki; if (!window.PAD) k.setPaused(true); k.step(30); window.ui = k.session.loop.deps.ui; window.kliki = 0; window.ui.setState({ mapUpdated: true }); });
await page.waitForTimeout(300);
await page.evaluate(() => document.querySelector('.map-updated button').addEventListener('click', (e) => { e.stopImmediatePropagation(); window.kliki++; }, true));
const c = 'window.__seki.session.c';
const okna = { rozmowa: [`${c}.dialogue.open('fixer')`, 'ArrowLeft'], kiosk: [`${c}.metro.open('doki', false)`, 'ArrowUp'], przejazd: [`window.__seki.session.bus.emit('MetroDeparted', { from: 'doki', to: 'kanal', seconds: 30 })`, 'ArrowUp'], czekanie: [`${c}.wait.openWait()`, 'ArrowUp'], koniec: [`(ui.setState({ endScreen: { acts: [], choices: [], level: 3, contracts: 1, memories: 1 } }), ${c}.endScreen.open = true)`, 'ArrowUp'] };
for (const [n, [otworz, w]] of Object.entries(okna)) {
  if (process.env.TYLKO && !process.env.TYLKO.split(',').includes(n)) continue;
  await page.evaluate(otworz); await page.waitForTimeout(400);
  const migawka = (g) => page.evaluate((g) => { const u = ui.getState(); const a = document.activeElement; return g + ' ' + JSON.stringify({ blocked: u.controlBlocked, screen: u.screen, wait: !!u.wait, end: !!u.endScreen, ride: !!u.metroRide, dlg: !!u.dialogue, toasty: u.toasts.map((t) => t.title?.key ?? t.title), fokus: a.className + '|' + a.textContent.slice(0, 20), w: a.closest('[data-testid]')?.dataset.testid, slady: window.slady.splice(0) }); }, g);
  await page.evaluate(() => { if (window.slady) return; window.slady = []; window.addEventListener('keydown', (e) => window.slady.push(`${e.code}${e.isTrusted ? '' : '*'}`), true); document.addEventListener('click', (e) => window.slady.push(`klik ${e.detail} ${e.isTrusted} ${e.target.textContent.slice(0, 12)}`), true); });
  console.log(await migawka('otwarte'));
  const naKom = () => page.evaluate(() => document.activeElement === document.querySelector('.map-updated button'));
  let ile = 0; while (!(await naKom()) && ile < 30) { await page.keyboard.press(w); ile++; }
  const doszlo = await naKom(); const przed = await page.evaluate(() => window.kliki);
  console.log(await migawka('na komunikacie'));
  await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  console.log(await migawka('po Enter'));
  if (process.env.PAD) { await page.evaluate(() => { window.padB[0] = true; }); await page.waitForTimeout(700); await page.evaluate(() => { window.padB[0] = false; }); await page.waitForTimeout(500); }
  else await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })));
  console.log(await migawka('po Enter pada'));
  const kliki = (await page.evaluate(() => window.kliki)) - przed;
  const otwarte = await page.evaluate(() => { const u = ui.getState(); return !!(u.dialogue || u.metroMap || u.metroRide || u.wait || u.endScreen); });
  await page.keyboard.press('ArrowDown');
  console.log(n, `${w} x${ile}, doszło ${doszlo}, Enter klawiatury i pada: ${kliki} naciśnięcia, okno dalej otwarte ${otwarte}, w dół oddaje ${!(await naKom())}`);
  await page.evaluate(() => { const k = window.__seki.session.c; k.dialogue.closeSilently(); k.metro.closeSilently(); k.metro.reset(); k.wait.closeSilently(); k.endScreen.closeSilently(); k.focus.settle(); });
  await page.waitForTimeout(200);
}
await b.close(); s.stop();
