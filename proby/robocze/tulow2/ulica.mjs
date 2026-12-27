// node ulica2.mjs <dist> <katalog> : Seki biegnie deptakiem, w dzień i w nocy
import { mkdirSync, writeFileSync } from 'node:fs';
import { gra } from '../pm/lib.mjs';
const [dist, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const g = await gra(dist, 'weather=clear&quality=medium', { godzina: 13 });
try { for (const [n, h, x, z, more, bok] of [['bieg', 13, 330, -87, 0, 1], ['bieg-przod', 13, 330, -87, 3, 0], ['bieg', 21, 330, -87, 0, 1], ['bieg-przod', 21, 330, -87, 3, 0]]) {
  const png = await g.page.evaluate(async ({ h, x, z, more, bok }) => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    s.view(null); s.jump({ clock: { seconds: h * 3600 } }); s.teleport(x, z, Math.PI / 2 + 0.24); s.step(1); let od = s.frames();
    while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    for (let i = 0; i < 24 + more; i++) { s.step(4, { moveZ: 1 }); od = s.frames(); while (s.frames() <= od) await kl(); }
    const p = s.state().player; globalThis.__kadr = null;
    s.view(bok ? { x: p.x + 0.8, y: p.y + 1.3, z: p.z - 3.3 } : { x: p.x + 3.4, y: p.y + 1.35, z: p.z - 1.6 }, { x: p.x, y: p.y + 0.95, z: p.z });
    od = s.frames(); while (s.frames() <= od + 1) await kl(); return s.capture(); }, { h, x, z, more, bok });
  writeFileSync(`${out}/${n}-${h}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); console.log(n, h);
} } finally { await g.stop(); }
