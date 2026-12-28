process.argv[2] = 'mysz';
const { page, stan, zepsuj, bledy, b, s, S, wejdz, pomoc } = await import('./v-interfejs-s1.mjs');
const c = (f) => page.evaluate((f) => (0, eval)(f)(window.__seki.session.c, window.__seki.session, window.ui), f);
const okno = async (nazwa, otworz, pole, ms = 100) => { await page.waitForTimeout(600); await c(otworz); await page.waitForTimeout(500); await stan(`[${nazwa}] otwarte`); await zepsuj(pole, ms); await page.waitForTimeout(700); await stan(`[${nazwa}] po błędzie`); await page.waitForTimeout(1200); await c(otworz); await page.waitForTimeout(500); await stan(`[${nazwa}] drugie otwarcie`); for (let i = 0; i < 6 && !(await page.evaluate(() => window.__seki.session.inControl)); i++) { await page.keyboard.press(nazwa === 'rozmowa' ? 'Enter' : 'Escape'); await page.waitForTimeout(400); } await stan(`[${nazwa}] zamknięte`); if (nazwa === 'rozmowa') await c('(c)=>c.dialogue.closeDialogue()'); await page.evaluate(() => { const se = window.__seki.session; if (se.screen === 'paused') se.resume(); }); };
const tylko = process.argv[3];
await okno('telefon', '(c)=>c.phone.openPhone()', 'phone');
await okno('czekanie', '(c)=>c.wait.openWait()', 'wait');
await okno('rozmowa', "(c)=>c.dialogue.open('fixer')", 'dialogue');
await okno('włamanie', "(c)=>c.hack.openBreach('t1')", 'breach');
await okno('kiosk', "(c)=>c.metro.open('doki', false)", 'metroMap');
await okno('dziennik', "(c,se)=>se.intents.openCharacterScreen('journal')", 'quests');
await okno('postać', "(c,se)=>se.intents.openCharacterScreen('character')", 'attributes');
// Pauza: zapisy psute na zakładce, potem na stałe
await page.keyboard.press('KeyP'); await page.waitForTimeout(500); await stan('[pauza] P'); await page.locator('[data-testid=pause-menu] .menu__item').nth(2).click(); await page.waitForTimeout(300);
await zepsuj('slots', 200); await page.waitForTimeout(700); await stan('[pauza] zapisy padły'); await page.keyboard.press('KeyP'); await page.waitForTimeout(500); await stan('[pauza] P znowu'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await stan('[pauza] 2x dół'); await page.keyboard.press('KeyP'); await page.waitForTimeout(300);
await page.evaluate(() => { window.ui.setState({ waitBlocked: window.zly('waitBlocked') }); }); for (let i = 0; i < 3; i++) { await page.keyboard.press('KeyP'); await page.waitForTimeout(500); } await stan('[pauza] na stałe, 3x P');
await page.evaluate(() => window.ui.setState({ waitBlocked: null }));
// Tytuł na stałe
await page.evaluate(() => window.__seki.session.quitToTitle()); await page.waitForTimeout(800); await stan('[tytuł]'); await zepsuj('slots'); await page.waitForTimeout(1500); await stan('[tytuł] 1,5 s'); await page.waitForTimeout(3500); await stan('[tytuł] 5 s'); await page.screenshot({ path: S + 'v-interfejs-m1.png' });
const nav = page.waitForEvent('framenavigated', { timeout: 15000 }).then(() => 'przeładowana', () => 'NIE'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); console.log('[tytuł] Enter:', await nav);
await b.close(); s.stop();
