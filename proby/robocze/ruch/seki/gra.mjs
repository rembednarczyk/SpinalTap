// gra.mjs <dist> <katalog> [parametry]: prawdziwa gra z boku na Seki, 6 kadrów: chód, bieg, zatrzymanie, przewrót, cios, wstawanie nie (brak napastnika)
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, kat, par = ''] = process.argv.slice(2); mkdirSync(kat, { recursive: true });
const { page, stop } = await gra(dist, `traffic=low&crowd=low&weather=clear&look=full${par}`, { w: 720, h: 720, godzina: 13 });
try {
  await page.evaluate(() => { const s = window.__seki; s.teleport(330, -80, 0); s.step(5); });
  const B = { moveZ: 1, sprint: true };
  const plan = [['zatrzymanie', [[24, B], [7, {}]]], ['postoj', [[24, B], [40, {}]]], ['przewrot', [[14, B], [1, { ...B, dash: true }], [24, B]]], ['wstaje', [[14, B], [1, { ...B, dash: true }], [42, B]]], ['kucanie', [[20, { moveZ: 1 }], [20, { moveZ: 1, crouch: true }]]]];
  for (const [n, kroki] of plan) {
    const { png, p } = await page.evaluate(async (kroki) => {
      const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
      s.teleport(330, -81, 0); s.step(20);
      // Klatka obrazu po każdym kroku: pozy idą zegarem symulacji.
      for (const [k, we] of kroki) for (let i = 0; i < k; i += 2) { s.step(Math.min(2, k - i), we); if (i % 4 === 0) await kl(); }
      const p = s.state().player, yaw = s.session.sim.player().yaw;
      s.view({ x: p.x + 2.6 * Math.cos(yaw), y: p.y + 1.1, z: p.z - 2.6 * Math.sin(yaw) }, { x: p.x, y: p.y + 0.85, z: p.z });
      const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
      const png = s.capture(); s.view(null); return { png, p };
    }, kroki);
    console.log(n, JSON.stringify(p));
    writeFileSync(`${kat}/${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
  }
} finally { await stop(); }
