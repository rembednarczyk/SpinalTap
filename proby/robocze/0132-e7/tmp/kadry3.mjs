// node kadry.mjs <dist> <out> <tryb: klinika|telefon|film> [parametry]
import { serwer } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, out, tryb, par = 'look=full', od = '0', doo = '999'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(join0())('playwright'); function join0() { return execSync('npm root -g').toString().trim() + '/x.js'; }
const [w, h] = { klinika: [1280, 720], telefon: [1833, 616], film2: [1280, 720], film: [640, 360], daleko: [1280, 720] }[tryb];
const s = await serwer(dist), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const page = await b.newPage({ viewport: { width: w, height: h }, ...(tryb === 'telefon' ? { hasTouch: true, isMobile: true } : {}) });
page.on('pageerror', (e) => console.log('[błąd]', e.message)); page.on('console', (m) => /models\]|shader|WebP/i.test(m.text()) && console.log('[k]', m.text().slice(0, 200)));
page.setDefaultTimeout(300000);
await page.goto(`${s.url}?seed=3&wake=on&weather=clear&crowd=off&traffic=off&${par}`);
await page.evaluate(async () => { for (const n of ['New Game', 'Start']) for (;;) { const g = [...document.querySelectorAll('[data-testid="title-screen"] button')].find((x) => x.textContent?.trim() === n && !x.disabled); if (g) { g.click(); break; } await new Promise((r) => setTimeout(r, 50)); } });
await page.waitForFunction(() => window.__seki?.state().screen === 'playing');
await page.evaluate(() => { const s = window.__seki; s.setPaused(true); s.simClock(true); s.step(1); });
const osiadl = () => page.evaluate(async () => { const s = window.__seki, od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(() => r())); });
const klatka = () => page.evaluate(async () => { const s = window.__seki, od = s.frames(); while (s.frames() <= od) await new Promise((r) => requestAnimationFrame(() => r())); });
const zdj = async (n) => { await osiadl(); await page.screenshot({ path: `${out}/${n}.png` }); console.log(n); };
const krok = (n) => page.evaluate((n) => window.__seki.step(n), n);
const mori = await page.evaluate(() => { const e = window.__seki.session.sim.world.entities.find((e) => e.key === 'mori'); return { p: { ...(e.position ?? e.transform?.position) }, yaw: e.yaw ?? e.transform?.yaw }; });
console.log(JSON.stringify(mori)); await osiadl();
const doRozmowy = async () => { for (let i = 0; i < 2400; i += 15) { await krok(15); if (await page.evaluate(() => window.__seki.state().dialogue)) return i; } throw new Error('brak rozmowy'); };
const cam = async (dist, bok, oczy, cel, patrzy) => { await page.evaluate(([m, dist, bok, oczy, cel]) => { const a = m.yaw + bok; window.__seki.view({ x: m.p.x + Math.sin(a) * dist, y: m.p.y + oczy, z: m.p.z + Math.cos(a) * dist }, { x: m.p.x, y: m.p.y + cel, z: m.p.z }); }, [mori, dist, bok, oczy, cel]); await krok(1); };
if (tryb === 'klinika' || tryb === 'telefon') {
  if (tryb === 'klinika') { await krok(150); await zdj('przebudzenie'); }
  console.log('rozmowa po', await doRozmowy());
  // The narrator first, then Mori twice: the second line is the one of the hearing module.
  for (let i = 0; i < 2; i++) { await page.evaluate(() => document.querySelector('[data-testid="dialogue-next"]')?.click()); await krok(4); }
  await krok(20); await zdj('rozmowa');
}
if (tryb === 'klinika' || tryb === 'daleko') {
  if (tryb === 'daleko') { await krok(300); await zdj('przebudzenie2'); await doRozmowy(); }
  await krok(30);
  for (const [n, d, bok, y, c] of tryb === 'daleko' ? [['9m', 8.6, -1.066, 1.6, 0.95]] : [['06m', 0.6, 0.35, 1.68, 1.63], ['12m', 1.2, 0.3, 1.6, 1.5], ['3m', 3, 0.5, 1.4, 0.92], ['10m', 10, 0.5, 1.6, 0.95]]) { await cam(d, bok, y, c); const png = await page.evaluate(async () => { const s = window.__seki, od = s.frames(); while (!(s.frames() > od + 1 && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); }); writeFileSync(`${out}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); console.log(n); }
}
if (tryb === 'film') {
  await doRozmowy(); await cam(1.15, 0.3, 1.6, 1.52);
  const N = 120; let pole = 0; const t0 = Date.now();
  for (let i = 0; i < N; i++) { if (i === 6 || i === 60) await page.evaluate(() => document.querySelector('[data-testid="dialogue-next"]')?.click()); await krok(6); await klatka(); await page.screenshot({ path: `${out}/f${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 88 }); if (Date.now() - t0 > 600000) break; pole = i; }
  console.log('klatek', pole + 1);
}
if (tryb === 'film2') {
  await doRozmowy(); const N = 125, lerp = (a, b, k) => a + (b - a) * k;
  const dalej = () => page.evaluate(() => document.querySelector('[data-testid="dialogue-next"]')?.click());
  for (let i = 0; i < Math.min(N, +doo); i++) {
    const k = Math.min(1, i / 30), e = k * k * (3 - 2 * k);
    if (i <= 31) await cam(lerp(4.2, 1.15, e), lerp(0.55, 0.3, e), 1.6, lerp(1.15, 1.5, e));
    if (i === 32 || i === 62) await dalej();
    if (i === 100) { for (let j = 0; j < 60 && await page.evaluate(() => !!window.__seki.state().dialogue); j++) { await page.evaluate(() => (document.querySelector('[data-testid="dialogue-next"]') ?? [...document.querySelectorAll('[data-testid="dialogue"] button')].at(-1))?.click()); await krok(1); } console.log('rozmowa skończona', await page.evaluate(() => !window.__seki.state().dialogue)); }
    await krok(6); if (i < +od) continue; await klatka(); await page.screenshot({ path: `${out}/f${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 90 });
  }
  console.log('gotowe', od, doo);
}
await b.close(); s.stop(); process.exit(0);
