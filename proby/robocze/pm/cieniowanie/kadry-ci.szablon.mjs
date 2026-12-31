// node kadry-ci.mjs <parametry> <scena:kadr+kadr,...> <przedrostek>: obsada ustawiona w grze, kadry do OUT
import { writeFileSync } from "node:fs";
const { openGame, setHour: _h } = await import(process.env.ZDJECIA_LIB);
const SCENY = __SCENY__;
const scena = (page, z) => page.evaluate(async (z) => {
  let w; const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  const { seki } = z; const last = window.__stand, far = !last || Math.hypot(last.x - seki.x, last.z - seki.z) > 60;
  if (far) await s.tilesAt(seki.x, seki.z);
  s.teleport(seki.x, seki.z, seki.yaw, 0, seki.y); s.step(1);
  if (far) { s.jump({}); while (s.state().screen !== "playing") await kl(); s.teleport(seki.x, seki.z, seki.yaw, 0, seki.y); s.step(1); }
  s.step(z.kroki ?? 12); s.teleport(seki.x, seki.z, seki.yaw, 0, seki.y); s.step(1);
  window.__stand = { x: seki.x, z: seki.z }; w = s.session.sim.world;
  const spij = (o, g = 0) => { if (!o || typeof o !== "object" || g > 4) return null; if (o.streamedOut instanceof Set) return o.streamedOut; for (const k of ["streamer", "state", "spawner", "actors"]) { const r = o[k] && spij(o[k], g + 1); if (r) return r; } return null; };
  const spi = spij(s.session.sim) ?? spij(s.session.sim.streamer), precz = (e) => { spi?.add(e.id); w.remove(e); };
  for (const e of [...w].filter((e) => e.id >= 4400000 && e.id < 5000000)) precz(e);
  if (z.pusto) for (const e of [...w].filter((e) => e.view && !e.player && ["npc", "crowd", "enemy"].includes(e.view.kind) && Math.hypot(e.position.x - seki.x, e.position.z - seki.z) < z.pusto)) precz(e);
  let r = 7; Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let i = 0;
  for (const o of z.obsada ?? []) { const y = o.y ?? s.session.sim.streamer?.ground?.heightAt?.(o.x, o.z) ?? 0, p = { x: o.x, y, z: o.z };
    w.add({ id: (window.__id = (window.__id ?? 4400000) + 1), position: p, prevPosition: { ...p }, yaw: o.yaw, prevYaw: o.yaw, pitch: 0, body: { radius: 0.38, height: 1.8 }, view: o.view, faction: "civilians", velocity: { x: 0, y: 0, z: 0 } }); i++; }
  s.session.render?.(1);
  return { n: i, spi: !!spi, y: s.state().player };
}, z);
const kadr = (page, k) => page.evaluate(async (k) => {
  const s = window.__seki, kl = () => new Promise((r) => requestAnimationFrame(() => r()));
  window.__kadr = k.fov ? { fov: k.fov * Math.PI / 180, przes: k.przes ?? 0 } : null; s.view(k.oko, k.cel);
  const end = performance.now() + 200000, od = s.frames();
  while (!(s.frames() > od + (k.klatki ?? 2) && s.citySettled() && s.modelsLoading() === 0)) { if (performance.now() > end) throw new Error("limit, modele " + s.modelsLoading()); await kl(); }
  return s.capture();
}, k);

const [par, lista, pre] = process.argv.slice(2); let g = null, hour = null; const t0 = Date.now();
for (const s of lista.split(",")) { const [n, ks] = s.split(":"), z = SCENY[n], p = z.par0 + "&" + par;
  if (!g || hour !== z.godzina || g.p !== p) { await g?.stop(); g = await openGame(process.env.DIST_PO, p, z.godzina, z.rozmiar ?? [1280, 720]); g.p = p; hour = z.godzina; }
  console.log(n, JSON.stringify(await scena(g.page, z.scena)));
  for (const k of ks.split("+")) { const png = await kadr(g.page, z.kadry[k]); writeFileSync(`${process.env.OUT}/${pre}-${n}-${k}.png`, Buffer.from(png.slice(png.indexOf(",") + 1), "base64")); console.log(n, k, ((Date.now() - t0) / 1000).toFixed(0), "s"); } }
await g.stop();
