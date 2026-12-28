// node ktx.mjs <dist> <kat> <parametry> <godz>
import { gra } from './lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat, param, godz] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, param, { w: 960, h: 540, godzina: Number(godz) });
page.on('console', (m) => { if (['warning', 'error'].includes(m.type())) console.log('[konsola]', m.text().slice(0, 200)); });
const zapis = async (n) => { const png = await page.evaluate(() => window.__seki.capture()); writeFileSync(`${kat}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); };
const gdzie = await page.evaluate(async () => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  const os = async () => { const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await kl(); };
  await os(); s.step(30); const p0 = s.state().player;
  const f = globalThis.__floty?.parked; const auta = f ? [...f.members.values()].map((m) => m.transform.position) : s.cars();
  const lu = s.doing(); let best = null; for (const a of auta) { const n = lu.filter((l) => Math.hypot(l.x - a.x, l.z - a.z) < 9).length, d = Math.hypot(a.x - p0.x, a.z - p0.z); const w = Math.min(n, 4) * 20 - d * 0.2; if (!best || w > best.w) best = { w, a, n }; }
  const a = best.a; const l = lu.map((q) => ({ q, d: Math.hypot(q.x - a.x, q.z - a.z) })).sort((x, y) => x.d - y.d)[0].q;
  const mx = (a.x + l.x) / 2, mz = (a.z + l.z) / 2; s.teleport(mx + 1, mz + 1, 0); s.step(2, { scan: true }); await os();
  const p = s.state().player; s.view({ x: p.x + 4, y: p.y + 2.2, z: p.z + 5 }, { x: mx, y: p.y + 0.8, z: mz });
  s.step(12, { scan: true }); await os(); const od = s.frames(); while (s.frames() < od + 6) await kl();
  const sc = globalThis.__scena; return { p: [p.x, p.z], ludzie: lu.length, przyAucie: best.n, obrys: sc.meshes.filter((m) => m.renderOutline && m.isEnabled()).length, nakladka: sc.meshes.filter((m) => m.renderOverlay && m.isEnabled()).length };
});
console.log('MIEJSCE', JSON.stringify(gdzie));
const puste = () => page.evaluate(() => { const c = Object.values(globalThis.__scena.getEngine()._compiledEffects); return { razem: c.length, bezZrodla: c.filter((e) => !e._vertexSourceCode).length, niegotowe: c.filter((e) => !e.isReady()).length, tx: globalThis.__scena.getEngine().getLoadedTexturesCache().length }; });
const strata = (ile) => page.evaluate(async (ile) => { const c = document.getElementById('game-canvas'), gl = c.getContext('webgl2'), lose = gl.getExtension('WEBGL_lose_context');
  for (let i = 0; i < ile; i++) { await new Promise((ok) => { c.addEventListener('webglcontextrestored', () => ok(), { once: true }); c.addEventListener('webglcontextlost', () => setTimeout(() => lose.restoreContext(), 600), { once: true }); lose.loseContext(); }); if (i < ile - 1) await new Promise((r) => setTimeout(r, 50)); }
  const s = window.__seki, od = s.frames(); while (s.frames() < od + 10) await new Promise((r) => requestAnimationFrame(r)); return gl.getError(); }, ile);
const klatki = (n) => page.evaluate(async (n) => { const s = window.__seki, od = s.frames(); while (s.frames() < od + n) await new Promise((r) => requestAnimationFrame(r)); }, n);
await zapis('a0'); console.log('przed', JSON.stringify(await puste())); await klatki(10); await zapis('a1');
console.log('strata1 err', await strata(1), JSON.stringify(await puste())); await zapis('b1');
console.log('strata2x err', await strata(2), JSON.stringify(await puste())); await zapis('b2');
await stop();
