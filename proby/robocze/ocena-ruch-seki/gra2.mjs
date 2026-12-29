import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { writeFileSync } from 'node:fs';
const { page, stop } = await gra('/tmp/claude-0/s/999399459739/scratchpad/ruch/seki/dist-po', 'traffic=low&crowd=low&weather=clear&look=full', { w: 640, h: 640, godzina: 13 });
try {
  console.log(await page.evaluate(() => { const s = window.__seki; s.teleport(330, -80, 0); s.step(5); return JSON.stringify(s.session.sim.domain.equipment ?? Object.keys(s.session.sim.domain)); }));
  const B = { moveZ: 1, sprint: true }, F = [[1, { weaponSlot: 3 }], [90, {}]];
  const plan = [['cios4', [...F, [1, { fire: true }], [9, {}]], 1], ['cios12', [...F, [1, { fire: true }], [19, {}]], 1], ['cios-koniec', [...F, [1, { fire: true }], [60, {}]], 1],
    ['bieg-cios', [...F, [20, B], [1, { ...B, fire: true }], [9, B]], 1], ['przewrot-koniec', [[14, B], [1, { ...B, dash: true }], [46, B]], 1], ['bieg-tyl', [[1, { weaponSlot: 1 }], [30, B]], 0]];
  for (const [n, kroki, bok] of plan) {
    const { png, p } = await page.evaluate(async ([kroki, bok]) => {
      const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
      s.teleport(330, -81, 0); s.step(20);
      for (const [k, we] of kroki) for (let i = 0; i < k; i += 2) { s.step(Math.min(2, k - i), we); if (i % 4 === 0) await kl(); }
      const p = s.state().player, y = s.session.sim.player().yaw, a = bok ? y + 1.0 : y + Math.PI + 0.5, d = 2.4;
      s.view({ x: p.x + d * Math.sin(a), y: p.y + 1.2, z: p.z + d * Math.cos(a) }, { x: p.x, y: p.y + 0.85, z: p.z });
      const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
      const png = s.capture(); s.view(null); return { png, p };
    }, [kroki, bok]);
    console.log(n, JSON.stringify(p)); writeFileSync(`${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
  }
} finally { await stop(); }
