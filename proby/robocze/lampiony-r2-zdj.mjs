import { gra } from './pm/lib.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const [dist, out, par, godz, lista] = process.argv.slice(2);
// x, z (oko), kurs (st.), pochylenie, wysokość oka nad ziemią, Seki [dx przed okiem]
const K = { ry22:[575,-75,200,22,1.7], ry50:[575,-75,200,50,1.7], kr22:[455,-92,0,22,2.6], bok22:[285,-120,90,22,2.6], dep60:[345,-90,0,60,2.6,1], sciana:[330,-92.6,180,25,1.7],
  ryg:[575,-75,200,-22,1.7], ryg2:[575,-75,140,-22,1.7], ryg3:[575,-75,260,-22,1.7], krg:[455,-92,0,-25,2.6], krg2:[455,-92,-60,-25,2.6], krg3:[455,-92,60,-25,2.6],
  dep14:[345,-90,0,14,2.6], dep22:[345,-90,0,22,2.6], dep30:[345,-90,0,30,2.6,2.4], dep40:[345,-90,0,40,2.6,1.6], dep50:[345,-90,0,50,2.6,1.2], ry60:[575,-75,200,60,1.7],
  bokg:[285,-120,90,-40,2.6], bokg2:[285,-120,60,-10,2.6], litg:[180,-60,90,-40,2.6], ful22:[285,-120,90,22,2.6],
  lit22:[180,-60,90,22,2.6], dep35:[345,-90,0,35,2.6,2.4] };
const g = await gra(dist, par, { w: 960, h: 540, godzina: +godz }); mkdirSync(out, { recursive: true });
try { for (const n of lista.split(',')) { const t = Date.now(); const r = await g.page.evaluate(async ([x, z, kurs, poch, h, przed]) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); const a = kurs * Math.PI / 180, b = poch * Math.PI / 180;
  const czek = async () => { const od = s.frames(), k = performance.now() + 150000; while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0) && performance.now() < k) await kl(); };
  s.view(null); s.teleport(x, z, 0); s.step(3); await czek(); s.step(3); const p = s.state().player; const y = p.y;
  const d = przed ?? -14; s.teleport(x + Math.cos(a) * d, z + Math.sin(a) * d, 0); s.step(2);
  globalThis.__kadr = { fov: 60 * Math.PI / 180, przes: 0 };
  const e = { x, y: y + h, z }; s.view(e, { x: x + Math.cos(a) * Math.cos(b) * 10, y: e.y - Math.sin(b) * 10, z: z + Math.sin(a) * Math.cos(b) * 10 }); await czek();
  return { p, d: s.state().district, png: s.capture() }; }, K[n]);
  writeFileSync(`${out}/${n}.png`, Buffer.from(r.png.slice(r.png.indexOf(',') + 1), 'base64')); console.log(n, JSON.stringify(r.p), r.d, ((Date.now() - t) / 1000).toFixed(0), 's'); } } finally { await g.stop(); }
