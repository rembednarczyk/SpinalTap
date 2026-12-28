// G-2191: karta rozliczenia w niskim oknie z myszą. node interfejs-karta.mjs <dist> <prefiks> [plik.css]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const [dist, pre, css] = process.argv.slice(2);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 667, height: 375 } });
page.on('pageerror', (e) => console.log('[błąd]', e.message));
await page.goto(`${s.url}?seed=3&crowd=off&traffic=off&quality=low&models=off&audio=off`);
await page.waitForSelector('[data-testid="title-screen"] button', { timeout: 200000 });
await page.evaluate(() => window.__seki.session.newGame());
await page.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 200000, polling: 500 });
if (css) await page.addStyleTag({ content: readFileSync(css, 'utf8') });
await page.evaluate(() => { const k = window.__seki; k.setPaused(true); k.step(60); const ui = k.session.loop.deps.ui; ui.setState({ toasts: [] });
  window.karta = () => ui.setState({ debrief: { contractId: 'c1', title: 'Kradzież danych', fixer: 'Kaito', rank: 'B', reward: 600, bonus: 120, styleBonus: 80, seconds: 95, badges: ['ghost','no_alarm','clean','untouched','swift','netrunner'].map((id, i) => ({ id, earned: i % 2 === 0, style: i === 2 })), deductions: [], variation: { labels: ['Noc', 'Deszcz'], twist: 'Drugi strażnik' } } }); });
for (const tryb of ['rozmowa', 'gra', 'metro'])
for (const [w, h] of [[667, 375], [740, 360], [844, 390], ...(process.env.WIECEJ ? [[1280, 720], [1024, 500], [1024, 501]] : [])]) {
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate((tryb) => { const c = window.__seki.session.c, ui = window.__seki.session.loop.deps.ui; ui.setState({ debrief: null }); c.dialogue.closeSilently(); c.metro.reset(); c.focus.settle();
    if (tryb === 'rozmowa') c.dialogue.open('fixer'); if (tryb === 'metro') window.__seki.session.bus.emit('MetroDeparted', { from: 'doki', to: 'kanal', seconds: 30 }); window.__seki.session.syncHud(); window.karta(); }, tryb);
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const q = (x) => document.querySelector(x), box = (e) => e.getBoundingClientRect();
    const d = box(q('.debrief')), body = q('.debrief__body'), z = q('.debrief__close'), c = box(z);
    const hit = document.elementFromPoint(c.left + c.width / 2, c.bottom - 3) === z && document.elementFromPoint(c.left + c.width / 2, c.top + 3) === z;
    document.activeElement?.blur();
    let n = 0; while (document.activeElement !== z && n < 40) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', bubbles: true, cancelable: true })); n++; }
    const kon = document.activeElement === z;
    const r = (e) => `${Math.round(e.left)},${Math.round(e.top)} ${Math.round(e.width)}x${Math.round(e.height)}`;
    const nad = ['.hud__objective', '.hud__wallet', '.hud__clock', '.hud__identity', '.weapon-strip', '.minimap', '.metro-ride__panel'].filter((x) => { const e = q(x); if (!e) return false; const a = box(e); return a.width > 0 && a.left < d.right && d.left < a.right && a.top < d.bottom && d.top < a.bottom; });
    body.scrollTop = 0;
    return `karta ${r(d)} | treść ${body.clientHeight} z ${body.scrollHeight} | przycisk ${r(c)} cały ${c.bottom <= d.bottom + 0.5 && hit} | strzałki ${n} doszły ${kon} | na: ${nad}`;
  });
  console.log(tryb, w, h, r);
  await page.evaluate(() => { const ui = window.__seki.session.loop.deps.ui; ui.setState({ toasts: [{ id: 9, kind: 'system', title: 'Autosaved', text: 'x' }] }); }); await page.waitForTimeout(100); console.log('  komunikat', await page.evaluate(() => { const r = document.querySelector('.toast').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); })); await page.evaluate(() => {}); if (h < 400) await page.screenshot({ path: `${process.env.OUT ?? new URL('./pm/interfejs/', import.meta.url).pathname}${pre}-${tryb}-${w}x${h}.png` });
}
await b.close(); s.stop();
