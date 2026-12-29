import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const [dist, out] = process.argv.slice(2);
const g = await gra(dist, 'models=off&look=elewacje&weather=clear', { godzina: 22 });
try { await kadr(g.page, { oko: { x: 330, y: 0.9, z: -74 }, cel: { x: 312, y: 17.8, z: -97 }, seki: { x: 331.5, z: -72, yaw: 0 } }, out); console.log(await g.page.evaluate(() => window.__seki.camera())); } finally { await g.stop(); }
