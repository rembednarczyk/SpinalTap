// raw.mjs <dist> <prefiks> "<par>" <godz> <kadry> : końcowy PNG + surowe wejście/wyjście farby
import { gra, klatka, KADRY } from '../p1d-r2/v3/h.mjs';
const [dist, pre, par, godz, lista, quality = 'high'] = process.argv.slice(2);
const MIEJSCA = {
  rynek: { q: { x: 545, z: -40 }, oko: [531, 1.7, -53], cel: [560, 5, -20] },
  kowalska: { q: { x: 672, z: 140 }, oko: [690, 1.7, 163], cel: [655, 5, 158] },
  m0: { q: { x: 325.5, z: -80.5, yaw: 2.4 }, oko: [328.6, 1.5, -84.6], cel: [321.5, 2.2, -74.5] },
  rynekbruk: { q: { x: 545, z: -40 }, oko: [545, 1.6, -40], cel: [552, 0.6, -30] },
};
const g = await gra(dist, par, { godzina: +godz, quality }); const { page } = g;
try { for (const n of lista.split(',')) {
  const K = KADRY[n];
  await page.evaluate(async ({ K, M }) => { const s = window.__seki;
    if (K) { const d = Math.hypot(K.cel.x - K.oko.x, K.cel.z - K.oko.z) || 1; s.teleport(K.oko.x - (K.cel.x - K.oko.x) / d * 14, K.oko.z - (K.cel.z - K.oko.z) / d * 14, 0); s.step(1); globalThis.__kadr = { fov: K.fov * Math.PI / 180, przes: K.przes }; s.view(K.oko, K.cel); }
    else { await s.tilesAt(M.q.x, M.q.z); s.teleport(M.q.x, M.q.z, M.q.yaw ?? 0); s.step(2); const y = s.session.sim.player().position.y; globalThis.__kadr = null; s.view({ x: M.oko[0], y: y + M.oko[1], z: M.oko[2] }, { x: M.cel[0], y: y + M.cel[1], z: M.cel[2] }); }
  }, { K: K ?? null, M: MIEJSCA[n] ?? null });
  await klatka(page, `${pre}${n}`);
} } finally { await g.stop(); }
