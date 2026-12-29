// telefon po stałym błędzie sterowania: zapis z menu, wyjście, wczytanie oddaje sterowanie
process.argv[2] = 'dotyk';
const { page, stan, zepsuj, bledy, b, s, S, wejdz, pomoc } = await import('./v2-interfejs-s1.mjs');
const guziki = () => page.evaluate(() => [...document.querySelectorAll('#ui-root button')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return `${e.getAttribute('aria-label') || e.textContent.trim()} ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`; }).join(' | '));
await page.evaluate(() => { window.telefon = window.ui.getState().phone; });
const g0 = await guziki(); console.log('sprawny:', g0);
// drążek trzymany, gdy pad pada
await page.evaluate(() => { const st = document.querySelector('.touch__stick, .touch__move, [data-testid=touch-stick]'); window.st = st?.className; });
console.log('drążek', await page.evaluate(() => window.st));
await zepsuj('phone'); await page.waitForTimeout(500); console.log('0,5 s:', await guziki()); await page.waitForTimeout(4500); await stan('padł, 5 s'); console.log(await guziki());
const p = page.locator('[data-testid=touch-pause]'); await p.tap(); await page.waitForTimeout(500); await stan('pauza'); console.log(await guziki());
await page.locator('[data-testid=pause-menu] .menu__item').nth(1).tap(); await page.waitForTimeout(500); console.log('2. pozycja:', await guziki());
await page.screenshot({ path: S + 'v2-interfejs-t1.png' });
await page.evaluate(() => window.__seki.session.saves.saveAsync('quick')); await page.waitForTimeout(500);
await page.evaluate(() => { window.ui.setState({ phone: window.telefon }); });
await page.evaluate(() => window.__seki.session.quitToTitle()); await page.waitForTimeout(700); await stan('tytuł');
await page.evaluate(() => window.__seki.session.saves.loadAsync('quick')); await page.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 100000, polling: 500 }); await page.waitForTimeout(700); await stan('po wczytaniu'); console.log('przyciski jak na początku:', (await guziki()) === g0);
await b.close(); s.stop();
