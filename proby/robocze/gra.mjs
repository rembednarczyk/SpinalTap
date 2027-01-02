// node gra.mjs <katalog dist> <przedrostek> <kadry po przecinku>
import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const [dist, pre, lista] = process.argv.slice(2), R = { x: 531, z: -53 }, N = { x: 322, z: -80.5 };
const g = await gra(dist, 'weather=clear&crowd=off&traffic=off&look=full', { w: 720, h: 960, godzina: 13 });
let noc = false;
for (const n of lista.split(',')) {
  const night = n.startsWith('noc'), P = night ? N : R;
  if (night !== noc) { await g.page.evaluate((h) => { const s = window.__seki; s.jump({ clock: { seconds: h * 3600 } }); s.step(1); }, night ? 22 : 13); noc = night; }
  const y = await g.page.evaluate((P) => { const s = window.__seki; s.teleport(P.x, P.z, 0); s.step(2); return s.state().player.y; }, P);
  const at = (deg, d, h, cel, bok = 0) => { const a = night ? 0 : Math.PI / 2, sx = Math.cos(a) * bok, sz = -Math.sin(a) * bok; return { oko: { x: P.x + Math.sin(a) * d + sx, y: y + h, z: P.z + Math.cos(a) * d + sz }, cel: { x: P.x + sx, y: y + cel, z: P.z + sz } }; };
  const K = { tylukos: [135, 4.4, .95, .84], drugi: [-60, 4.4, .95, .84], lokiec: [160, 1.5, 1.15, 1.08, -.1, 20], palce: [10, 1.2, .5, .05, 0, 20],  przod: [0, 4.4, .95, .84], ukos: [45, 4.4, .95, .84], bok: [90, 4.4, .95, .84], tyl: [180, 4.4, .95, .84], dlon: [90, 1.5, 1.0, .88, 0, 26], kolano: [20, 1.5, .5, .42, .07, 20], stopa: [60, 1.2, .5, .08, 0, 20], bark: [20, 1.5, 1.38, 1.33, .12, 16], ubrana: [30, 2, 1.25, 1.0, 0, 44], ubranabok: [90, 2, 1.2, 1.0, 0, 40] };
  const k = K[n.replace(/^noc-/, '')];
  await kadr(g.page, { ...at(...k.slice(0, 5)), fov: k[5] ?? 26, przes: 0, seki: { ...P, yaw: (night ? 0 : Math.PI / 2) - k[0] * Math.PI / 180 } }, `/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/w-${pre}-${n}.png`); console.log(n);
}
await g.stop(); process.exit(0);
