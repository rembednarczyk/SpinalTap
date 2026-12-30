import { gra, kadr } from './lib.mjs';
const [dist, out, par, naz] = process.argv.slice(2);
const c = { x: 321.4, y: 1.5, z: -72.6 };
const K = { lewo: { oko: { x: 318.2, y: 1.6, z: -75.8 }, cel: c, fov: 62 }, prawo: { oko: { x: 324.6, y: 1.6, z: -75.8 }, cel: c, fov: 62 }, przod: { oko: { x: 321.4, y: 1.6, z: -77.6 }, cel: c, fov: 50 } };
const g = await gra(dist, par, { godzina: 22 });
try { for (const h of [22, 13]) { await g.page.evaluate((h) => { const s = window.__seki; s.jump({ clock: { seconds: h * 3600 } }); s.step(1); }, h);
  for (const [k, o] of Object.entries(K)) { const t = Date.now(); await kadr(g.page, o, `${out}/${naz}-${k}-${h}.png`); console.log(naz, k, h, ((Date.now() - t) / 1000).toFixed(0), 's'); } } } finally { await g.stop(); }
