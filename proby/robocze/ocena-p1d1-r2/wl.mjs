import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, out, zest] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const g = await gra(dist, 'weather=rain&look=full,elewacje', { godzina: 22 });
// oko i cel: y nad gruntem w miejscu gracza
const jeden = async (n, k) => {
  const r = await g.page.evaluate(async ({ q, oko, cel, stoj }) => {
    const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
    if (!stoj) { await s.tilesAt(q.x, q.z); s.teleport(q.x, q.z, q.yaw ?? 0); s.step(2); }
    const y = s.session.sim.player().position.y;
    s.view({ x: oko[0], y: y + oko[1], z: oko[2] }, { x: cel[0], y: y + cel[1], z: cel[2] });
    const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
    return { png: s.capture(), y };
  }, k);
  writeFileSync(`${out}/${n}.png`, Buffer.from(r.png.slice(r.png.indexOf(',') + 1), 'base64')); console.log(n, r.y.toFixed(2));
};
const Z = {
  a: [
    ['rynek', { q: { x: 545, z: -40 }, oko: [531, 1.7, -53], cel: [560, 5, -20] }],
    ['kowalska', { q: { x: 694, z: 163.6, yaw: 1.6 }, oko: [690, 1.7, 163], cel: [655, 5, 158] }],
  ],
  b: (() => { // Seki przy klinice; marsz 0.12 m na klatkę, obrót 1,2 stopnia
    const q = { x: 325.5, z: -80.5, yaw: 2.4 }, e = [328.6, 1.5, -84.6], c = [321.5, 2.2, -74.5];
    const d = [c[0] - e[0], c[2] - e[2]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L], L_ = [];
    L_.push(['m0', { q, oko: e, cel: c }]);
    for (const i of [1]) L_.push([`m${i}`, { q, stoj: true, oko: [e[0] + u[0] * .12 * i, e[1], e[2] + u[1] * .12 * i], cel: [c[0] + u[0] * .12 * i, c[1], c[2] + u[1] * .12 * i] }]);
    for (const i of [1, 2]) { const a = 1.2 * i * Math.PI / 180, r = [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)]; L_.push([`o${i}`, { q, stoj: true, oko: e, cel: [e[0] + r[0], c[1], e[2] + r[1]] }]); }
    return L_;
  })(),
};
try { for (const [n, k] of Z[zest]) await jeden(n, k); } finally { await g.stop(); }
