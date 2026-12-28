import { gra } from './lib.mjs'; import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
const [dist, kat] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, 'weather=clear&crowd=off&traffic=off', { w: 480, h: 270, godzina: 22 });
const src = readFileSync('./halos.mjs', 'utf8'); const spr = eval(src.slice(src.indexOf('() => page.evaluate(() => {\n  const S'), src.indexOf(";\nconsole.log('START'")));
const osiadz = () => page.evaluate(async () => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl(); });
await osiadz(); console.log('START', JSON.stringify(await spr()), JSON.stringify(await page.evaluate(() => window.__seki.perf())).slice(0, 700));
console.log('PAMIEC', JSON.stringify(await page.evaluate(() => { const h = globalThis.__halo; const b = globalThis.__args; const t = []; for (let i = 0; i < 15; i++) { const t0 = performance.now(); h.__b(...b); t.push(+(performance.now() - t0).toFixed(1)); } h.show({ x: 0, z: 0 }); globalThis.__hb.splice(0); return t; })));
// Przejazd: teleporty co 25 m wzdłuż drogi, jak szybka jazda; zlicza budowy i ich czas.
for (const [n, a, b] of [['wodopojna-poludnie', [473, 264], [440, -10]], ['wschod', [466, 232], [1010, 280]], ['bystrzyca', [2380, 300], [2480, 320]], ['zachod', [0, 0], [-180, -230]]]) {
  await page.evaluate(async (p) => { await window.__seki.tilesAt(...p); }, a);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.ceil(L / 25);
  for (let i = 0; i <= N; i++) { const x = a[0] + (b[0] - a[0]) * i / N, z = a[1] + (b[1] - a[1]) * i / N; await page.evaluate(async ([x, z]) => { const s = window.__seki; await s.tilesAt(x, z); s.teleport(x, z, 0); s.step(1); const od = s.frames(); while (s.frames() < od + 3) await new Promise((r) => requestAnimationFrame(r)); }, [x, z]); }
  await osiadz(); const w = await spr(); console.log(n, 'krokow', N, JSON.stringify(w));
}
await stop();
