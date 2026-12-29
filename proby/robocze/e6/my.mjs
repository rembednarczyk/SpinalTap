import { writeFileSync } from 'node:fs';
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const g = await gra('/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/dist-e6', 'weather=clear&look=full&crowd=off&traffic=off&tekstury=zwykle', { w: 960, h: 720, godzina: 13 });
try {
  const c = await g.page.evaluate(async () => {
    const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    const q = s.place('clinic', -8.6, 0, 2.2); if (s.tilesAt) await s.tilesAt(q.x, q.z);
    s.teleport(q.x, q.z, 0, 0, q.y); s.step(30);
    const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    s.step(30); return s.place('clinic', -16.2, 0, 5.2);
  });
  // d, kat, y oka, y celu, fov
  const A = { twarz: [0.75, 5, 1.3, 1.42, 36], rozmowa: [1.8, 0, 1.6, 1.15, 50], fartuch: [1.2, -10, 1.2, 0.9, 42], butyprzod: [1.2, 15, 0.7, 0.06, 32], butybok: [1.2, 85, 0.3, 0.08, 32], tyl: [1.5, 150, 1.4, 1.0, 55] };
  for (const [k, a] of Object.entries(A)) {
    const png = await g.page.evaluate(async ({ a, c }) => {
      const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
      const [d, kat, y, ty, f] = a, yaw = 2.59 + kat * Math.PI / 180;
      const oko = s.place('clinic', -16.2 + Math.sin(yaw) * d, y, 5.2 + Math.cos(yaw) * d);
      globalThis.__kadr = { fov: f * Math.PI / 180, przes: 0 }; s.view(oko, { x: c.x, y: c.y + ty, z: c.z });
      const od = s.frames(); while (!(s.frames() > od + 2 && s.citySettled() && s.modelsLoading() === 0)) await kl();
      return s.capture();
    }, { a, c });
    writeFileSync('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/e6/m-' + k + '.png', Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); console.log(k);
  }
} finally { await g.stop(); }
