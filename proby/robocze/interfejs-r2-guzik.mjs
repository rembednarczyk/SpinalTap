process.argv[2] = 'dotyk';
const { page, stan, zepsuj, bledy, b, s, S, wejdz, pomoc } = await import('./interfejs-r2-s1.mjs');
const guziki = () => page.evaluate(() => [...document.querySelectorAll('#ui-root button')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('aria-label') || e.textContent.trim()).join(', '));
const tapPauza = async () => { const g = page.locator('.touch__top button').last(); if (!(await g.count())) return console.log('BRAK przycisku pauzy; przyciski na stronie:', await guziki()); await g.tap(); await page.waitForTimeout(500); };
await zepsuj('phone'); await page.waitForTimeout(6000); await stan('padł'); console.log(await guziki()); await page.screenshot({ path: S + 'pm/interfejs/po-dotyk-pauza-740x360.png' }); await b.close(); s.stop();
