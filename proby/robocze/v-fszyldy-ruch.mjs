// ruch kamery: node v-fszyldy-ruch.mjs <dist> <out> <parametry> <x0> <y> <z> <celx> <cely> <celz> <krok m> <n>
import { gra } from './pm/lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, out, par, ...a] = process.argv.slice(2), [x, y, z, cx, cy, cz, krok, n] = a.map(Number);
mkdirSync(out, { recursive: true });
const g = await gra(dist, par, { godzina: 22 });
try {
  await g.page.evaluate(({ x, z, cx, cz }) => { const s = window.__seki, d = Math.hypot(cx - x, cz - z); s.teleport(x - (cx - x) / d * 14, z - (cz - z) / d * 14, 0); s.step(1); globalThis.__kadr = { fov: 60 * Math.PI / 180, przes: 0 }; }, { x, z, cx, cz });
  const d = Math.hypot(cx - x, cz - z), [dx, dz] = [(cx - x) / d, (cz - z) / d];
  for (let i = 0; i < n; i++) {
    const png = await g.page.evaluate(async ({ o, c }) => { const s = window.__seki; s.view(o, c); const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await new Promise((r) => requestAnimationFrame(() => r())); return s.capture(); }, { o: { x: x + dx * krok * i, y, z: z + dz * krok * i }, c: { x: cx + dx * krok * i, y: cy, z: cz + dz * krok * i } });
    writeFileSync(`${out}/${String(i).padStart(2, '0')}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
  }
  console.log('gotowe', n);
} finally { await g.stop(); }
