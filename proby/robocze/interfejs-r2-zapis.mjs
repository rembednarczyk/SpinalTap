// autozapis: ukrycie, polecenie w połowie, nowa gra, wejście do wnętrza w klatce pierwszego błędu
process.argv[2] = 'mysz';
const { page, stan, zepsuj, auto, bledy, b, s, S, wejdz, pomoc } = await import('./interfejs-r2-s1.mjs');
const skrot = (r) => r === null ? null : `${r.length}:${[...r].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)}`;
const A = async () => skrot(await auto());
const ukryj = async () => { await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); }); await page.waitForTimeout(1200); };
await page.waitForTimeout(3000); await ukryj(); const a0 = await A(); await page.waitForTimeout(1500); await ukryj(); const a1 = await A(); console.log('zwykłe ukrycie pisze:', a0, a1, a0 !== a1);
await page.evaluate(() => { const se = window.__seki.session, off = se.bus.on('ItemUnequipped', () => { throw new Error('próba: w połowie'); }); se.intents.openCharacterScreen('inventory'); try { se.intents.unequip('torso'); } catch (e) { console.log(e.message); } off(); se.intents.closeCharacterScreen(); });
await page.waitForTimeout(1500); await ukryj(); await page.evaluate(() => window.__seki.session.c.autosave.request('interval')); await page.waitForTimeout(1500); console.log('po przerwanym poleceniu bez zmian:', (await A()) === a1); await stan('po poleceniu');
await wejdz(); await page.waitForTimeout(2500); await ukryj(); const a2 = await A(); console.log('nowa gra pisze:', a2 !== a1, a2);
await page.waitForTimeout(1000); { const x = await A(); await page.evaluate(() => window.__seki.session.c.autosave.request('quest')); await page.waitForTimeout(2000); console.log('prośba w grze pisze po obrazie:', (await A()) !== x); }
// wejście do wnętrza, którego nie da się narysować: obraz pada od pierwszej klatki, w której gra jest w środku
const wn = await page.evaluate(() => { const se = window.__seki.session; return { w: se.sim.session.interior, p: { ...se.sim.player().position } }; }); console.log('wnętrze na starcie', JSON.stringify(wn));
await page.evaluate(() => { const l = window.__seki.session.loop, r = l.render.bind(l); window.wejscie = null; window.__seki.session.bus.on('InteriorEntered', (e) => { window.wejscie = e.interiorId; }); l.render = (a) => { if (window.wejscie) throw new Error('próba: obraz wnętrza'); return r(a); }; });
// na zewnątrz i z powrotem
const poza = await page.evaluate(() => { const p = window.__seki.session.sim.player().position; p.x += 40; p.y += 0.2; return { ...p }; }); await page.waitForTimeout(2500);
const w2 = await page.evaluate(() => ({ i: window.__seki.session.sim.session.interior, s: window.__seki.session.inControl })); await page.evaluate(() => { const k = window.__seki.session.c.autosave; k.savedTick = null; k.pending = null; }); const a3 = await A(); console.log('na zewnątrz', JSON.stringify(w2), a3);
await page.evaluate((p) => { Object.assign(window.__seki.session.sim.player().position, p); }, wn.p);
await page.waitForSelector('[data-testid=stopped-screen]', { timeout: 60000 }).catch(() => console.log('bez zatrzymania')); await page.waitForTimeout(800); const a4 = await A();
console.log('wnętrze', await page.evaluate(() => window.wejscie), 'autozapis nadpisany w klatce pierwszego błędu:', a3 !== a4, a3, a4); await stan('po zatrzymaniu');
await ukryj(); console.log('po ukryciu bez zmian:', (await A()) === a4);
await b.close(); s.stop();
