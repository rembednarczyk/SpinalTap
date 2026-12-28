import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const [dist] = process.argv.slice(2);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const KARTA = { contractId: 'x', title: 'Delivery', fixer: 'Kaito', badges: [{ id: 'ghost', earned: true, style: true }, { id: 'clean', earned: false, style: false }], rank: 'A', reward: 500, bonus: 50, styleBonus: 25, seconds: 222 };
for (const touch of [false, true]) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage(); page.on('pageerror', (e) => console.log('  [pageerror]', e.message));
  await page.goto(`${s.url}?seed=11&crowd=off&traffic=off&quality=low&models=off&audio=off`);
  await page.waitForSelector('[data-testid="title-screen"] button', { timeout: 200000 });
  await page.evaluate(() => window.__seki.session.newGame());
  await page.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 200000, polling: 300 }); await page.waitForTimeout(2500);
  await page.evaluate(() => window.__seki.session.c.dialogue.open('fixer')); await page.waitForTimeout(600);
  for (const [w, h] of [[1280, 720], [1024, 600], [932, 430], [844, 390], [740, 360], [667, 375]]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400);
    const r = await page.evaluate(async (K) => {
      const ui = window.__seki.session.loop.deps.ui; ui.setState({ debrief: null }); await new Promise((r) => setTimeout(r, 150)); document.activeElement?.blur(); ui.setState({ debrief: K }); await new Promise((r) => setTimeout(r, 250));
      const c = document.querySelector('[data-testid="debrief"]'), body = c.querySelector('.debrief__body'), btn = c.querySelector('button');
      let n = 0; const slad = [];
      while (document.activeElement !== btn && n < 40) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', bubbles: true, cancelable: true })); n++; if (n < 6) slad.push((document.activeElement.className || document.activeElement.tagName) + '@' + Math.round(body.scrollTop)); await new Promise((r) => setTimeout(r, 20)); }
      const q = btn?.getBoundingClientRect(), z = c.getBoundingClientRect();
      return { doszło: document.activeElement === btn ? n : 'NIE', treść: `${body.clientHeight}/${body.scrollHeight}`, karta: [z.y, z.height].map(Math.round).join('+'), przycisk: q ? [q.y, q.width, q.height].map(Math.round).join('/') : 'brak', slad: slad.join(' ') };
    }, KARTA);
    console.log(touch ? 'dotyk' : 'mysz', `${w}x${h}`, JSON.stringify(r));
    if (h === 360 || h === 390) await page.screenshot({ path: `v-petla-karta-${touch ? 'd' : 'm'}-${h}.png` });
  }
  await ctx.close();
}
await b.close(); s.stop();
