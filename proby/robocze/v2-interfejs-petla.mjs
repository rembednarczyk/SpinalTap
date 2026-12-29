// wskaźnik myszy a okno, które pada od razu przy otwarciu, i pauza padająca na stałe: pętla? 
process.argv[2] = 'mysz';
const { page, stan, zepsuj, bledy, b, s, S, wejdz, pomoc } = await import('./v2-interfejs-s1.mjs');
await page.evaluate(() => { window.licz = { prosby: 0, zmiany: 0, pauzy: 0, partie: [] }; const o = HTMLElement.prototype.requestPointerLock; HTMLElement.prototype.requestPointerLock = function (...a) { window.licz.prosby++; return o.apply(this, a); };
  document.addEventListener('pointerlockchange', () => window.licz.zmiany++);
  const set = window.ui.setState; window.stale = {}; window.ui.setState = (p, ...a) => { const n = typeof p === 'function' ? p(window.ui.getState()) : p; if (n.screen === 'paused') window.licz.pauzy++; return set({ ...n, ...window.stale }, ...a); }; });
const trwale = (pola) => page.evaluate((pola) => { window.kopia = Object.fromEntries(pola.map((p) => [p, window.ui.getState()[p]])); window.stale = Object.fromEntries(pola.map((p) => [p, window.zly(p)])); window.ui.setState({}); }, pola);
const napraw = () => page.evaluate(() => { window.stale = {}; window.ui.setState(window.kopia); });
const st = async (n) => { const r = await page.evaluate(() => { const x = window.stan(); return { ekran: x.ekran, pauza: x.pauza, steruje: x.steruje, okna: x.okna, hud: x.hud, toasty: x.toasty, lock: !!document.pointerLockElement, ...window.licz }; }); console.log(n, JSON.stringify(r), '|', [...new Set(bledy.splice(0))].join(' ; ')); };
await page.mouse.click(480, 270); await page.waitForTimeout(600); await st('wskaźnik w grze');
await trwale(['inventory']);
for (let i = 1; i <= 3; i++) { await page.keyboard.press('KeyI'); await page.waitForTimeout(900); await st(`plecak padający na stałe, I nr ${i}`); if (await page.evaluate(() => window.__seki.session.screen === 'paused')) { await page.keyboard.press('KeyP'); await page.waitForTimeout(600); await st('  P z pauzy'); } }
await napraw(); await page.waitForTimeout(1200);
await page.mouse.click(480, 270); await page.waitForTimeout(500); await st('po naprawie');
await trwale(['controls']); await page.waitForTimeout(300); await page.keyboard.press('KeyP');
for (const t of [500, 1500, 3000]) { await page.waitForTimeout(t); await st(`pauza na stałe, P, +${t} ms`); }
await page.evaluate(() => document.exitPointerLock()); for (const t of [500, 2000]) { await page.waitForTimeout(t); await st(`pauza na stałe, utrata wskaźnika, +${t} ms`); }
await napraw(); await page.waitForTimeout(500); if (await page.evaluate(() => window.__seki.session.screen === 'playing')) await page.keyboard.press('KeyP'); await page.waitForTimeout(600); await st('pauza po naprawie');
await b.close(); s.stop();
