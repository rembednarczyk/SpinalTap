import { gra } from './lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat, param, godz] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, param, { w: 960, h: 540, godzina: Number(godz) });
page.on('console', (m) => { if (m.type() === 'error') console.log('[konsola]', m.text().slice(0, 200)); });
const init = await page.evaluate(async () => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  globalThis.__os = async (n = 3) => { const od = s.frames(); while (!(s.frames() > od + n && s.citySettled() && s.modelsLoading() === 0)) await kl(); };
  await __os(); s.step(20); await __os();
  const p0 = s.state().player, f = globalThis.__floty.parked; const auta = [...f.members].map(([id, m]) => ({ id, p: m.transform.position }));
  const lu = s.doing().filter((l) => Math.abs(l.y - p0.y) < 6); let best = null;
  for (const l of lu) for (const a of auta) { const d = Math.hypot(l.x - a.p.x, l.z - a.p.z); if (!best || d < best.d) best = { d, l, a }; }
  const { l, a } = best; s.teleport(l.x + 1.2, l.z + 0.6, 0); s.step(1); await __os();
  const l2 = s.doing().find((q) => q.id === l.id) ?? l;
  globalThis.__A = [{ x: l2.x + 2.6, y: l2.y + 1.6, z: l2.z + 3.2 }, { x: l2.x + 0.4, y: l2.y + 0.9, z: l2.z }];
  globalThis.__B = [{ x: a.p.x + 6, y: a.p.y + 3, z: a.p.z + 7 }, { x: a.p.x, y: a.p.y + 0.5, z: a.p.z }];
  const sc = globalThis.__scena; let nak = 0; for (const m of sc.meshes) if (m.renderOutline && m.isEnabled() && !m.name.startsWith('e1-')) { m.renderOverlay = true; m.overlayAlpha = 0.3; m.overlayColor = m.outlineColor.constructor.FromHexString('#ff3050'); m.outlineColor = m.overlayColor; m.outlineWidth *= 2.2; nak++; }
  return { d: best.d, l: l2, a: a.p, nak, stats: f.stats };
});
console.log(JSON.stringify(init));
const zap = async (n) => { for (const w of ['A', 'B']) { const png = await page.evaluate(async (w) => { const s = window.__seki; s.view(...globalThis['__' + w]); await __os(4); return s.capture(); }, w); writeFileSync(`${kat}/${w}-${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); } };
const strata = (ms) => page.evaluate(async (ms) => { const c = document.getElementById('game-canvas'), lose = c.getContext('webgl2').getExtension('WEBGL_lose_context'); await new Promise((ok) => { c.addEventListener('webglcontextrestored', () => ok(), { once: true }); c.addEventListener('webglcontextlost', () => setTimeout(() => lose.restoreContext(), ms), { once: true }); lose.loseContext(); }); }, ms);
await zap('a0'); await zap('a1'); await strata(600); await strata(300); await page.evaluate(() => __os(6)); await zap('b1');
if (process.env.RUCH !== '0') {
console.log('RUCH', JSON.stringify(await page.evaluate(async () => { const f = globalThis.__floty.parked, p = globalThis.__B[1]; const bl = [...f.members].filter(([, m]) => Math.hypot(m.transform.position.x - p.x, m.transform.position.z - p.z) < 60).slice(0, 7); for (const [id] of bl) f.despawn(id); await __os(3); globalThis.__bl = bl; return bl.length; })));
await zap('c0'); await page.evaluate(async () => { const f = globalThis.__floty.parked; for (const [id, m] of globalThis.__bl.reverse()) f.spawn(id, m.view, m.transform); await __os(3); }); await zap('c1'); await strata(300); await page.evaluate(() => __os(6)); await zap('c2'); }
await stop();
