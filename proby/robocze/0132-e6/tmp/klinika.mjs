// node klinika.mjs <dist> <prefiks> <WxH> [glowaY]
import { writeFileSync } from 'node:fs';
import { gra } from '../../pm/lib.mjs';
const [dist, pre, roz, gy = '1.55', kadry = 'k06,k12,k3,k10'] = process.argv.slice(2), [w, h] = roz.split('x').map(Number);
const g = await gra(dist, 'weather=clear&look=full&crowd=off&traffic=off&tekstury=zwykle', { w, h, godzina: 13 });
g.page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') console.log('[k]', m.text().slice(0, 200)); });
try {
  const info = await g.page.evaluate(async () => {
    const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    const q = s.place('clinic', -8.6, 0, 2.2);
    if (s.tilesAt) await s.tilesAt(q.x, q.z);
    s.teleport(q.x, q.z, 0, 0, q.y); s.step(30);
    const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    s.step(30);
    const c = s.place('clinic', -16.2, 0, 5.2);
    const e = [...s.session.sim.world].filter((x) => x.transform || x.position).map((x) => { const t = x.transform?.position ?? x.position; return { id: x.id, k: Object.keys(x).join(','), t, d: Math.hypot(t.x - c.x, t.z - c.z), tr: x.transform }; }).sort((a, b) => a.d - b.d).slice(0, 3);
    return { c, q, st: s.state(), e, dressed: s.dressed(), doing: s.doing().filter((d) => Math.hypot(d.x - c.x, d.z - c.z) < 12) };
  });
  console.log(JSON.stringify(info));
  const A = { k06: [0.6, 20, +gy, +gy - 0.03, 44], k12: [1.2, 20, +gy, +gy - 0.08, 40], k3: [3, 12, 1.5, 0.95, 42], k10: null };
  for (const k of kadry.split(',')) {
    const png = await g.page.evaluate(async ({ a, c, k }) => {
      const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
      let oko, cel, fov;
      if (a) {
        const [d, kat, y, ty, f] = a, yaw = 2.59 + kat * Math.PI / 180;
        oko = s.place('clinic', -16.2 + Math.sin(yaw) * d, y, 5.2 + Math.cos(yaw) * d); cel = { x: c.x, y: c.y + ty, z: c.z }; fov = f;
      } else { oko = s.place('clinic', -7.6, 1.5, 5.45); cel = { x: c.x, y: c.y + 0.95, z: c.z }; fov = 36; }
      globalThis.__kadr = { fov: fov * Math.PI / 180, przes: 0 };
      s.view(oko, cel);
      const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl();
      return s.capture();
    }, { a: A[k], c: info.c, k });
    writeFileSync(`${pre}-${k}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); console.log(k);
  }
} finally { await g.stop(); }
