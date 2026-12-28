process.argv[2] = 'mysz';
const { page, stan, zepsuj, bledy, auto, b, s, S, wejdz, pomoc } = await import('./v-interfejs-s1.mjs');
const poz0 = 0;
// zapis w klatce pierwszego błędu
await page.evaluate(() => { const se = window.__seki.session, l = se.loop, r = l.render.bind(l), d = se.c.saves, w = d.write.bind(d); window.zap = []; d.write = (slot) => { window.zap.push({ slot, wn: se.sim.session.interior, lost: se.pictureLost, stop: window.ui.getState().stopped !== null, tick: se.sim.tick }); return w(slot); }; window.pierwszy = null; l.render = (a) => { if (window.psuj && se.sim.session.interior === 'clinic') { window.pierwszy ??= se.sim.tick; throw new Error('próba: obraz wnętrza'); } return r(a); }; });
const poz = await page.evaluate(() => { const p = window.__seki.session.sim.player().position, o = { ...p }; p.x += 40; p.y += 0.2; return o; });
// 61 s gry bez zapisu, przeskoczone krokami; potem powrót do wnętrza
await page.evaluate(() => { window.__seki.setPaused(true); for (let i = 0; i < 40; i++) window.__seki.step(100); window.__seki.setPaused(false); }); await page.waitForTimeout(1500); console.log('zapisy przed wejściem', JSON.stringify(await page.evaluate(() => window.zap)));
await page.evaluate((p) => { window.zap = []; window.psuj = true; Object.assign(window.__seki.session.sim.player().position, p); }, poz);
await page.waitForSelector('[data-testid=stopped-screen]', { timeout: 60000 }).catch(() => console.log('bez zatrzymania')); console.log('zapisy od wejścia', JSON.stringify(await page.evaluate(() => ({ zap: window.zap, pierwszy: window.pierwszy, kon: window.__seki.session.sim.tick })))); await stan('zatrzymana');
const rec = await auto(); const poAuto = await page.evaluate(() => window.__seki.session.sim.session.interior);
await page.reload(); await page.waitForSelector('[data-testid="title-screen"] button', { timeout: 200000 }); await page.waitForTimeout(1500);
await page.evaluate(() => window.__seki.session.saves.loadAsync('auto')); await page.waitForFunction(() => window.__seki.state().screen === 'playing', null, { timeout: 200000, polling: 500 }); console.log('wczytany autozapis: wnętrze', await page.evaluate(() => JSON.stringify({ wn: window.__seki.session.sim.session.interior, tick: window.__seki.session.sim.tick })));
await b.close(); s.stop();