import { gra } from './lib.mjs'; import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, 'weather=clear&crowd=off&traffic=off', { w: 640, h: 360, godzina: 20 });
page.on('console', (m) => { if (m.type() === 'error') console.log('[konsola]', m.text().slice(0, 200)); });
// Mechanizm G-2126 na prawdziwym WebGL: efekt porzucony przed plikiem, następny o tej nazwie, utrata kontekstu.
console.log('EFEKT', JSON.stringify(await page.evaluate(async () => {
  const e = globalThis.__scena.getEngine(); const cz = (ms) => new Promise((r) => setTimeout(r, ms));
  const mk = (ms) => e.createEffect({ vertex: 'outline', fragment: 'outline' }, { attributes: ['position', 'normal'], uniformsNames: ['world', 'viewProjection', 'offset', 'color'], uniformBuffersNames: [], samplers: [], defines: '#define SONDA_V\n', fallbacks: null, onCompiled: null, onError: null, extraInitializationsAsync: () => cz(ms) }, e);
  const a = mk(800); a.dispose(); await cz(100); if (globalThis.__scena.getEngine()._compiledEffects) await cz(1500); const b = mk(0); await cz(1500);
  return { nowy: a !== b, gotowy: b.isReady(), zrodlo: b._vertexSourceCode.length };
})));
const w = await page.evaluate(async () => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); globalThis.__os = async (n) => { const od = s.frames(); while (!(s.frames() > od + n && s.citySettled() && s.modelsLoading() === 0)) await kl(); };
  await __os(2); const f = globalThis.__floty.parked; const a = [...f.members.values()].map((m) => m.transform.position); const n = a.map((p) => a.filter((q) => Math.hypot(p.x - q.x, p.z - q.z) < 25).length); const p = a[n.indexOf(Math.max(...n))];
  s.teleport(p.x + 4, p.z + 4, 0); s.step(1); await __os(3); s.view({ x: p.x + 13, y: p.y + 7, z: p.z + 13 }, { x: p.x, y: p.y, z: p.z }); await __os(4); globalThis.__p = p;
  const eye = { x: p.x + 13, z: p.z + 13 }; const mierz = (fn) => { fn(); const t = performance.now(); f.update(f.kitSeen, eye, 0.016, f.rear); return performance.now() - t; };
  const [id, m] = [...f.members][40]; const T = { odjazd: [], przyjazd: [], spokojna: [] }; for (let i = 0; i < 9; i++) { T.odjazd.push(mierz(() => f.despawn(id))); T.przyjazd.push(mierz(() => f.spawn(id, m.view, m.transform))); T.spokojna.push(mierz(() => {})); }
  return Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v.sort((x, y) => x - y).map((x) => +x.toFixed(2)).filter((_, i) => i === 4 || i === 8)]).concat([['aut', f.members.size], ['p', p]]));
}); console.log('CZAS mediana,max', JSON.stringify(w));
const zap = async (n) => { await page.evaluate(() => __os(5)); const png = await page.evaluate(() => window.__seki.capture()); writeFileSync(`${kat}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); };
const pelne = () => page.evaluate(() => { globalThis.__floty.parked.dirty = true; });
await zap('0a'); await pelne(); await zap('0b');
console.log('TRAFIENIE', JSON.stringify(await page.evaluate(async () => { const s = window.__seki; const r = [s.damageParked(60), s.damageParked(500)]; s.step(3); await __os(4); return [...r, globalThis.__floty.parked.members.size, globalThis.__floty.driving?.members.size]; }))); await zap('1a'); await pelne(); await zap('1b');
console.log('WSIADA', JSON.stringify(await page.evaluate(async () => { const s = window.__seki; const r = s.seatInNearestCar(); s.step(2); const p = globalThis.__p; s.view({ x: p.x + 13, y: p.y + 7, z: p.z + 13 }, p); await __os(4); return [r, globalThis.__floty.parked.members.size, globalThis.__floty.driving?.members.size]; }))); await zap('2a'); await pelne(); await zap('2b');
await stop();
