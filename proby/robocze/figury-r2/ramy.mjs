import { serwer } from '../pm/lib.mjs';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { join } from 'node:path';
const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright');
const s = await serwer('/tmp/claude-0/s/999399459739/scratchpad/figury-r2/dist-ramy');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const page = await b.newPage({ viewport: { width: 806, height: 271 } });
page.on('pageerror', (e) => console.log('błąd', e.message)); page.on('crash', () => { console.log('CRASH'); process.exit(3); });
await page.goto(`${s.url}?seed=3&quality=high&crowd=off&weather=rain&audio=off`);
await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === 'playing', null, { timeout: 300000 });
const klatki = (n) => page.evaluate(async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(() => r())); }, n);
// Jak e2e/models.spec.ts.
await page.evaluate(async () => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.jump({}); const [h, m] = s.state().clock.split(':').map(Number); s.wait((20 * 60 - (h * 60 + m) + 1440) % 1440); await s.tilesAt(531, -53); s.teleport(531, -53, Math.PI / 2); s.step(1, { toggleCamera: true }); s.step(30); });
await page.waitForFunction(() => window.__seki.modelsLoading() === 0 && window.__seki.citySettled(), null, { timeout: 200000 }); await klatki(6);
const stan = () => page.evaluate(() => { const p = window.__seki.perf(); return [p.activeMeshes, p.activeTriangles, p.drawCalls]; });
for (const [n, f] of await page.evaluate(() => __figury())) console.log(n, JSON.stringify(f));
const Z = (t) => page.evaluate((t) => { for (const a of t) __zapas(...a); }, t);
const ile = (l) => { const m = new Map(); for (const x of l) m.set(x, (m.get(x) ?? 0) + 1); return m; };
console.log('kod', JSON.stringify(await stan())); const kod = await page.evaluate(() => __czynne());
const K = ['body', 'jacket', 'head', 'parts'];
await Z(K.flatMap((k) => [[k, 'easy', 0, 0, 0], [k, 'wide', 0, 0, 0]])); await klatki(4); const bez = await page.evaluate(() => __czynne()); console.log('bez zapasu', JSON.stringify(await stan()));
const roz = (l) => { const a = ile(l), b0 = ile(bez); return `więcej: ${[...a.keys()].filter((x) => (a.get(x)) > (b0.get(x) ?? 0)).join(', ')} mniej: ${[...b0.keys()].filter((x) => b0.get(x) > (a.get(x) ?? 0)).join(', ')}`; };
console.log('kod', roz(kod));
await Z([['body', 'wide', .45, .45, 1.15], ['jacket', 'wide', .45, .45, 1.15], ['head', 'wide', .25, .2, .35], ['parts', 'wide', 2.9, 2.9, 2.9]]); await klatki(4);
console.log('sam szeroki', JSON.stringify(await stan()), roz(await page.evaluate(() => __czynne())));
for (const [n, body, jacket, head] of JSON.parse(process.argv[2])) {
  await Z([['body', 'easy', ...body], ['jacket', 'easy', ...jacket], ['head', 'easy', ...head]]); await klatki(4);
  console.log(n, JSON.stringify(await stan()), roz(await page.evaluate(() => __czynne())));
}
await b.close(); s.stop();
