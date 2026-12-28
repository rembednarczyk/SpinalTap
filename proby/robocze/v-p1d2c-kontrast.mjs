import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs'; import { writeFileSync } from 'node:fs';
const [look, kat] = process.argv.slice(2);
const g = await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/dist-po', `weather=clear&crowd=off&traffic=off&look=${look}`);
try { for (const d of [5, 15, 30]) {
  const r = await g.page.evaluate(async ({ d }) => {
    const s = window.__seki, kl = () => new Promise((q) => requestAnimationFrame(() => q())), czek = async () => { const od = s.frames(); while (!(s.frames() > od + 3 && s.citySettled() && s.modelsLoading() === 0)) await kl(); };
    const X = 318.5, Z = -76.2, kat = d === 5 ? 1.2 : 0.35;
    const oko = { x: X - d * Math.cos(kat), y: 1.2, z: Z - Math.min(6, d * Math.sin(kat)) };
    s.teleport(X + 0.5, Z, Math.PI); s.step(1); globalThis.__kadr = { fov: 55 * Math.PI / 180, przes: 0 }; s.view(oko, { x: X, y: 0.5, z: Z });
    await czek();
    const e = [...s.session.sim.world.entities].filter((q) => q.view?.kind === 'enemy')[0];
    const put = (x, z) => { const p = { x, y: -0.5, z }; e.position = p; if (e.prevPosition) e.prevPosition = { ...p }; e.yaw = e.prevYaw = Math.PI; if (e.velocity) e.velocity = { x: 0, y: 0, z: 0 }; };
    put(X - 0.6, Z); s.step(1); put(X - 0.6, Z); await czek(); const a = s.capture();
    put(X + 60, Z); s.teleport(X + 60, Z, 0); s.step(1); s.view(oko, { x: X, y: 0.5, z: Z }); await czek();
    return [a, s.capture(), e.view.preset];
  }, { d });
  for (const [i, n] of ['z', 'bez'].entries()) writeFileSync(`${kat}-${d}-${n}.png`, Buffer.from(r[i].slice(r[i].indexOf(',') + 1), 'base64')); console.log(d, r[2]);
} } finally { await g.stop(); }
