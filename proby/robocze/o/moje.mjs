import { writeFileSync } from "node:fs";
const { openGame } = await import(process.env.ZDJECIA_LIB);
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


const E=Math.PI/2, n=(preset,extra={})=>({kind:"npc",preset,...extra});
const A={seki:{x:322,z:-76.2,yaw:0},pusto:14,obsada:[{x:320.9,z:-76.2,yaw:0,view:n("fixer",{cast:"kaito"})},{x:319.8,z:-76.2,yaw:0,view:{kind:"enemy",preset:"ganger",look:3}}]};
const B={seki:{x:322,z:-77,yaw:Math.PI},pusto:14,obsada:[{x:321,z:-77.2,yaw:Math.PI,view:n("civilian",{look:7,umbrella:true})},{x:323.1,z:-77.2,yaw:Math.PI,view:{kind:"crowd",look:14,umbrella:true}},{x:324.2,z:-76.6,yaw:Math.PI,view:n("civilian",{look:21,umbrella:true})}]};
const K={
 neon2m:{oko:{x:323.7,y:1.1,z:-75.1},cel:{x:322,y:0.75,z:-76.2},fov:46},
 neon2mb:{oko:{x:321.7,y:1.1,z:-74.9},cel:{x:320.3,y:0.8,z:-76.2},fov:50},
 paras:{oko:{x:322.4,y:1.0,z:-80},cel:{x:322.5,y:0.9,z:-77},fov:56}};
const t0=Date.now(); let g;
const zr=async(par,roz,pre,lista)=>{ g=await openGame(process.env.DIST_PO,"weather=rain&crowd=off&traffic=off&look=full,elewacje,postacie&shading=sheet&"+par,22,roz);
 let ost=null; for(const [z,k] of lista){ if(z!==ost){console.log(JSON.stringify(await scena(g.page,z)));ost=z;} const png=await kadr(g.page,K[k]); writeFileSync(`${process.env.OUT}/${pre}-${k}.png`,Buffer.from(png.slice(png.indexOf(",")+1),"base64")); console.log(pre,k,((Date.now()-t0)/1000).toFixed(0)); }
 await g.stop(); };
await zr("quality=high",[1280,720],"high",[[A,"neon2m"],[A,"neon2mb"],[B,"paras"]]);
await zr("quality=low",[844,390],"tel",[[A,"neon2m"],[B,"paras"]]);
