// node ulica.mjs <dist> <katalog> : tłum na deptaku w dzień i w nocy
import { mkdirSync, writeFileSync } from 'node:fs';
import { gra } from '../pm/lib.mjs';
const [dist, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const K = { a: [{ x: 329, y: 1.5, z: -87 }, { x: 345, y: 1.0, z: -91 }, 40], b: [{ x: 345, y: 1.5, z: -90 }, { x: 329, y: 1.0, z: -86 }, 40], c: [{ x: 360, y: 1.5, z: -93 }, { x: 376, y: 1.0, z: -95 }, 40] };
const g = await gra(dist, 'weather=clear', { godzina: 13 });
try { for (const [h, names] of [[13, ['a', 'b', 'c']], [21, ['a', 'b', 'c']]]) for (const n of names) {
  const [oko, cel, fov] = K[n];
  const png = await g.page.evaluate(async ({ oko, cel, fov, h }) => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    s.jump({ clock: { seconds: h * 3600 } }); const d = Math.hypot(cel.x - oko.x, cel.z - oko.z); s.teleport(oko.x - (cel.x - oko.x) / d * 5, oko.z - (cel.z - oko.z) / d * 5, 0); s.step(1);
    globalThis.__kadr = { fov: fov * Math.PI / 180, przes: 0 }; s.view(oko, cel);
    let od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    for (let i = 0; i < 12; i++) { s.step(4); od = s.frames(); while (s.frames() <= od) await kl(); }
    s.view(oko, cel); od = s.frames(); while (s.frames() <= od + 1) await kl(); return s.capture(); }, { oko, cel, fov, h });
  writeFileSync(`${out}/${n}-${h}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); console.log(n, h);
} } finally { await g.stop(); }
