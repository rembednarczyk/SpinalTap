import { gra, kadr } from './lib.mjs';
const [dist, out] = process.argv.slice(2); const c = { x: 321.4, y: 1.5, z: -72.6 };
const g = await gra(dist, 'weather=rain&quality=low&crowd=off&traffic=off&look=full,elewacje', { godzina: 22 });
try { for (const [n, o] of [['proba', { oko: { x: 321.4, y: 1.6, z: -77.6 }, cel: c, fov: 50 }], ['low-lewo-22', { oko: { x: 318.2, y: 1.6, z: -75.8 }, cel: c, fov: 62 }], ['low-cokol-22', { oko: { x: 324.2, y: 1.6, z: -74.2 }, cel: { x: 322.4, y: 0.8, z: -72.6 }, fov: 60 }]]) await kadr(g.page, o, `${out}/${n}.png`); } finally { await g.stop(); }
