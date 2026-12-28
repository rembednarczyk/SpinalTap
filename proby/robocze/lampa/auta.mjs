// node auta.mjs <dist> <kat>: rząd zaparkowanych aut w kadrze; w nowej wersji także po odjeździe i powrocie kilku z nich
import { gra } from './lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat, godz = '12'] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, 'weather=clear&crowd=off&traffic=off', { w: 1280, h: 720, godzina: Number(godz) });
const zapis = (png, n) => writeFileSync(`${kat}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
const gdzie = await page.evaluate(async () => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  s.step(1); const f = globalThis.__floty.parked, a = [...f.members.values()].map((m) => m.transform.position);
  // Auto z największą liczbą sąsiadów w 25 m.
  const n = a.map((p) => a.filter((q) => Math.hypot(p.x - q.x, p.z - q.z) < 25).length); const p = a[n.indexOf(Math.max(...n))];
  s.teleport(p.x + 9, p.z + 9, 0); s.step(1);
  let od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl();
  s.view({ x: p.x + 13, y: p.y + 7, z: p.z + 13 }, { x: p.x, y: p.y, z: p.z }); od = s.frames(); while (s.frames() < od + 4) await kl();
  globalThis.__p = p; return [p.x, p.z, Math.max(...n), f.stats];
});
console.log(JSON.stringify(gdzie)); zapis(await page.evaluate(() => window.__seki.capture()), 'przed');
await page.evaluate(async () => {
  const s = window.__seki, f = globalThis.__floty.parked, p = globalThis.__p, kl = async (n) => { const od = s.frames(); while (s.frames() < od + n) await new Promise((r) => requestAnimationFrame(r)); };
  const bl = [...f.members].filter(([, m]) => Math.hypot(m.transform.position.x - p.x, m.transform.position.z - p.z) < 25).slice(0, 6);
  for (const [id] of bl) f.despawn(id); await kl(2);
  for (const [id, m] of bl.reverse()) f.spawn(id, m.view, m.transform); await kl(4);
});
zapis(await page.evaluate(() => window.__seki.capture()), 'po'); await stop();
