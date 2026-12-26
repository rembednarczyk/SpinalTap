import { gra, KADRY } from '../lib.mjs';
import { writeFileSync } from 'node:fs';
const g = await gra('/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2a/dist-po', 'weather=rain&look=full', { godzina: 22 });
const zap = (n, png) => { writeFileSync(`${n}.png`, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64')); console.log(n, new Date().toISOString()); };
const tpp = (n, x, z, yaw, godz) => g.page.evaluate(async ({ x, z, yaw, godz }) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  if (godz) { s.jump({ clock: { seconds: godz * 3600 } }); }
  s.teleport(x, z, yaw); s.step(20);
  const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled() && s.modelsLoading() === 0)) await kl();
  return s.capture();
}, { x, z, yaw, godz }).then((p) => zap(n, p));
const cam = (n, dx, czekaj, k) => g.page.evaluate(async ({ dx, czekaj, k }) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  const oko = { ...k.oko, x: k.oko.x + dx }, cel = { ...k.cel, x: k.cel.x + dx };
  s.teleport(oko.x - 14, oko.z, Math.PI / 2); s.step(1);
  globalThis.__kadr = { fov: k.fov * Math.PI / 180, przes: k.przes };
  s.view(oko, cel);
  const od = s.frames();
  while (!(s.frames() > od + (czekaj ? 1 : 0) && (!czekaj || (s.citySettled() && s.modelsLoading() === 0)))) await kl();
  return s.capture();
}, { dx, czekaj, k }).then((p) => zap(n, p));
const M = JSON.parse(process.argv[2]);
try {
  await tpp('t-klinika', 325.5, -80, Math.atan2(320.3 - 325.5, -72.6 + 80));
  await tpp('t-418', 418, 78, Math.PI);
  await tpp('t-pamiec', M[0], M[1], M[2]);
  await g.page.evaluate(async (k) => { const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r())); const o = { ...k.oko, x: k.oko.x - 20 }, c = { ...k.cel, x: k.cel.x - 20 }; s.teleport(o.x - 14, o.z, 1.57); s.step(1); globalThis.__kadr = { fov: k.fov * Math.PI / 180, przes: k.przes }; s.view(o, c); const od = s.frames(); while (!(s.frames() > od + 1 && s.citySettled())) await kl(); }, KADRY.mega);
  await cam('r1', -2, false, KADRY.mega);
  await cam('r2', -2, true, KADRY.mega);
  await g.page.evaluate(() => window.__seki.jump({ clock: { seconds: 13 * 3600 } }));
  await cam('d-klinika', 0, true, KADRY.zdobienia);
} finally { await g.stop(); }
