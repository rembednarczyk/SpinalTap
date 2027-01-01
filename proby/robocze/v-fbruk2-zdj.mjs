// node x <dist> <out> "<par>" <godz> <nazwa:x,z,yawdeg[,pitchY]> ...
import { mkdirSync, writeFileSync } from 'node:fs';
import { gra } from './pm/lib.mjs';
const [dist, out, par, godz, ...K] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const g = await gra(dist, par, { godzina: +godz, w: 800, h: 450 });
g.page.on('console', (m) => { if (/error|warn/i.test(m.type())) console.log('[kons]', m.text().slice(0, 300)); });
try { for (const k of K) { const t = Date.now(); const [n, r] = k.split(':'); const [x, z, yaw, up = 2] = r.split(',').map(Number);
  const o = await g.page.evaluate(async ({ x, z, yaw, up }) => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); const a = yaw * Math.PI / 180, dx = Math.sin(a), dz = Math.cos(a);
    s.teleport(x, z, a); s.step(2); let od = s.frames(); while (!(s.frames() > od && s.citySettled())) await kl(); s.step(2); const p = s.state().player ?? s.state().position; const y = p.y ?? p.position?.y;
    s.teleport(x - dx * 9, z - dz * 9, a); s.step(1);
    s.view({ x, y: y + 1.7, z }, { x: x + dx * 40, y: y + 1.7 + up, z: z + dz * 40 }); od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    const ts = []; for (let i = 0; i < 2; i++) { const f = s.frames(), q = performance.now(); while (s.frames() === f) await kl(); ts.push(Math.round(performance.now() - q)); }
    return { png: s.capture(), y, ts }; }, { x, z, yaw, up });
  writeFileSync(`${out}/${n}.png`, Buffer.from(o.png.split(',')[1], 'base64')); console.log(n, 'y', o.y, 'klatki ms', o.ts.join(','), ((Date.now() - t) / 1000).toFixed(0), 's'); } } finally { await g.stop(); }
