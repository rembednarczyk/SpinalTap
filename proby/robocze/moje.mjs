import { gra, kadr } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const R = { x: 531, z: -53 }, N = { x: 322, z: -80.5 };
const g = await gra('/root/wzor-seki/e14a2/dist-po', 'weather=clear&crowd=off&traffic=off&look=full', { w: 720, h: 960, godzina: 10 });
let last = 10;
for (const [n, h, deg] of [['10-przod',10,0],['10-tyl',10,180],['16-przod',16,0],['16-lewy',16,-90],['noc-lukos',22,-45],['noc-tukos',22,-145]]) {
  const night = h === 22, P = night ? N : R, a = night ? 0 : Math.PI/2, d = 3.6;
  if (h !== last) { await g.page.evaluate((h) => { const s = window.__seki; s.jump({ clock: { seconds: h*3600 } }); s.step(1); }, h); last = h; }
  const y = await g.page.evaluate((P) => { const s = window.__seki; s.teleport(P.x, P.z, 0); s.step(2); return s.state().player.y; }, P);
  await kadr(g.page, { oko: { x: P.x+Math.sin(a)*d, y: y+.95, z: P.z+Math.cos(a)*d }, cel: { x: P.x, y: y+.84, z: P.z }, fov: 30, przes: 0, seki: { ...P, yaw: a - deg*Math.PI/180 } }, '/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/o/m-'+n+'.png'); console.log(n);
}
await g.stop(); process.exit(0);
