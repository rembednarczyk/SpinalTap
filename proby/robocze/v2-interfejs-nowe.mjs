process.argv[2] = 'mysz';
const { page, stan, zepsuj, auto, bledy, b, s, S, wejdz, pomoc } = await import('./v2-interfejs-s1.mjs');
const blok = () => page.evaluate(() => `wskaźnik zablokowany: ${!!document.pointerLockElement}, prośby: ${window.prosby}`);
const st = async (n) => { await stan(n); console.log('   ', await blok()); };
await page.evaluate(() => { window.prosby = 0; const o = HTMLElement.prototype.requestPointerLock; HTMLElement.prototype.requestPointerLock = function (...a) { window.prosby++; return o.apply(this, a); };
  const set = window.ui.setState; window.stale = {}; window.ui.setState = (p, ...a) => set({ ...(typeof p === 'function' ? p(window.ui.getState()) : p), ...window.stale }, ...a); });
const trwale = (pola) => page.evaluate((pola) => { window.stale = Object.fromEntries(pola.map((p) => [p, window.zly(p)])); window.ui.setState({}); }, pola);
const napraw = (stan) => page.evaluate((stan) => { window.stale = {}; window.ui.setState(stan); }, stan);
await page.mouse.click(480, 270); await page.waitForTimeout(600); await st('po kliknięciu w grę');
const okna = {
  lup: ["(c,se)=>{const sim=se.sim,l=sim.domain.loot;sim.holder.domain={...sim.domain,loot:{...l,containers:[...l.containers,{key:'bag',position:sim.player().position,chunk:'',expiresAtTick:1e9,lines:[{kind:'stack',item:'medkit',qty:1}]}]}};c.loot.open('bag')}", 'loot'],
  sklep: ["(c)=>c.shop.open('clinic','mori')", 'reputation'],
  mapa: ["(c,se)=>se.intents.openCharacterScreen('map')", 'characterTab'],
  czekanie: ['(c)=>c.wait.openWait()', 'wait'],
  przejazd: ["(c,se)=>se.bus.emit('MetroDeparted',{from:'doki',to:'kanal',seconds:4})", 'metroRide'],
  koniec: ["(c,se)=>{se.sim.enqueue({type:'set-flag',flag:'seen:'+'x'});c.endScreen.open=true;window.ui.setState({endScreen:window.zly('end')});c.focus.panel()}", null],
};
for (const [n, [f, pole]] of Object.entries(okna)) {
  await page.evaluate((f) => (0, eval)(f)(window.__seki.session.c, window.__seki.session), f); await page.waitForTimeout(500);
  if (pole) { await st(`[${n}] otwarte`); await zepsuj(pole, 150); }
  await page.waitForTimeout(900); await st(`[${n}] po błędzie`); await page.waitForTimeout(n === 'przejazd' ? 5000 : 800); if (n === 'przejazd') await st('[przejazd] po dojeździe');
}
// Pauza pod wskaźnikiem, padła w środku
await page.mouse.click(480, 270); await page.waitForTimeout(500); await page.evaluate(() => document.exitPointerLock()); await page.waitForTimeout(700); await st('[pauza] po utracie wskaźnika');
await trwale(['waitBlocked']); await page.waitForTimeout(1500); await st('[pauza] pada na stałe'); const p0 = await page.evaluate(() => window.prosby); await page.waitForTimeout(3000); console.log('prośby o wskaźnik w 3 s spokoju:', (await page.evaluate(() => window.prosby)) - p0);
await napraw({ waitBlocked: null }); await page.waitForTimeout(400); if (await page.evaluate(() => window.__seki.session.screen === 'paused')) await page.keyboard.press('KeyP');
// HUD, komunikaty i radio na stałe naraz; liczba prób
await page.evaluate(() => { window.odczyty = 0; });
await trwale(['buffs', 'toasts']); await page.waitForTimeout(6000); await st('[HUD+komunikaty na stałe] 6 s'); const l0 = await page.evaluate(() => performance.now()); await page.keyboard.press('KeyP'); await page.waitForTimeout(500); await st('[HUD+komunikaty] P'); await page.keyboard.press('ArrowDown'); await st('[HUD+komunikaty] dół'); await page.screenshot({ path: S + 'v2-interfejs-m1.png' }); await page.keyboard.press('KeyP'); await page.waitForTimeout(300);
await page.evaluate(() => { window.__seki.session.loop.render = () => { throw new Error('próba: obraz'); }; }); await page.waitForSelector('[data-testid=stopped-screen]', { timeout: 60000 }); await page.waitForTimeout(500); await st('[HUD+komunikaty] zatrzymana gra'); await page.screenshot({ path: S + 'v2-interfejs-m2.png' });
const nav = page.waitForEvent('framenavigated', { timeout: 15000 }).then(() => 'przeładowana', () => 'NIE'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); console.log('Enter na Przeładuj:', await nav);
// Śmierć
await page.waitForSelector('[data-testid="title-screen"] button', { timeout: 200000 }); await wejdz(); await pomoc();
await page.evaluate(() => { const set = window.ui.setState; window.stale = {}; window.ui.setState = (p, ...a) => set({ ...(typeof p === 'function' ? p(window.ui.getState()) : p), ...window.stale }, ...a); window.prosby = 0; });
await trwale(['difficulty']); await page.evaluate(() => window.__seki.session.flow.deps.screen.set('dead')); await page.waitForTimeout(500); await stan('[śmierć] 0,5 s'); await page.waitForTimeout(4500); await stan('[śmierć] 5 s');
const nav2 = page.waitForEvent('framenavigated', { timeout: 15000 }).then(() => 'przeładowana', () => 'NIE'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); console.log('[śmierć] Enter:', await nav2);
await b.close(); s.stop();
