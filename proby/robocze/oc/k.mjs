import { serwer } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { writeFileSync } from 'node:fs';
const out = process.argv[2], dist = '/tmp/claude-0/s/999399459739/scratchpad/0132-e7/dist-po';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('playwright');
const s = await serwer(dist), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const start = async (par) => {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } }); page.setDefaultTimeout(300000);
  page.on('pageerror', (e) => console.log('[err]', e.message));
  await page.goto(`${s.url}?seed=3&wake=on&weather=clear&crowd=off&traffic=off&${par}`);
  await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
  await page.waitForFunction(() => window.__seki?.state().screen === 'playing');
  await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1); });
  const krok = (n) => page.evaluate((n) => window.__seki.step(n), n);
  const osiadl = () => page.evaluate(async () => { const s = window.__seki, od = s.frames(); while (!(s.frames() > od + 1 && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(() => r())); });
  await osiadl();
  for (let i = 0; ; i += 15) { if (i > 2400) throw new Error('brak rozmowy'); await krok(15); if (await page.evaluate(() => window.__seki.state().dialogue)) break; }
  const next = async () => { await page.evaluate(() => document.querySelector('[data-testid="dialogue-next"]')?.click()); await krok(4); };
  const biegnij = async (n) => { for (let i = 0; i < n; i += 6) { await krok(6); if (i % 60 === 0) await osiadl(); } };
  const kadr = async (n, d, bok, y, c) => {
    const m = await page.evaluate(([d, bok, y, c]) => { const e = window.__seki.session.sim.world.entities.find((e) => e.key === 'mori'), p = e.position, a = e.yaw + bok; window.__seki.view({ x: p.x + Math.sin(a) * d, y: p.y + y, z: p.z + Math.cos(a) * d }, { x: p.x, y: p.y + c, z: p.z }); return { a: e.activity, yaw: e.yaw, x: p.x, z: p.z, dlg: window.__seki.state().dialogue }; }, [d, bok, y, c]);
    await krok(1);
    const png = await page.evaluate(async () => { const s = window.__seki, od = s.frames(); while (!(s.frames() > od + 1 && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); });
    writeFileSync(`${out}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); console.log(n, JSON.stringify(m));
  };
  return { page, krok, next, biegnij, kadr };
};
{ const g = await start('look=full');
  await g.next(); await g.next(); await g.biegnij(600);
  await g.kadr('A-po-slowie', 0.75, 0.15, 1.58, 1.55);
  await g.kadr('B-stopy-rozmowa', 1.1, 0.6, 0.35, 0.1);
  for (let i = 0; i < 80 && await g.page.evaluate(() => window.__seki.state().dialogue); i++) { await g.next(); await g.page.evaluate(() => { if (document.querySelector('[data-testid="dialogue-next"]')) return; const x = document.querySelector('[data-testid^="dialogue-choice"], [data-testid^="choice"], [data-testid*="dialogue"] button'); x?.click(); }); await g.krok(4); }
  console.log('koniec rozmowy', await g.page.evaluate(() => !window.__seki.state().dialogue));
  await g.biegnij(240);
  await g.page.evaluate(() => { const s = window.__seki, e = s.session.sim.world.entities.find((e) => e.key === 'mori'); if (!e.activity) s.activity(e.id, 'terminal'); }); await g.biegnij(120);
  await g.kadr('C-terminal', 2.3, 0.9, 1.3, 0.85);
  await g.kadr('D-stopy-terminal', 1.1, 0.9, 0.35, 0.1);
  await g.page.close(); }
{ const g = await start('x=1'); await g.next(); await g.biegnij(60);
  await g.kadr('E-bez-full', 1.7, 0.3, 1.35, 1.0);
  await g.kadr('F-bez-full-twarz', 0.75, -0.5, 1.58, 1.52); }
await b.close(); s.stop(); process.exit(0);
