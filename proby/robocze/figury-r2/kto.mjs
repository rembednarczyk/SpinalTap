import { serwer } from '../pm/lib.mjs';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer('/tmp/claude-0/s/999399459739/scratchpad/figury-r2/dist-ramy');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 806, height: 271 } });
page.on('pageerror', (e) => console.log('błąd', e.message));
await page.goto(`${s.url}?seed=3&quality=high&weather=rain&audio=off`);
await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1, { toggleCamera: true }); });
const klatki = (n) => page.evaluate(async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(() => r())); }, n);
for (const [nazwa, godzina, x, z] of [['Rynek, tłum', 17, 531, -53]]) {
  await page.evaluate(async ({ godzina, x, z }) => { const s = window.__seki; s.jump({ clock: { seconds: godzina * 3600 } }); await s.tilesAt(x, z); s.teleport(x, z, Math.PI / 2); s.step(60); }, { godzina, x, z });
  const suma = { przed: [0, 0, 0], po: [0, 0, 0] };
  for (const i of [2, 4, 5, 6]) {
    const yaw = (i * Math.PI) / 4;
    await page.evaluate(({ x, z, yaw }) => { const s = window.__seki; s.teleport(x, z, yaw); s.step(3); }, { x, z, yaw });
    await page.waitForFunction(() => window.__seki.modelsLoading() === 0 && window.__seki.citySettled(), null, { timeout: 120000 });
    await klatki(6);
    const w = {};
    const E = { body: [.05, .1, .85], head: [.05, .08, .165], hair: [.25, .2, .35] }, W = { body: [.45, .45, 1.15], head: [.25, .2, .35], hair: [.25, .2, .35] };
    if (i === 9) for (const [n, f] of await page.evaluate(() => __figury())) console.log(n, JSON.stringify(f));
    const ust = async (e, w, t = 0) => { await page.evaluate(([e, w]) => { for (const x of ['body', 'head', 'hair']) { __zapas(x, 'easy', ...(e[x] ?? [0, 0, 0])); __zapas(x, 'wide', ...(w[x] ?? [0, 0, 0])); } }, [e, w]); if (t) await page.evaluate((t) => __tyl(t), t); await klatki(3); const zdj = await page.evaluate(() => [__czynne().filter((x) => /^e\d+-/.test(x)), __seki.perf().activeMeshes]); if (t) await page.evaluate((t) => __tyl(-t), t); return zdj; };
    const [bez, n0] = await ust({}, {});
    for (const [n, e, w2, t] of [['całość', E, {}, 0], ['tył .85', { body: [.05, .1, .85, .85] }, {}, 0], ['tył .7', { body: [.05, .1, .85, .7] }, {}, 0], ['tył .6', { body: [.05, .1, .85, .6] }, {}, 0], ['tył .55', { body: [.05, .1, .85, .55] }, {}, 0], ['tył .5', { body: [.05, .1, .85, .5] }, {}, 0], ['tył .45', { body: [.05, .1, .85, .45] }, {}, 0]]) {
      const [a, m] = await ust(e, w2, t); const g = {}; for (const x of a.filter((x) => !bez.includes(x))) { const k = x.match(/^e\d+/)[0] + ' ' + x.replace(/^e\d+-(m-|v-)?/, '').replace(/_primitive\d+/, ''); g[k] = (g[k] ?? 0) + 1; }
      console.log(i, n0, '->', m, n, JSON.stringify(g));
    }
  }
}
await b.close(); s.stop();
