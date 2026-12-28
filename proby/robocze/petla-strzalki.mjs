// G-2182 w Chromium: strzałki do komunikatu o nowej mapie w prawdziwym układzie (komunikat wstawiony do DOM jak w map-updated.tsx).
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { serwer } from './pm/lib.mjs';
const [dist] = process.argv.slice(2);
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer(dist);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
for (const [w, h] of [[1280, 720], [740, 360]]) {
  const page = await b.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${s.url}?seed=3&crowd=off&traffic=off&quality=low&models=off&audio=off`);
  await page.waitForSelector('[data-testid="title-screen"] button', { timeout: 200000 });
  const proba = (nazwa) => page.evaluate((nazwa) => {
    document.querySelector('.map-updated')?.remove();
    const n = document.createElement('div'); n.className = 'map-updated'; n.dataset.overWindows = ''; n.innerHTML = '<p>The city map has been updated. Save your game and reload the page.</p><button type="button" class="menu__item">Reload</button>';
    document.getElementById('ui-root').append(n);
    const cel = n.querySelector('button'); let kliki = 0; cel.onclick = () => kliki++;
    const k = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { key: code, code, bubbles: true, cancelable: true }));
    document.activeElement?.blur();
    k('ArrowDown'); const start = document.activeElement.textContent;
    let ile = 0; while (document.activeElement !== cel && ile < 40) { k('ArrowUp'); ile++; }
    const doszlo = document.activeElement === cel; k('Enter'); k('ArrowDown');
    return `${nazwa}: start „${start}”, w górę ${ile}, doszło ${doszlo}, kliki ${kliki}, z powrotem „${document.activeElement.textContent.slice(0, 30)}”`;
  }, nazwa);
  console.log(w, await proba('tytuł'));
  await page.evaluate(() => window.__seki.session?.newGame?.());
  await page.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 200000, polling: 500 });
  await page.evaluate(() => window.__seki.session.pause()); await page.waitForTimeout(500);
  console.log(w, await proba('pauza'));
  await page.evaluate(() => { window.__seki.session.resume(); window.__seki.session.intents.openPhone(); }); await page.waitForTimeout(500);
  console.log(w, await proba('telefon'));
  await page.close();
}
await b.close(); s.stop();
