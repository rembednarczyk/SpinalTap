import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const [dist] = process.argv.slice(2);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const KARTA = { contractId: 'x', title: 'Delivery', fixer: 'Kaito', badges: [{ id: 'ghost', earned: true, style: true }, { id: 'clean', earned: false, style: false }], rank: 'A', reward: 500, bonus: 50, styleBonus: 25, seconds: 222 };
for (const [w, h] of [[1280, 720], [740, 360]]) {
  const page = await b.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', (e) => console.log('  [pageerror]', e.message));
  await page.addInitScript(() => { window.__pad = null; Object.defineProperty(navigator, 'getGamepads', { value: () => window.__pad ? [window.__pad] : [] }); });
  await page.goto(`${s.url}?seed=11&crowd=off&traffic=off&quality=low&models=off&audio=off`);
  await page.waitForSelector('[data-testid="title-screen"] button', { timeout: 200000 });
  const pad = (i) => page.evaluate(async (i) => { const mk = (p) => ({ mapping: 'standard', connected: true, index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, k) => ({ pressed: k === p, touched: k === p, value: k === p ? 1 : 0 })) }); window.__pad = mk(-1); await new Promise((r) => setTimeout(r, 120)); window.__pad = mk(i); await new Promise((r) => setTimeout(r, 120)); window.__pad = mk(-1); await new Promise((r) => setTimeout(r, 120)); }, i);
  const set = (o) => page.evaluate((o) => { window.__ui = window.__seki.session.loop.deps.ui; window.__ui.setState(o); }, o);
  const cel = (sel) => page.evaluate((sel) => document.activeElement?.matches?.(sel) ?? false, sel);
  const NOT = '[data-testid="map-updated"] button', KAR = '[data-testid="debrief"] button';
  const idz = async (klaw, sel, max = 30) => { for (let i = 0; i < max; i++) { if (await cel(sel)) return i; if (typeof klaw === 'number') await pad(klaw); else await page.keyboard.press(klaw); } return 'NIE'; };
  await set({ mapUpdated: true });
  await page.evaluate(() => { window.__r = 0; window.__seki.session.intents.reload = () => window.__r++; });
  await page.keyboard.press('ArrowDown'); console.log(w, 'tytuł strzałki', await idz('ArrowUp', NOT));
  await page.keyboard.press('ArrowDown'); console.log(w, ' w dół wraca', !(await cel(NOT)), 'pad', await idz(12, NOT)); await pad(0); console.log(w, ' A', await page.evaluate(() => window.__r));
  await page.evaluate(() => { document.activeElement?.blur(); window.__seki.session.newGame(); });
  await page.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 200000, polling: 300 }); await page.waitForTimeout(2500);
  await set({ mapUpdated: true });
  await page.evaluate(() => window.__seki.session.pause()); await page.waitForTimeout(400);
  await page.keyboard.press('ArrowDown'); console.log(w, 'pauza pad', await idz(12, NOT)); await pad(0); console.log(w, ' A', await page.evaluate(() => window.__r));
  await page.evaluate(() => window.__seki.session.resume()); await page.waitForTimeout(400);
  for (const tab of ['inventory', 'map', 'journal', 'skills']) {
    const jest = await page.evaluate((tab) => { try { window.__seki.session.intents.openCharacterScreen(tab); } catch (e) { return e.message; } return window.__ui.getState().characterTab; }, tab); await page.waitForTimeout(400);
    await page.keyboard.press('ArrowDown'); console.log(w, 'menu postaci', tab, jest, await idz('ArrowUp', NOT));
    await page.evaluate(() => window.__seki.session.intents.closeCharacterScreen()); await page.waitForTimeout(200);
  }
  // karta rozliczenia nad prawdziwą rozmową
  await page.evaluate(() => { document.activeElement?.blur(); const s = window.__seki.session; s.c.dialogue.open('fixer'); }).catch((e) => console.log('  dialog:', e.message.slice(0, 150)));
  await page.waitForTimeout(800);
  await set({ debrief: KARTA }); await page.waitForTimeout(400);
  console.log(w, 'dialog', await page.evaluate(() => ({ d: window.__ui.getState().dialogue !== null, cb: window.__ui.getState().controlBlocked, box: (() => { const r = document.querySelector('[data-testid="debrief"]')?.getBoundingClientRect(); return r && [r.x, r.y, r.width, r.height].map(Math.round); })() })));
  await page.screenshot({ path: `v-petla-karta-${w}.png` });
  console.log(w, ' karta pad w dół', await idz(13, KAR)); await pad(0); await page.waitForTimeout(300); console.log(w, ' A zamknęła', await page.evaluate(() => window.__ui.getState().debrief === null), 'rozmowa trwa', await page.evaluate(() => window.__ui.getState().dialogue !== null));
  await page.close();
}
await b.close(); s.stop();
